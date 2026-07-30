import { createClient } from '@libsql/client';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const isRemote = !!process.env.TURSO_DATABASE_URL;
const url = isRemote
  ? process.env.TURSO_DATABASE_URL
  : `file:${process.env.DB_PATH || path.join(__dirname, '../../pte.db')}`;

const db = createClient({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN, // ignored/undefined for local file mode
});

const SCHEMA = `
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
  section TEXT NOT NULL,
  task_type TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  prompt TEXT NOT NULL,
  answer_key TEXT,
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
  response TEXT,
  score REAL,
  max_score REAL,
  score_breakdown TEXT,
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

CREATE TABLE IF NOT EXISTS audio_cache (
  question_id TEXT PRIMARY KEY REFERENCES questions(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'unknown',
  voice TEXT NOT NULL,
  audio_base64 TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'audio/mpeg',
  created_at TEXT DEFAULT (datetime('now'))
);
`;

export async function initSchema() {
  if (!isRemote) {
    await db.execute('PRAGMA journal_mode = WAL');
  }
  await db.execute('PRAGMA foreign_keys = ON');
  await db.executeMultiple(SCHEMA);

  // Safe to run every startup: if audio_cache already existed from an earlier deploy
  // without the `provider` column, add it now. If the column already exists (either
  // because the table was just created above, or a previous run already migrated it),
  // this fails with a "duplicate column" error, which we intentionally ignore.
  try {
    await db.execute(`ALTER TABLE audio_cache ADD COLUMN provider TEXT NOT NULL DEFAULT 'unknown'`);
  } catch {
    // column already exists — nothing to do
  }
}

export { isRemote };
export default db;
