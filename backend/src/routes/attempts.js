import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import db from '../db/db.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { scoreObjective } from '../scoring/objectiveScoring.js';
import { scoreSummarizeWrittenText, scoreEssay } from '../scoring/writingScoring.js';
import { scoreSpeaking } from '../scoring/speakingScoring.js';
import { generateFeedback, AI_FEEDBACK_TYPES } from '../scoring/aiFeedback.js';
import { TASK_TIPS, SECTION_TIPS } from '../data/tips.js';

const router = Router();

const OBJECTIVE_TYPES = new Set([
  'mcq_single', 'mcq_single_listening', 'mcq_multiple', 'mcq_multiple_listening',
  'fill_blanks_rw', 'fill_blanks_ro', 'fill_blanks_listening', 'reorder_paragraphs',
  'select_missing_word', 'highlight_correct_summary', 'highlight_incorrect_words',
]);
const SPEAKING_TYPES = new Set([
  'read_aloud', 'repeat_sentence', 'describe_image', 'retell_lecture', 'answer_short_question',
  'respond_to_situation', 'summarize_group_discussion',
]);
const DICTATION_LIKE = new Set(['write_from_dictation']);

function scaleTo90(score, maxScore) {
  if (!maxScore) return 0;
  return Math.round((score / maxScore) * 90);
}

async function updateProgressSummary(userId) {
  const bySectionResult = await db.execute({
    sql: `SELECT section, AVG(score) as avg_score, COUNT(*) as n FROM attempts WHERE user_id = ? GROUP BY section`,
    args: [userId],
  });

  const sectionScores = { reading: 0, listening: 0, speaking: 0, writing: 0 };
  bySectionResult.rows.forEach(r => { sectionScores[r.section] = Math.round(r.avg_score || 0); });

  const totalResult = await db.execute({ sql: `SELECT COUNT(*) as c FROM attempts WHERE user_id = ?`, args: [userId] });
  const totalAttempts = Number(totalResult.rows[0].c);
  const overall = Math.round(
    (sectionScores.reading + sectionScores.listening + sectionScores.speaking + sectionScores.writing) / 4
  );

  await db.execute({
    sql: `
      INSERT INTO progress_summary (user_id, reading_score, listening_score, speaking_score, writing_score, overall_score, total_attempts, updated_at)
      VALUES (:user_id, :reading, :listening, :speaking, :writing, :overall, :total, datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET
        reading_score=:reading, listening_score=:listening, speaking_score=:speaking,
        writing_score=:writing, overall_score=:overall, total_attempts=:total, updated_at=datetime('now')
    `,
    args: {
      user_id: userId, reading: sectionScores.reading, listening: sectionScores.listening,
      speaking: sectionScores.speaking, writing: sectionScores.writing, overall, total: totalAttempts
    },
  });
}

router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const { question_id, response, time_taken_seconds } = req.body || {};
  if (!question_id || response === undefined) {
    return res.status(400).json({ error: 'question_id and response are required' });
  }
  const qResult = await db.execute({ sql: 'SELECT * FROM questions WHERE id = ?', args: [question_id] });
  const q = qResult.rows[0];
  if (!q) return res.status(404).json({ error: 'Question not found' });
  const answerKey = JSON.parse(q.answer_key || '{}');

  let result;
  if (q.task_type === 'summarize_written_text') {
    result = scoreSummarizeWrittenText(response.text, answerKey);
  } else if (q.task_type === 'essay') {
    result = scoreEssay(response.text, answerKey);
  } else if (SPEAKING_TYPES.has(q.task_type)) {
    result = scoreSpeaking(q.task_type, response, answerKey, time_taken_seconds, q.time_limit_seconds);
  } else if (DICTATION_LIKE.has(q.task_type) || OBJECTIVE_TYPES.has(q.task_type)) {
    const obj = scoreObjective(q.task_type, response, answerKey);
    result = { score: scaleTo90(obj.score, obj.maxScore), maxScore: 90, breakdown: obj.breakdown };
  } else {
    return res.status(400).json({ error: `Unknown task type: ${q.task_type}` });
  }

  // AI feedback is a bonus layer on top of the deterministic score above — never blocks
  // or changes scoring, and silently returns null if no API key is configured.
  let promptForFeedback;
  try { promptForFeedback = JSON.parse(q.prompt); } catch { promptForFeedback = {}; }
  const aiFeedback = AI_FEEDBACK_TYPES.has(q.task_type)
    ? await generateFeedback(q.task_type, promptForFeedback, response, result)
    : null;
  if (aiFeedback) result.breakdown = { ...result.breakdown, aiFeedback };

  const id = uuid();
  await db.execute({
    sql: `
      INSERT INTO attempts (id, user_id, question_id, section, task_type, response, score, max_score, score_breakdown, time_taken_seconds)
      VALUES (:id, :user_id, :question_id, :section, :task_type, :response, :score, :max_score, :score_breakdown, :time_taken_seconds)
    `,
    args: {
      id, user_id: req.user.id, question_id, section: q.section, task_type: q.task_type,
      response: JSON.stringify(response), score: result.score, max_score: result.maxScore,
      score_breakdown: JSON.stringify(result.breakdown), time_taken_seconds: time_taken_seconds ?? null
    },
  });

  await updateProgressSummary(req.user.id);

  res.json({
    attempt_id: id, score: result.score, max_score: result.maxScore,
    breakdown: result.breakdown,
    answer_key: answerKey
  });
}));

