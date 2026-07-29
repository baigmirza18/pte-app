import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../pte.db');

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  target_score INTEGER DEFAULT 65,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  section TEXT NOT NULL,          -- reading | listening | speaking | writing
  task_type TEXT NOT NULL,        -- e.g. read_aloud, essay, fill_blanks_rw, mcq_single ...
  difficulty TEXT NOT NULL,       -- easy | medium | hard
  prompt TEXT NOT NULL,           -- JSON blob: task-specific content
  answer_key TEXT,                -- JSON blob: correct answers / rubric data
  time_limit_seconds INTEGER NOT NULL,
  word_count INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_questions_section_type ON questions(section, task_type);

CREATE TABLE IF NOT EXISTS attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  section TEXT NOT NULL,
  task_type TEXT NOT NULL,
  response TEXT,                  -- JSON blob: user's answer/transcript/essay text
  score REAL,                     -- 0-90 scaled score for this item
  max_score REAL,
  score_breakdown TEXT,           -- JSON blob: sub-scores (content, fluency, etc.)
  time_taken_seconds INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_attempts_user ON attempts(user_id, created_at);

CREATE TABLE IF NOT EXISTS progress_summary (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  reading_score REAL DEFAULT 0,
  listening_score REAL DEFAULT 0,
  speaking_score REAL DEFAULT 0,
  writing_score REAL DEFAULT 0,
  overall_score REAL DEFAULT 0,
  total_attempts INTEGER DEFAULT 0,
  updated_at TEXT DEFAULT (datetime('now'))
);
`);

export default db;
