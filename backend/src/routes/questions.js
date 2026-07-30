import { Router } from 'express';
import db from '../db/db.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

const TASK_TYPES_BY_SECTION = {
  speaking: ['read_aloud', 'repeat_sentence', 'describe_image', 'retell_lecture', 'answer_short_question', 'respond_to_situation', 'summarize_group_discussion'],
  writing: ['summarize_written_text', 'essay'],
  reading: ['fill_blanks_rw', 'fill_blanks_ro', 'mcq_single', 'mcq_multiple', 'reorder_paragraphs'],
  listening: ['summarize_spoken_text', 'mcq_single_listening', 'mcq_multiple_listening', 'fill_blanks_listening',
    'highlight_correct_summary', 'select_missing_word', 'highlight_incorrect_words', 'write_from_dictation'],
};

function parseRow(r) {
  return { ...r, prompt: JSON.parse(r.prompt) };
}

router.get('/meta/task-types', (req, res) => {
  res.json({ sections: TASK_TYPES_BY_SECTION });
});

router.get('/meta/counts', asyncHandler(async (req, res) => {
  const result = await db.execute(
    `SELECT section, task_type, COUNT(*) as count FROM questions GROUP BY section, task_type`
  );
  res.json({ counts: result.rows.map(r => ({ ...r, count: Number(r.count) })) });
}));

function buildFilters(query) {
  const { section, task_type, difficulty } = query;
  const conditions = [];
  const args = {};
  if (section) { conditions.push('section = :section'); args.section = section; }
  if (task_type) { conditions.push('task_type = :task_type'); args.task_type = task_type; }
  if (difficulty) { conditions.push('difficulty = :difficulty'); args.difficulty = difficulty; }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return { where, args };
}

// List questions with pagination + filters. Answer keys withheld here.
router.get('/', asyncHandler(async (req, res) => {
  const { page = '1', pageSize = '20' } = req.query;
  const { where, args } = buildFilters(req.query);

  const limit = Math.min(100, parseInt(pageSize, 10) || 20);
  const offset = (Math.max(1, parseInt(page, 10) || 1) - 1) * limit;

  const totalResult = await db.execute({ sql: `SELECT COUNT(*) as c FROM questions ${where}`, args });
  const total = Number(totalResult.rows[0].c);

  const rowsResult = await db.execute({
    sql: `SELECT id, section, task_type, difficulty, prompt, time_limit_seconds, word_count, created_at
          FROM questions ${where} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
    args,
  });

  res.json({ total, page: Number(page), pageSize: limit, items: rowsResult.rows.map(parseRow) });
}));

// Random practice question (optionally filtered) — for "quick practice" mode.
router.get('/random', asyncHandler(async (req, res) => {
  const { where, args } = buildFilters(req.query);
  const result = await db.execute({
    sql: `SELECT id, section, task_type, difficulty, prompt, time_limit_seconds, word_count
          FROM questions ${where} ORDER BY RANDOM() LIMIT 1`,
    args,
  });
  const row = result.rows[0];
  if (!row) return res.status(404).json({ error: 'No questions match those filters' });
  res.json(parseRow(row));
}));

// Single question by id — still withholds answer_key; scoring happens server-side on submit.
router.get('/:id', asyncHandler(async (req, res) => {
  const result = await db.execute({
    sql: `SELECT id, section, task_type, difficulty, prompt, time_limit_seconds, word_count FROM questions WHERE id = ?`,
    args: [req.params.id],
  });
  const row = result.rows[0];
  if (!row) return res.status(404).json({ error: 'Question not found' });
  res.json(parseRow(row));
}));

export default router;
