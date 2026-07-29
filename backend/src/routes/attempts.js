import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import db from '../db/db.js';
import { requireAuth } from '../middleware/auth.js';
import { scoreObjective } from '../scoring/objectiveScoring.js';
import { scoreSummarizeWrittenText, scoreEssay } from '../scoring/writingScoring.js';
import { scoreSpeaking } from '../scoring/speakingScoring.js';

const router = Router();

const OBJECTIVE_TYPES = new Set([
  'mcq_single', 'mcq_single_listening', 'mcq_multiple', 'mcq_multiple_listening',
  'fill_blanks_rw', 'fill_blanks_ro', 'fill_blanks_listening', 'reorder_paragraphs',
  'select_missing_word', 'highlight_correct_summary', 'highlight_incorrect_words',
]);
const SPEAKING_TYPES = new Set([
  'read_aloud', 'repeat_sentence', 'describe_image', 'retell_lecture', 'answer_short_question',
]);
// write_from_dictation is a listening item but scored the same way as speaking transcript-vs-text tasks
const DICTATION_LIKE = new Set(['write_from_dictation']);

function scaleTo90(score, maxScore) {
  if (!maxScore) return 0;
  return Math.round((score / maxScore) * 90);
}

function updateProgressSummary(userId) {
  const bySection = db.prepare(`
    SELECT section, AVG(score) as avg_score, COUNT(*) as n
    FROM attempts WHERE user_id = ? GROUP BY section
  `).all(userId);

  const sectionScores = { reading: 0, listening: 0, speaking: 0, writing: 0 };
  bySection.forEach(r => { sectionScores[r.section] = Math.round(r.avg_score || 0); });

  const totalAttempts = db.prepare(`SELECT COUNT(*) as c FROM attempts WHERE user_id = ?`).get(userId).c;
  const overall = Math.round(
    (sectionScores.reading + sectionScores.listening + sectionScores.speaking + sectionScores.writing) / 4
  );

  db.prepare(`
    INSERT INTO progress_summary (user_id, reading_score, listening_score, speaking_score, writing_score, overall_score, total_attempts, updated_at)
    VALUES (@user_id, @reading, @listening, @speaking, @writing, @overall, @total, datetime('now'))
    ON CONFLICT(user_id) DO UPDATE SET
      reading_score=@reading, listening_score=@listening, speaking_score=@speaking,
      writing_score=@writing, overall_score=@overall, total_attempts=@total, updated_at=datetime('now')
  `).run({
    user_id: userId, reading: sectionScores.reading, listening: sectionScores.listening,
    speaking: sectionScores.speaking, writing: sectionScores.writing, overall, total: totalAttempts
  });
}

router.post('/', requireAuth, (req, res) => {
  const { question_id, response, time_taken_seconds } = req.body || {};
  if (!question_id || response === undefined) {
    return res.status(400).json({ error: 'question_id and response are required' });
  }
  const q = db.prepare('SELECT * FROM questions WHERE id = ?').get(question_id);
  if (!q) return res.status(404).json({ error: 'Question not found' });
  const answerKey = JSON.parse(q.answer_key || '{}');

  let result;
  if (q.task_type === 'summarize_written_text') {
    result = scoreSummarizeWrittenText(response.text, answerKey);
  } else if (q.task_type === 'essay') {
    result = scoreEssay(response.text, answerKey);
  } else if (SPEAKING_TYPES.has(q.task_type)) {
    result = scoreSpeaking(q.task_type, response, answerKey, time_taken_seconds, q.time_limit_seconds);
  } else if (DICTATION_LIKE.has(q.task_type)) {
    const obj = scoreObjective(q.task_type, response, answerKey);
    result = { score: scaleTo90(obj.score, obj.maxScore), maxScore: 90, breakdown: obj.breakdown };
  } else if (OBJECTIVE_TYPES.has(q.task_type)) {
    const obj = scoreObjective(q.task_type, response, answerKey);
    result = { score: scaleTo90(obj.score, obj.maxScore), maxScore: 90, breakdown: obj.breakdown };
  } else {
    return res.status(400).json({ error: `Unknown task type: ${q.task_type}` });
  }

  const id = uuid();
  db.prepare(`
    INSERT INTO attempts (id, user_id, question_id, section, task_type, response, score, max_score, score_breakdown, time_taken_seconds)
    VALUES (@id, @user_id, @question_id, @section, @task_type, @response, @score, @max_score, @score_breakdown, @time_taken_seconds)
  `).run({
    id, user_id: req.user.id, question_id, section: q.section, task_type: q.task_type,
    response: JSON.stringify(response), score: result.score, max_score: result.maxScore,
    score_breakdown: JSON.stringify(result.breakdown), time_taken_seconds: time_taken_seconds || null
  });

  updateProgressSummary(req.user.id);

  res.json({
    attempt_id: id, score: result.score, max_score: result.maxScore,
    breakdown: result.breakdown,
    // Return the answer key back so the practice UI can show "correct answer" review.
    answer_key: answerKey
  });
});

router.get('/', requireAuth, (req, res) => {
  const { section, page = '1', pageSize = '20' } = req.query;
  const conditions = ['user_id = @user_id'];
  const params = { user_id: req.user.id };
  if (section) { conditions.push('section = @section'); params.section = section; }
  const where = `WHERE ${conditions.join(' AND ')}`;
  const limit = Math.min(100, parseInt(pageSize, 10) || 20);
  const offset = (Math.max(1, parseInt(page, 10) || 1) - 1) * limit;

  const total = db.prepare(`SELECT COUNT(*) as c FROM attempts ${where}`).get(params).c;
  const rows = db.prepare(
    `SELECT * FROM attempts ${where} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`
  ).all(params);

  res.json({
    total, page: Number(page), pageSize: limit,
    items: rows.map(r => ({ ...r, response: JSON.parse(r.response || '{}'), score_breakdown: JSON.parse(r.score_breakdown || '{}') }))
  });
});

router.get('/summary', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM progress_summary WHERE user_id = ?').get(req.user.id);
  const recentBySection = db.prepare(`
    SELECT section, task_type, score, created_at FROM attempts
    WHERE user_id = ? ORDER BY created_at DESC LIMIT 10
  `).all(req.user.id);
  res.json({ summary: row || null, recent: recentBySection });
});

export default router;
