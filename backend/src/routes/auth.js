import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import db from '../db/db.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

router.post('/register', asyncHandler(async (req, res) => {
  const { email, password, name, target_score } = req.body || {};
  if (!email || !password || !name) {
    return res.status(400).json({ error: 'email, password, and name are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  const normalizedEmail = email.toLowerCase();
  const existing = await db.execute({ sql: 'SELECT id FROM users WHERE email = ?', args: [normalizedEmail] });
  if (existing.rows.length) return res.status(409).json({ error: 'An account with this email already exists' });

  const id = uuid();
  const password_hash = bcrypt.hashSync(password, 10);
  await db.execute({
    sql: 'INSERT INTO users (id, email, password_hash, name, target_score) VALUES (?, ?, ?, ?, ?)',
    args: [id, normalizedEmail, password_hash, name, target_score || 65],
  });
  await db.execute({ sql: 'INSERT INTO progress_summary (user_id) VALUES (?)', args: [id] });

  const user = { id, email: normalizedEmail, name };
  res.json({ token: signToken(user), user });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email and password are required' });
  const result = await db.execute({ sql: 'SELECT * FROM users WHERE email = ?', args: [email.toLowerCase()] });
  const row = result.rows[0];
  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const user = { id: row.id, email: row.email, name: row.name };
  res.json({ token: signToken(user), user });
}));

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const result = await db.execute({
    sql: 'SELECT id, email, name, target_score, created_at FROM users WHERE id = ?',
    args: [req.user.id],
  });
  const row = result.rows[0];
  if (!row) return res.status(404).json({ error: 'User not found' });
  res.json({ user: row });
}));

export default router;
