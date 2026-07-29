# BoardingPass — PTE Practice Platform

A full-stack PTE (Pearson Test of English) practice app: React frontend, Node/Express + SQLite
backend, ~2,900 procedurally generated practice questions across all 20 real PTE task types,
user accounts, automated scoring, and progress tracking.

## What's real vs. approximated (please read)

- **Question content** is procedurally generated from topic/vocabulary pools, not scraped from
  real PTE exams. It's realistic practice material, not official test content.
- **Objective scoring** (MCQ, fill-in-the-blanks, reorder paragraphs, dictation) is exact —
  there's a single correct answer and the backend checks it precisely.
- **Writing scoring** (essay, summarize written text) is a **heuristic** — word count, keyword
  coverage, sentence mechanics, structure — not Pearson's real AI writing model. Good for
  practice feedback, not a reliable predictor of your actual PTE score.
- **Speaking scoring** works by capturing your voice through the browser's built-in speech-to-text
  (Web Speech API, works best in Chrome), then comparing the transcript to the target content —
  again heuristic, not Pearson's real audio/pronunciation model.
- **Listening audio** is generated on the fly in your browser using text-to-speech
  (`speechSynthesis`), not studio-recorded audio.

If you eventually want scoring closer to the real thing, the natural upgrade path is swapping the
heuristic scorers in `backend/src/scoring/` for calls to a real speech/writing model API — the
rest of the app (auth, data model, UI) doesn't need to change.

## Project structure

```
pte-app/
  backend/    Node/Express API + SQLite database + question generator
  frontend/   React (Vite) app
```

## Setup

### 1. Backend

```bash
cd backend
npm install
npm run generate        # populates the SQLite DB with ~2,900 questions (150 per task type)
npm start                # runs on http://localhost:4000
```

Optional: `npm run generate 300` generates 300 questions per task type instead of 150 (some
types are capped by pool size, e.g. answer_short_question tops out around 50 unique items — see
"Scaling content" below).

Environment variables (optional, create `backend/.env`):
```
PORT=4000
JWT_SECRET=replace-with-a-long-random-string-in-production
DB_PATH=./pte.db
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev              # runs on http://localhost:5173
```

`frontend/.env` controls which API it talks to:
```
VITE_API_URL=http://localhost:4000/api
```

Open http://localhost:5173, create an account, and start practicing.

## Scaling the question bank further

`backend/src/data/generateQuestions.js` builds questions from pools in
`backend/src/data/pools.js` (topics, vocabulary, sentence templates, essay prompts, short Q&A
pairs). To go well beyond a few thousand questions:

- Add more entries to `TOPICS`, `BLANK_WORD_GROUPS`, `SHORT_QA`, and `ESSAY_PROMPT_STEMS` — more
  raw material means more unique combinations before the generator starts deduping.
  `answer_short_question` in particular is capped by the size of `SHORT_QA` (currently ~50 pairs).
- Add more sentence/paragraph templates in `buildSentence`, `buildBlankTemplate`, and
  `SWT_OPENERS` — each new template multiplies the number of distinct passages possible per topic.
- For genuinely unique, higher-quality long-form content (lectures, essays' model answers,
  authentic-sounding passages) at scale, the more reliable path is calling an LLM API in a batch
  script that writes into the same `questions` table shape — the DB schema and scoring code
  don't care how a row was produced.

## Deploying

This is a standard Node + static-site pair — deploy the backend anywhere that runs Node
(Render, Railway, Fly.io, a VPS) and point `SQLite`'s `DB_PATH` at a persistent volume; deploy the
frontend as a static build (`npm run build` → `frontend/dist`) to Vercel, Netlify, or any static
host, with `VITE_API_URL` pointing at your deployed backend.

## Known limitations / next steps

- Passwords are hashed with bcrypt and JWTs are used for sessions — reasonable for a real app, but
  rotate `JWT_SECRET` and put the API behind HTTPS before using this with real users.
- No rate limiting, email verification, or password reset flow yet.
- `fill_blanks_ro` uses a dropdown per blank rather than true drag-and-drop; functionally
  equivalent for practice purposes but not visually authentic to the real PTE interface.
- Web Speech API support varies by browser (best in Chrome/Edge); Safari/Firefox users get a
  manual-transcript fallback for speaking tasks.
