import { v4 as uuid } from 'uuid';
import db from '../db/db.js';

export function row({ section, task_type, difficulty, prompt, answer_key, time_limit_seconds, word_count = null }) {
  return {
    id: uuid(),
    section, task_type, difficulty,
    prompt: JSON.stringify(prompt),
    answer_key: JSON.stringify(answer_key || {}),
    time_limit_seconds,
    word_count
  };
}

const INSERT_SQL = `
  INSERT INTO questions (id, section, task_type, difficulty, prompt, answer_key, time_limit_seconds, word_count)
  VALUES (:id, :section, :task_type, :difficulty, :prompt, :answer_key, :time_limit_seconds, :word_count)
`;

// Batches inserts in chunks to stay well under any single-request statement limits.
export async function insertRows(rows, chunkSize = 100) {
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    await db.batch(chunk.map(r => ({ sql: INSERT_SQL, args: r })), 'write');
  }
}
