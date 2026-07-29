// Generates PTE-practice content by calling the Anthropic API for the actual writing
// (passages, questions, sentences), then applies the SAME deterministic post-processing
// used by the template-based generator (option shuffling, blank-index math, distractor
// selection) so the resulting JSON shape is guaranteed correct rather than depending on
// the model to encode indices/markers perfectly.
//
// Usage:
//   ANTHROPIC_API_KEY=sk-ant-... TURSO_DATABASE_URL=... TURSO_AUTH_TOKEN=... \
//     node src/data/generateWithAI.js [itemsPerType] [itemsPerCall]
//
// Defaults: itemsPerType=20, itemsPerCall=10 (so ~2 API calls per task type by default —
// 20 task types x 2 calls = ~40 calls total on a default run).

import { initSchema } from '../db/db.js';
import { row, insertRows } from './dbInsert.js';
import { TOPICS, BLANK_WORD_GROUPS, pick, pickN, capitalize } from './pools.js';

const API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001'; // fast + cheap, good fit for bulk content
const DIFFICULTIES = ['easy', 'medium', 'hard'];

if (!API_KEY) {
  console.error('Missing ANTHROPIC_API_KEY. Get one at console.anthropic.com and set it as an environment variable.');
  process.exit(1);
}

async function callClaude(systemPrompt, userPrompt, maxTokens = 4000) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Anthropic API error ${res.status}: ${text.slice(0, 300)}`);
  }
  const data = await res.json();
  const text = data.content.filter(b => b.type === 'text').map(b => b.text).join('');
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
  return JSON.parse(cleaned);
}

const SYSTEM_PROMPT = `You write original practice content for a PTE Academic (Pearson Test of English) prep app.
Rules:
- Every item must be 100% original writing. Never reproduce real Pearson exam questions, copyrighted text, song lyrics, or any text you recall verbatim from a real source.
- Vary topics realistically across academic/general subjects (science, history, business, environment, technology, education, health, culture, etc). Avoid repeating the same sentence structure across items in one response.
- Respond with ONLY a raw JSON array matching the exact structure requested. No markdown fences, no commentary, no preamble.`;

// ---------- per-task-type specs ----------
// Each spec's `userPrompt` asks the model for only the fields that are genuinely
// content-authoring (prose, questions, options) — never index math or marker syntax.
// `build` turns one validated AI item into a final DB row using the same deterministic
// logic as the template generator.

const SPECS = {
  read_aloud: {
    section: 'speaking',
    userPrompt: (n, topic) => `Write ${n} short passages (30-45 words each) for a "Read Aloud" speaking task, on the topic of ${topic}. Return JSON: [{"text": "..."}]`,
    build: (item) => {
      const words = item.text.split(/\s+/).length;
      return row({
        section: 'speaking', task_type: 'read_aloud',
        difficulty: words > 45 ? 'hard' : words > 32 ? 'medium' : 'easy',
        prompt: { text: item.text }, answer_key: { text: item.text },
        time_limit_seconds: 40, word_count: words
      });
    }
  },
  repeat_sentence: {
    section: 'speaking',
    userPrompt: (n, topic) => `Write ${n} single sentences (8-16 words each) for a "Repeat Sentence" speaking task, on the topic of ${topic}. Return JSON: [{"text": "..."}]`,
    build: (item) => {
      const words = item.text.split(/\s+/).length;
      return row({
        section: 'speaking', task_type: 'repeat_sentence',
        difficulty: words > 14 ? 'hard' : words > 9 ? 'medium' : 'easy',
        prompt: { text: item.text }, answer_key: { text: item.text },
        time_limit_seconds: 15, word_count: words
      });
    }
  },
  describe_image: {
    section: 'speaking',
    userPrompt: (n, topic) => `Write ${n} short chart titles for a "Describe Image" speaking task about regional data trends related to ${topic}. Return JSON: [{"title": "..."}]`,
    build: (item) => {
      const categories = pickN(['North America', 'Europe', 'Asia', 'South America', 'Africa', 'Oceania'], 4);
      const values = categories.map(() => 10 + Math.floor(Math.random() * 90));
      return row({
        section: 'speaking', task_type: 'describe_image', difficulty: pick(DIFFICULTIES),
        prompt: { imageType: pick(['bar_chart', 'line_graph', 'pie_chart']), title: item.title, categories, values },
        answer_key: {
          keyPoints: [
            `overall trend across ${categories.join(', ')}`,
            `highest value: ${categories[values.indexOf(Math.max(...values))]}`,
            `lowest value: ${categories[values.indexOf(Math.min(...values))]}`,
            item.title
          ]
        },
        time_limit_seconds: 40
      });
    }
  },
  retell_lecture: {
    section: 'speaking',
    userPrompt: (n, topic) => `Write ${n} short lecture excerpts (120-180 words each) for a "Retell Lecture" speaking task, on the topic of ${topic}. Each needs a short title and the lecture text, and should state a clear main finding a listener could summarize. Return JSON: [{"title": "...", "text": "...", "mainFinding": "..."}]`,
    build: (item) => {
      const words = item.text.split(/\s+/).length;
      return row({
        section: 'speaking', task_type: 'retell_lecture', difficulty: pick(DIFFICULTIES),
        prompt: { title: item.title, text: item.text },
        answer_key: { keyPoints: [item.title, item.mainFinding, 'implication', 'counterpoint'] },
        time_limit_seconds: 40, word_count: words
      });
    }
  },
  answer_short_question: {
    section: 'speaking',
    userPrompt: (n) => `Write ${n} short factual trivia questions with one-to-three-word answers, similar to "What do you call a doctor who treats teeth?" -> "a dentist". Vary subjects widely (science, geography, everyday objects, etc). Return JSON: [{"question": "...", "answer": "..."}]`,
    build: (item) => row({
      section: 'speaking', task_type: 'answer_short_question', difficulty: 'easy',
      prompt: { question: item.question }, answer_key: { answer: item.answer },
      time_limit_seconds: 10
    })
  },
  summarize_written_text: {
    section: 'writing',
    userPrompt: (n, topic) => `Write ${n} academic-style passages (180-250 words each) for a "Summarize Written Text" task, on the topic of ${topic}. Include 3-4 important keywords from each passage. Return JSON: [{"passage": "...", "keywords": ["...","...","..."]}]`,
    build: (item) => {
      const words = item.passage.split(/\s+/).length;
      return row({
        section: 'writing', task_type: 'summarize_written_text', difficulty: pick(DIFFICULTIES),
        prompt: { passage: item.passage, instructions: 'Summarize the passage in one sentence (5-75 words).' },
        answer_key: { keywords: item.keywords, minWords: 5, maxWords: 75 },
        time_limit_seconds: 600, word_count: words
      });
    }
  },
  essay: {
    section: 'writing',
    userPrompt: (n, topic) => `Write ${n} essay prompts (agree/disagree or discuss-both-views style, 1-2 sentences each) for a PTE-style essay task, on the topic of ${topic}. Include 3-4 keywords a strong response would likely use. Return JSON: [{"question": "...", "keywords": ["...","...","..."]}]`,
    build: (item) => row({
      section: 'writing', task_type: 'essay', difficulty: pick(DIFFICULTIES),
      prompt: { question: item.question, instructions: 'Write 200-300 words.' },
      answer_key: { keywords: item.keywords, minWords: 200, maxWords: 300 },
      time_limit_seconds: 1200
    })
  },
  mcq_single: {
    section: 'reading',
    userPrompt: (n, topic) => `Write ${n} short academic passages (80-120 words) with a multiple-choice comprehension question, on the topic of ${topic}. Exactly 4 options, exactly one correct. Return JSON: [{"passage": "...", "question": "...", "options": ["...","...","...","..."], "correctIndex": 0}]`,
    build: (item) => row({
      section: 'reading', task_type: 'mcq_single', difficulty: pick(DIFFICULTIES),
      prompt: { passage: item.passage, question: item.question, options: item.options },
      answer_key: { correctIndex: item.correctIndex },
      time_limit_seconds: 90
    })
  },
  mcq_multiple: {
    section: 'reading',
    userPrompt: (n, topic) => `Write ${n} short academic passages (100-150 words) with a multiple-choice comprehension question, on the topic of ${topic}. Exactly 4 options, exactly TWO correct. Return JSON: [{"passage": "...", "question": "...", "options": ["...","...","...","..."], "correctIndices": [0,2]}]`,
    build: (item) => row({
      section: 'reading', task_type: 'mcq_multiple', difficulty: pick(DIFFICULTIES),
      prompt: { passage: item.passage, question: item.question, options: item.options },
      answer_key: { correctIndices: item.correctIndices },
      time_limit_seconds: 120
    })
  },
  reorder_paragraphs: {
    section: 'reading',
    userPrompt: (n, topic) => `Write ${n} short 4-paragraph passages, on the topic of ${topic}, each in correct logical order (paragraph 1 introduces, paragraphs 2-3 develop, paragraph 4 concludes). Return JSON: [{"paragraphs": ["...","...","...","..."]}]`,
    build: (item) => {
      const order = item.paragraphs.map((_, i) => i);
      const shuffled = [...order].sort(() => Math.random() - 0.5);
      return row({
        section: 'reading', task_type: 'reorder_paragraphs', difficulty: pick(DIFFICULTIES),
        prompt: { paragraphs: shuffled.map(i => item.paragraphs[i]) },
        answer_key: { correctOrder: shuffled },
        time_limit_seconds: 120
      });
    }
  },
  summarize_spoken_text: {
    section: 'listening',
    userPrompt: (n, topic) => `Write ${n} lecture-style passages (180-250 words each) for a "Summarize Spoken Text" listening task, on the topic of ${topic}. Include 3-4 important keywords. Return JSON: [{"audioText": "...", "keywords": ["...","...","..."]}]`,
    build: (item) => row({
      section: 'listening', task_type: 'summarize_spoken_text', difficulty: pick(DIFFICULTIES),
      prompt: { audioText: item.audioText, instructions: 'Write a summary of 50-70 words.' },
      answer_key: { keywords: item.keywords, minWords: 50, maxWords: 70 },
      time_limit_seconds: 600, word_count: item.audioText.split(/\s+/).length
    })
  },
  mcq_single_listening: {
    section: 'listening',
    userPrompt: (n, topic) => `Write ${n} short spoken-style passages (80-120 words) with a multiple-choice comprehension question, on the topic of ${topic}. Exactly 4 options, exactly one correct. Return JSON: [{"audioText": "...", "question": "...", "options": ["...","...","...","..."], "correctIndex": 0}]`,
    build: (item) => row({
      section: 'listening', task_type: 'mcq_single_listening', difficulty: pick(DIFFICULTIES),
      prompt: { audioText: item.audioText, question: item.question, options: item.options },
      answer_key: { correctIndex: item.correctIndex },
      time_limit_seconds: 60
    })
  },
  mcq_multiple_listening: {
    section: 'listening',
    userPrompt: (n, topic) => `Write ${n} short spoken-style passages (100-150 words) with a multiple-choice comprehension question, on the topic of ${topic}. Exactly 4 options, exactly TWO correct. Return JSON: [{"audioText": "...", "question": "...", "options": ["...","...","...","..."], "correctIndices": [0,2]}]`,
    build: (item) => row({
      section: 'listening', task_type: 'mcq_multiple_listening', difficulty: pick(DIFFICULTIES),
      prompt: { audioText: item.audioText, question: item.question, options: item.options },
      answer_key: { correctIndices: item.correctIndices },
      time_limit_seconds: 120
    })
  },
  highlight_correct_summary: {
    section: 'listening',
    userPrompt: (n, topic) => `Write ${n} short spoken-style passages (100-150 words) on the topic of ${topic}, each with 4 possible one-sentence summaries where exactly one accurately summarizes it and the other three are plausible-sounding but wrong. Return JSON: [{"audioText": "...", "options": ["...","...","...","..."], "correctIndex": 0}]`,
    build: (item) => row({
      section: 'listening', task_type: 'highlight_correct_summary', difficulty: pick(DIFFICULTIES),
      prompt: { audioText: item.audioText, options: item.options },
      answer_key: { correctIndex: item.correctIndex },
      time_limit_seconds: 90
    })
  },
  select_missing_word: {
    section: 'listening',
    userPrompt: (n, topic) => `Write ${n} single sentences (12-20 words) on the topic of ${topic}, each ending in a single important word that could be predicted from context. Also give 3 plausible wrong final words. Return JSON: [{"fullText": "...ends with correctword.", "correctWord": "correctword", "distractors": ["...","...","..."]}]`,
    build: (item) => {
      const audioText = item.fullText.replace(new RegExp(`\\b${item.correctWord}\\b\\.?\\s*$`, 'i'), '[BEEP]');
      const options = [...item.distractors, item.correctWord].sort(() => Math.random() - 0.5);
      return row({
        section: 'listening', task_type: 'select_missing_word', difficulty: pick(DIFFICULTIES),
        prompt: { audioText, fullTextForTTS: item.fullText, options },
        answer_key: { correctIndex: options.indexOf(item.correctWord) },
        time_limit_seconds: 60
      });
    }
  },
  highlight_incorrect_words: {
    section: 'listening',
    userPrompt: (n, topic) => `Write ${n} two-sentence passages (20-30 words total) on the topic of ${topic}. Return JSON: [{"text": "..."}] — plain correct text only, no errors needed, the app will introduce errors itself.`,
    build: (item) => {
      const wordsArr = item.text.split(/\s+/);
      const numErrors = 2 + Math.floor(Math.random() * 2);
      const errorIndices = pickN(wordsArr.map((_, i) => i).filter(i => wordsArr[i].length > 3), Math.min(numErrors, wordsArr.length));
      const displayWords = [...wordsArr];
      errorIndices.forEach(i => { displayWords[i] = pick(Object.values(BLANK_WORD_GROUPS).flat()); });
      return row({
        section: 'listening', task_type: 'highlight_incorrect_words', difficulty: pick(DIFFICULTIES),
        prompt: { audioText: item.text, displayWords },
        answer_key: { incorrectIndices: errorIndices },
        time_limit_seconds: 90
      });
    }
  },
  write_from_dictation: {
    section: 'listening',
    userPrompt: (n, topic) => `Write ${n} single short sentences (6-10 words each) suitable for a dictation task, on the topic of ${topic}. Keep them simple and clearly spoken. Return JSON: [{"text": "..."}]`,
    build: (item) => row({
      section: 'listening', task_type: 'write_from_dictation', difficulty: 'medium',
      prompt: { audioText: item.text }, answer_key: { text: item.text },
      time_limit_seconds: 60, word_count: item.text.split(/\s+/).length
    })
  },
};

// fill_blanks_* types need the AI to mark target words explicitly so the app can find
// their position in the passage reliably (rather than guessing).
const FILL_BLANK_SPECS = {
  fill_blanks_rw: {
    section: 'reading',
    build: (item) => buildFillBlanks(item, 'fill_blanks_rw', true, 120)
  },
  fill_blanks_ro: {
    section: 'reading',
    build: (item) => buildFillBlanks(item, 'fill_blanks_ro', false, 120)
  },
  fill_blanks_listening: {
    section: 'listening',
    build: (item) => buildFillBlanksListening(item)
  },
};

function fillBlanksPrompt(n, topic) {
  return `Write ${n} short passages (3-5 sentences, on the topic of ${topic}) each with 3-5 important words chosen as "blank targets" — words that could sensibly be tested as fill-in-the-blank vocabulary (nouns, verbs, adjectives, or adverbs). Each target word must appear EXACTLY ONCE in the passage, spelled exactly as it appears in the text. Return JSON: [{"passage": "...", "targets": ["word1","word2","word3"]}]`;
}

function buildFillBlanks(item, taskType, withOptions, timeLimit) {
  const { passage, markedPassage, targets } = markBlanks(item.passage, item.targets);
  if (!markedPassage) return null; // couldn't reliably locate all target words, skip
  const answer_key = {};
  const optionsMap = {};
  const wordBank = [];
  targets.forEach((word, idx) => {
    const i = idx + 1;
    if (withOptions) {
      const distractors = pickN(Object.values(BLANK_WORD_GROUPS).flat().filter(w => w.toLowerCase() !== word.toLowerCase()), 3);
      const choices = [...distractors, word].sort(() => Math.random() - 0.5);
      answer_key[i] = choices.indexOf(word);
      optionsMap[i] = choices;
    } else {
      answer_key[i] = word;
      wordBank.push(word);
    }
  });
  if (!withOptions) {
    const allWords = Object.values(BLANK_WORD_GROUPS).flat();
    wordBank.push(...pickN(allWords.filter(w => !wordBank.includes(w)), 3));
  }
  return row({
    section: 'reading', task_type: taskType,
    difficulty: targets.length > 4 ? 'hard' : 'medium',
    prompt: withOptions
      ? { passage: markedPassage, options: optionsMap }
      : { passage: markedPassage, wordBank: wordBank.sort(() => Math.random() - 0.5) },
    answer_key,
    time_limit_seconds: timeLimit
  });
}

function buildFillBlanksListening(item) {
  const { markedPassage, targets } = markBlanks(item.passage, item.targets, true);
  if (!markedPassage) return null;
  return row({
    section: 'listening', task_type: 'fill_blanks_listening',
    difficulty: pick(DIFFICULTIES),
    prompt: { audioText: item.passage, displayText: markedPassage, blankCount: targets.length },
    answer_key: { blanks: targets },
    time_limit_seconds: 90
  });
}

// Replaces each target word's first unused occurrence with a positional marker.
// Returns null markedPassage if any target word can't be found (so the caller skips it
// rather than shipping a broken question).
function markBlanks(passage, targets, listeningStyle = false) {
  let result = passage;
  const foundTargets = [];
  targets.forEach((word, idx) => {
    const marker = listeningStyle ? `_____(${idx + 1})_____` : `{{${idx + 1}}}`;
    const re = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (re.test(result)) {
      result = result.replace(re, marker);
      foundTargets.push(word);
    }
  });
  if (foundTargets.length < 3) return { markedPassage: null, targets: [] }; // too few resolved, not worth keeping
  return { markedPassage: result, targets: foundTargets };
}

// ---------- orchestration ----------

async function generateType(taskType, itemsPerType, itemsPerCall) {
  const spec = SPECS[taskType] || FILL_BLANK_SPECS[taskType];
  const rows = [];
  let callsNeeded = Math.ceil(itemsPerType / itemsPerCall);
  for (let c = 0; c < callsNeeded && rows.length < itemsPerType; c++) {
    const topic = pick(TOPICS);
    const n = Math.min(itemsPerCall, itemsPerType - rows.length);
    try {
      const userPrompt = SPECS[taskType]
        ? SPECS[taskType].userPrompt(n, topic)
        : fillBlanksPrompt(n, topic);
      const items = await callClaude(SYSTEM_PROMPT, userPrompt);
      for (const item of items) {
        try {
          const built = spec.build(item);
          if (built) rows.push(built);
        } catch (e) {
          console.warn(`    skipped one malformed ${taskType} item: ${e.message}`);
        }
      }
    } catch (e) {
      console.warn(`    API call failed for ${taskType}: ${e.message}`);
    }
  }
  await insertRows(rows);
  console.log(`  ${SPECS[taskType]?.section || FILL_BLANK_SPECS[taskType].section}:${taskType}: ${rows.length} items`);
  return rows.length;
}

async function main() {
  const itemsPerType = parseInt(process.argv[2], 10) || 20;
  const itemsPerCall = parseInt(process.argv[3], 10) || 10;
  await initSchema();

  const allTypes = [...Object.keys(SPECS), ...Object.keys(FILL_BLANK_SPECS)];
  let total = 0;
  for (const taskType of allTypes) {
    total += await generateType(taskType, itemsPerType, itemsPerCall);
  }
  console.log(`Generated ${total} AI-written questions total.`);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
