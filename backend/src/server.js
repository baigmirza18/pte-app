import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import questionRoutes from './routes/questions.js';
import attemptRoutes from './routes/attempts.js';
import audioRoutes from './routes/audio.js';
import db, { initSchema } from './db/db.js';
import { providerName } from './tts/index.js';

const app = express();

// In production, set ALLOWED_ORIGINS to your real frontend domain(s), comma-separated,
// e.g. "https://pte.yourdomain.com". Defaults to allow-all for local development.
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(s => s.trim())
  : null;
app.use(cors(allowedOrigins ? { origin: allowedOrigins } : {}));

app.use(express.json({ limit: '2mb' }));
app.set('trust proxy', 1); // needed for correct client IPs behind nginx/a load balancer

// Generous general limit (protects against scraping/abuse without bothering normal users)
app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false }));
// Tighter limit specifically on auth endpoints (protects against credential stuffing/brute force)
app.use('/api/auth/', rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false }));
// Separate limit on audio generation — cache misses trigger a real paid TTS API call,
// so this is capped more conservatively than plain reads to bound worst-case cost.
app.use('/api/audio/', rateLimit({ windowMs: 15 * 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false }));

app.get('/api/health', async (req, res) => {
  try {
    const result = await db.execute('SELECT COUNT(*) as c FROM questions');
    res.json({
      ok: true,
      questionCount: Number(result.rows[0].c),
      ttsProvider: providerName(), // null if neither ELEVENLABS_API_KEY nor OPENAI_API_KEY is set
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/attempts', attemptRoutes);
app.use('/api/audio', audioRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 4000;

initSchema()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`PTE practice API listening on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database schema:', err);
    process.exit(1);
  });