router.get('/', requireAuth, asyncHandler(async (req, res) => {
  const { section, page = '1', pageSize = '20' } = req.query;
  const conditions = ['user_id = :user_id'];
  const args = { user_id: req.user.id };
  if (section) { conditions.push('section = :section'); args.section = section; }
  const where = `WHERE ${conditions.join(' AND ')}`;
  const limit = Math.min(100, parseInt(pageSize, 10) || 20);
  const offset = (Math.max(1, parseInt(page, 10) || 1) - 1) * limit;

  const totalResult = await db.execute({ sql: `SELECT COUNT(*) as c FROM attempts ${where}`, args });
  const total = Number(totalResult.rows[0].c);

  const rowsResult = await db.execute({
    sql: `SELECT * FROM attempts ${where} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
    args,
  });

  res.json({
    total, page: Number(page), pageSize: limit,
    items: rowsResult.rows.map(r => ({
      ...r,
      response: JSON.parse(r.response || '{}'),
      score_breakdown: JSON.parse(r.score_breakdown || '{}')
    }))
  });
}));

router.get('/summary', requireAuth, asyncHandler(async (req, res) => {
  const summaryResult = await db.execute({ sql: 'SELECT * FROM progress_summary WHERE user_id = ?', args: [req.user.id] });
  const recentResult = await db.execute({
    sql: `SELECT section, task_type, score, created_at FROM attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 10`,
    args: [req.user.id],
  });
  res.json({ summary: summaryResult.rows[0] || null, recent: recentResult.rows });
}));

router.get('/insights', requireAuth, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const MIN_ATTEMPTS = 2;

  const byTaskTypeResult = await db.execute({
    sql: `
      SELECT section, task_type, AVG(score) as avg_score, COUNT(*) as n, MAX(score) as best, MIN(score) as worst
      FROM attempts WHERE user_id = ? GROUP BY section, task_type
      ORDER BY avg_score ASC
    `,
    args: [userId],
  });
  const byTaskType = byTaskTypeResult.rows.map(t => ({ ...t, avg_score: Number(t.avg_score), n: Number(t.n) }));

  const bySectionResult = await db.execute({
    sql: `SELECT section, AVG(score) as avg_score, COUNT(*) as n FROM attempts WHERE user_id = ? GROUP BY section`,
    args: [userId],
  });
  const bySection = bySectionResult.rows.map(s => ({ ...s, avg_score: Number(s.avg_score), n: Number(s.n) }));

  const eligible = byTaskType.filter(t => t.n >= MIN_ATTEMPTS);
  const weakest = eligible.slice(0, 3).map(t => ({
    section: t.section,
    task_type: t.task_type,
    avg_score: Math.round(t.avg_score),
    attempts: t.n,
    tip: TASK_TIPS[t.task_type] || 'Keep practicing this task type to build consistency.'
  }));
  const strongest = eligible.length
    ? [...eligible].sort((a, b) => b.avg_score - a.avg_score).slice(0, 2).map(t => ({
        section: t.section, task_type: t.task_type, avg_score: Math.round(t.avg_score)
      }))
    : [];

  const allAttemptsResult = await db.execute({
    sql: `SELECT section, score, created_at FROM attempts WHERE user_id = ? ORDER BY created_at ASC`,
    args: [userId],
  });
  const allAttempts = allAttemptsResult.rows.map(a => ({ ...a, score: Number(a.score) }));

  const trendBySection = {};
  ['reading', 'listening', 'speaking', 'writing'].forEach(sec => {
    const rows = allAttempts.filter(a => a.section === sec);
    if (rows.length < 4) { trendBySection[sec] = { direction: 'not_enough_data', delta: 0 }; return; }
    const mid = Math.floor(rows.length / 2);
    const firstAvg = rows.slice(0, mid).reduce((s, r) => s + r.score, 0) / mid;
    const secondAvg = rows.slice(mid).reduce((s, r) => s + r.score, 0) / (rows.length - mid);
    const delta = Math.round(secondAvg - firstAvg);
    trendBySection[sec] = {
      direction: delta > 2 ? 'improving' : delta < -2 ? 'declining' : 'steady',
      delta
    };
  });

  const weakestSection = bySection.length
    ? [...bySection].sort((a, b) => a.avg_score - b.avg_score)[0]
    : null;

  res.json({
    hasEnoughData: eligible.length > 0,
    bySection: bySection.map(s => ({ section: s.section, avg_score: Math.round(s.avg_score), attempts: s.n })),
    weakestTaskTypes: weakest,
    strongestTaskTypes: strongest,
    trendBySection,
    sectionRecommendation: weakestSection
      ? { section: weakestSection.section, tip: SECTION_TIPS[weakestSection.section] }
      : null,
  });
}));

export default router;
