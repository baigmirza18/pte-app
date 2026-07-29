import { Router } from 'express';
import db from '../db/db.js';

const router = Router();

const TASK_TYPES_BY_SECTION = {
  speaking: ['read_aloud', 'repeat_sentence', 'describe_image', 'retell_lecture', 'answer_short_question'],
  writing: ['summarize_written_text', 'essay'],
  reading: ['fill_blanks_rw', 'fill_blanks_ro', 'mcq_single', 'mcq_multiple', 'reorder_paragraphs'],
  listening: ['summarize_spoken_text', 'mcq_single_listening', 'mcq_multiple_listening', 'fill_blanks_listening',
    'highlight_correct_summary', 'select_missing_word', 'highlight_incorrect_words', 'write_from_dictation'],
};

function parseRow(r) {
  return { ...r, prompt: JSON.parse(r.prompt), answer_key: undefined }; // never leak answer_key in list views
}

router.get('/meta/task-types', (req, res) => {
  res.json({ sections: TASK_TYPES_BY_SECTION });
});

router.get('/meta/counts', (req, res) => {
  const rows = db.prepare(`SELECT section, task_type, COUNT(*) as count FROM questions GROUP BY section, task_type`).all();
  res.json({ counts: rows });
});

// List questions with pagination + filters. Answer keys withheld here.
router.get('/', (req, res) => {
  const { section, task_type, difficulty, page = '1', pageSize = '20' } = req.query;
  const conditions = [];
  const params = {};
  if (section) { conditions.push('section = @section'); params.section = section; }
  if (task_type) { conditions.push('task_type = @task_type'); params.task_type = task_type; }
  if (difficulty) { conditions.push('difficulty = @difficulty'); params.difficulty = difficulty; }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const limit = Math.min(100, parseInt(pageSize, 10) || 20);
  const offset = (Math.max(1, parseInt(page, 10) || 1) - 1) * limit;

  const total = db.prepare(`SELECT COUNT(*) as c FROM questions ${where}`).get(params).c;
  const rows = db.prepare(
    `SELECT id, section, task_type, difficulty, prompt, time_limit_seconds, word_count, created_at
     FROM questions ${where} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`
  ).all(params);

  res.json({ total, page: Number(page), pageSize: limit, items: rows.map(parseRow) });
});

// Random practice question (optionally filtered) — for "quick practice" mode.
router.get('/random', (req, res) => {
  const { section, task_type, difficulty } = req.query;
  const conditions = [];
  const params = {};
  if (section) { conditions.push('section = @section'); params.section = section; }
  if (task_type) { conditions.push('task_type = @task_type'); params.task_type = task_type; }
  if (difficulty) { conditions.push('difficulty = @difficulty'); params.difficulty = difficulty; }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const row = db.prepare(`SELECT id, section, task_type, difficulty, prompt, time_limit_seconds, word_count FROM questions ${where} ORDER BY RANDOM() LIMIT 1`).get(params);
  if (!row) return res.status(404).json({ error: 'No questions match those filters' });
  res.json(parseRow(row));
});

// Single question by id — still withholds answer_key; scoring happens server-side on submit.
router.get('/:id', (req, res) => {
  const row = db.prepare(`SELECT id, section, task_type, difficulty, prompt, time_limit_seconds, word_count FROM questions WHERE id = ?`).get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Question not found' });
  res.json(parseRow(row));
});

export default router;
