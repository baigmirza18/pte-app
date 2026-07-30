import { initSchema } from '../db/db.js';
import { row, insertRows } from './dbInsert.js';
import {
  TOPICS, ACADEMIC_ADJECTIVES, ACADEMIC_VERBS, CONNECTORS,
  BLANK_WORD_GROUPS, SHORT_QA, ESSAY_PROMPT_STEMS, SWT_OPENERS,
  SITUATION_STEMS, SITUATION_ROLES,
  pick, pickN, capitalize
} from './pools.js';

const DIFFICULTIES = ['easy', 'medium', 'hard'];

// ---------- shared passage builders ----------

function buildSentence(topic) {
  const templates = [
    () => `${capitalize(pick(ACADEMIC_ADJECTIVES))} developments in ${topic} ${pick(ACADEMIC_VERBS)} the assumptions researchers held a decade ago.`,
    () => `${pick(CONNECTORS)}, the growth of ${topic} ${pick(ACADEMIC_VERBS)} broader shifts in public policy.`,
    () => `Analysts studying ${topic} have found that early results ${pick(ACADEMIC_VERBS)} more caution than confidence.`,
    () => `A ${pick(ACADEMIC_ADJECTIVES)} body of research now ${pick(ACADEMIC_VERBS)} the long-term effects of ${topic}.`,
    () => `Critics argue that investment in ${topic} ${pick(ACADEMIC_VERBS)} more immediate priorities.`,
  ];
  return pick(templates)();
}

function buildPassage(topic, sentences = 6) {
  const parts = [pick(SWT_OPENERS).replace('{topic}', topic).replace('{adj}', pick(ACADEMIC_ADJECTIVES))];
  for (let i = 1; i < sentences; i++) parts.push(buildSentence(topic));
  return parts.join(' ');
}

// ---------- SPEAKING ----------

function genReadAloud() {
  const topic = pick(TOPICS);
  const sentenceCount = 2 + Math.floor(Math.random() * 2);
  const text = Array.from({ length: sentenceCount }, () => buildSentence(topic)).join(' ');
  const words = text.split(' ').length;
  return row({
    section: 'speaking', task_type: 'read_aloud',
    difficulty: words > 45 ? 'hard' : words > 32 ? 'medium' : 'easy',
    prompt: { text },
    answer_key: { text },
    time_limit_seconds: 40, word_count: words
  });
}

function genRepeatSentence() {
  const topic = pick(TOPICS);
  const text = buildSentence(topic).replace(/^./, c => c.toUpperCase());
  const words = text.split(' ').length;
  return row({
    section: 'speaking', task_type: 'repeat_sentence',
    difficulty: words > 14 ? 'hard' : words > 9 ? 'medium' : 'easy',
    prompt: { text },
    answer_key: { text },
    time_limit_seconds: 15, word_count: words
  });
}

const IMAGE_TYPES = ['bar_chart', 'line_graph', 'pie_chart', 'process_diagram', 'map', 'table'];

function genDescribeImage() {
  const topic = pick(TOPICS);
  const type = pick(IMAGE_TYPES);
  const categories = pickN(['North America', 'Europe', 'Asia', 'South America', 'Africa', 'Oceania'], 4);
  const values = categories.map(() => 10 + Math.floor(Math.random() * 90));
  return row({
    section: 'speaking', task_type: 'describe_image',
    difficulty: pick(DIFFICULTIES),
    prompt: {
      imageType: type,
      title: `${capitalize(topic)} by region`,
      categories, values
    },
    answer_key: {
      keyPoints: [
        `overall trend across ${categories.join(', ')}`,
        `highest value: ${categories[values.indexOf(Math.max(...values))]}`,
        `lowest value: ${categories[values.indexOf(Math.min(...values))]}`,
        `relevance to ${topic}`
      ]
    },
    time_limit_seconds: 40
  });
}

function genRetellLecture() {
  const topic = pick(TOPICS);
  const text = buildPassage(topic, 7);
  const words = text.split(' ').length;
  return row({
    section: 'speaking', task_type: 'retell_lecture',
    difficulty: pick(DIFFICULTIES),
    prompt: { title: capitalize(topic), text },
    answer_key: { keyPoints: [topic, 'main finding', 'implication', 'counterpoint'] },
    time_limit_seconds: 40, word_count: words
  });
}

function genAnswerShortQuestion() {
  const [question, answer] = pick(SHORT_QA);
  return row({
    section: 'speaking', task_type: 'answer_short_question',
    difficulty: 'easy',
    prompt: { question },
    answer_key: { answer },
    time_limit_seconds: 10
  });
}

// Added to PTE Academic Aug 2025 — both are audio-prompt, spoken-response tasks.

function genRespondToSituation() {
  const topic = pick(TOPICS);
  const role = pick(SITUATION_ROLES);
  const situationText = pick(SITUATION_STEMS)
    .replace(/\{W\}/g, role)
    .replace(/\{topic\}/g, topic);
  return row({
    section: 'speaking', task_type: 'respond_to_situation',
    difficulty: pick(DIFFICULTIES),
    prompt: { situationText },
    answer_key: { keyPoints: ['appropriate tone', 'addresses the situation directly', 'clear request or explanation', 'polite closing'] },
    time_limit_seconds: 40
  });
}

function genSummarizeGroupDiscussion() {
  const topic = pick(TOPICS);
  const speakers = ['Speaker A', 'Speaker B', 'Speaker C'];
  const turns = [
    `${speakers[0]}: I think ${topic} is one of the most important areas we should focus on right now, mainly because it ${pick(ACADEMIC_VERBS)} broader outcomes across the field.`,
    `${speakers[1]}: I agree it matters, but I'm not sure the current approach to ${topic} is ${pick(ACADEMIC_ADJECTIVES)} enough to justify more investment yet.`,
    `${speakers[2]}: ${pick(CONNECTORS)}, some early results suggest the opposite — that ${topic} is already showing measurable benefits.`,
    `${speakers[0]}: That's fair, but I still think we need more evidence before drawing firm conclusions about ${topic}.`,
    `${speakers[1]}: Maybe a middle ground is to pilot a smaller-scale version of ${topic} first and evaluate before scaling up.`,
    `${speakers[2]}: That seems like a reasonable compromise everyone could agree on.`,
  ];
  const discussionText = turns.join(' ');
  return row({
    section: 'speaking', task_type: 'summarize_group_discussion',
    difficulty: pick(DIFFICULTIES),
    prompt: { title: capitalize(topic), discussionText },
    answer_key: { keyPoints: [topic, 'differing viewpoints presented', 'point of agreement or compromise', 'overall discussion purpose'] },
    time_limit_seconds: 120,
    word_count: discussionText.split(/\s+/).length
  });
}

// ---------- WRITING ----------

function genSummarizeWrittenText() {
  const topic = pick(TOPICS);
  const text = buildPassage(topic, 8);
  const words = text.split(' ').length;
  return row({
    section: 'writing', task_type: 'summarize_written_text',
    difficulty: pick(DIFFICULTIES),
    prompt: { passage: text, instructions: 'Summarize the passage in one sentence (5-75 words).' },
    answer_key: { keywords: [topic, ...pickN(BLANK_WORD_GROUPS.nouns, 3)], minWords: 5, maxWords: 75 },
    time_limit_seconds: 600, word_count: words
  });
}

function genEssay() {
  const topic = pick(TOPICS);
  const stem = pick(ESSAY_PROMPT_STEMS).replace('{topic}', topic);
  return row({
    section: 'writing', task_type: 'essay',
    difficulty: pick(DIFFICULTIES),
    prompt: { question: stem, instructions: 'Write 200-300 words.' },
    answer_key: { keywords: [topic, ...pickN(BLANK_WORD_GROUPS.nouns, 4)], minWords: 200, maxWords: 300 },
    time_limit_seconds: 1200
  });
}

// ---------- READING ----------

function getBlankTemplates(topic) {
  return [
    { text: t => `A recent ${t.W} in ${topic} funding has raised concerns among local communities.`, group: 'change_nouns' },
    { text: t => `Experts believe that ${topic} will ${t.W} the way industries operate within a decade.`, group: 'verbs' },
    { text: t => `The ${t.W} growth of ${topic} has drawn attention from researchers worldwide.`, group: 'adjectives' },
    { text: t => `Investment in ${topic} has ${t.W} increased over the past five years.`, group: 'adverbs' },
    { text: t => `A ${t.W} body of evidence now supports new approaches to ${topic}.`, group: 'adjectives' },
    { text: t => `Policymakers must ${t.W} the risks associated with ${topic} before acting.`, group: 'verbs' },
  ];
}

// Shuffles the template pool and returns `count` of them with no repeats within a single
// passage (falls back to cycling only if more blanks are requested than templates exist).
function pickDistinctTemplates(topic, count) {
  const shuffled = getBlankTemplates(topic).sort(() => Math.random() - 0.5);
  const out = [];
  for (let i = 0; i < count; i++) out.push(shuffled[i % shuffled.length]);
  return out;
}

function genFillBlanksRW() {
  const topic = pick(TOPICS);
  const numBlanks = 3 + Math.floor(Math.random() * 3);
  const templates = pickDistinctTemplates(topic, numBlanks);
  const sentences = [];
  const answer_key = {};
  const optionsMap = {};
  templates.forEach((tmpl, idx) => {
    const i = idx + 1;
    const correct = pick(BLANK_WORD_GROUPS[tmpl.group]);
    const distractors = pickN(BLANK_WORD_GROUPS[tmpl.group].filter(w => w !== correct), 3);
    const choices = [...distractors, correct].sort(() => Math.random() - 0.5);
    sentences.push(tmpl.text({ W: `{{${i}}}` }));
    answer_key[i] = choices.indexOf(correct);
    optionsMap[i] = choices;
  });
  return row({
    section: 'reading', task_type: 'fill_blanks_rw',
    difficulty: numBlanks > 4 ? 'hard' : 'medium',
    prompt: { passage: sentences.join(' '), options: optionsMap },
    answer_key,
    time_limit_seconds: 120
  });
}

function genFillBlanksRO() {
  const topic = pick(TOPICS);
  const numBlanks = 4 + Math.floor(Math.random() * 3);
  const templates = pickDistinctTemplates(topic, numBlanks);
  const sentences = [];
  const answer_key = {};
  const wordBank = [];
  templates.forEach((tmpl, idx) => {
    const i = idx + 1;
    const correct = pick(BLANK_WORD_GROUPS[tmpl.group]);
    sentences.push(tmpl.text({ W: `{{${i}}}` }));
    answer_key[i] = correct;
    wordBank.push(correct);
  });
  // add a few distractor words from random groups
  const allWords = Object.values(BLANK_WORD_GROUPS).flat();
  wordBank.push(...pickN(allWords.filter(w => !wordBank.includes(w)), 3));
  return row({
    section: 'reading', task_type: 'fill_blanks_ro',
    difficulty: numBlanks > 5 ? 'hard' : 'medium',
    prompt: { passage: sentences.join(' '), wordBank: wordBank.sort(() => Math.random() - 0.5) },
    answer_key,
    time_limit_seconds: 120
  });
}

function genMcq(multiple) {
  const topic = pick(TOPICS);
  const passage = buildPassage(topic, 6);
  const correctCount = multiple ? 2 : 1;
  const usedVerbs = pickN(ACADEMIC_VERBS, correctCount);
  const correctStatements = usedVerbs.map(v => `${capitalize(topic)} ${v} broader industry trends.`);
  const otherTopics = pickN(TOPICS.filter(t => t !== topic), 4 - correctCount);
  const wrongStatements = otherTopics.map(t => `${capitalize(t)} has no measurable relationship with ${topic}.`);
  const options = [...correctStatements, ...wrongStatements].sort(() => Math.random() - 0.5);
  const correctIndices = correctStatements.map(s => options.indexOf(s));
  return row({
    section: 'reading', task_type: multiple ? 'mcq_multiple' : 'mcq_single',
    difficulty: pick(DIFFICULTIES),
    prompt: {
      passage,
      question: multiple ? 'Which of the following statements are supported by the passage?' : 'What is the main idea of the passage?',
      options
    },
    answer_key: multiple ? { correctIndices } : { correctIndex: correctIndices[0] },
    time_limit_seconds: multiple ? 120 : 90
  });
}

function genReorderParagraphs() {
  const topic = pick(TOPICS);
  const paragraphs = [
    `${capitalize(topic)} has become one of the most closely studied areas in contemporary research.`,
    `${pick(CONNECTORS)}, early studies focused primarily on short-term outcomes rather than lasting effects.`,
    `As more longitudinal data became available, researchers began to revise their initial conclusions.`,
    `Today, most experts agree that a more nuanced understanding of ${topic} is required.`,
  ];
  const order = paragraphs.map((_, i) => i);
  const shuffled = [...order].sort(() => Math.random() - 0.5);
  // prompt.paragraphs[k] = paragraphs[shuffled[k]] (the text shown at display position k)
  // answer_key.correctOrder[k] = shuffled[k] = that displayed paragraph's true rank in the
  // original passage. To reconstruct the passage, arrange display positions so this value
  // is ascending, i.e. correct sequence of display-indices = argsort(correctOrder).
  return row({
    section: 'reading', task_type: 'reorder_paragraphs',
    difficulty: pick(DIFFICULTIES),
    prompt: { paragraphs: shuffled.map(i => paragraphs[i]) },
    answer_key: { correctOrder: shuffled },
    time_limit_seconds: 120
  });
}

// ---------- LISTENING ----------
// All listening items store `audioText`; the frontend reads it aloud via the
// Web Speech Synthesis API instead of pre-rendered audio files.

function genSummarizeSpokenText() {
  const topic = pick(TOPICS);
  const text = buildPassage(topic, 8);
  return row({
    section: 'listening', task_type: 'summarize_spoken_text',
    difficulty: pick(DIFFICULTIES),
    prompt: { audioText: text, instructions: 'Write a summary of 50-70 words.' },
    answer_key: { keywords: [topic, ...pickN(BLANK_WORD_GROUPS.nouns, 3)], minWords: 50, maxWords: 70 },
    time_limit_seconds: 600, word_count: text.split(' ').length
  });
}

function genMcqListening(multiple) {
  const topic = pick(TOPICS);
  const audioText = buildPassage(topic, 6);
  const correctCount = multiple ? 2 : 1;
  const usedVerbs = pickN(ACADEMIC_VERBS, correctCount);
  const correctStatements = usedVerbs.map(v => `${capitalize(topic)} ${v} broader trends discussed in the recording.`);
  const otherTopics = pickN(TOPICS.filter(t => t !== topic), 4 - correctCount);
  const wrongStatements = otherTopics.map(t => `${capitalize(t)} was not mentioned in the recording.`);
  const options = [...correctStatements, ...wrongStatements].sort(() => Math.random() - 0.5);
  const correctIndices = correctStatements.map(s => options.indexOf(s));
  return row({
    section: 'listening', task_type: multiple ? 'mcq_multiple_listening' : 'mcq_single_listening',
    difficulty: pick(DIFFICULTIES),
    prompt: {
      audioText,
      question: multiple ? 'Which statements are consistent with the recording?' : 'What is the speaker mainly discussing?',
      options
    },
    answer_key: multiple ? { correctIndices } : { correctIndex: correctIndices[0] },
    time_limit_seconds: 60
  });
}

function genFillBlanksListening() {
  const topic = pick(TOPICS);
  const numBlanks = 3 + Math.floor(Math.random() * 2);
  const words = [];
  const displayParts = [];
  const fullParts = [];
  for (let i = 1; i <= numBlanks; i++) {
    const tmpl = pick(getBlankTemplates(topic));
    const correct = pick(BLANK_WORD_GROUPS[tmpl.group]);
    fullParts.push(tmpl.text({ W: correct }));
    displayParts.push(tmpl.text({ W: `_____(${i})_____` }));
    words.push(correct);
  }
  return row({
    section: 'listening', task_type: 'fill_blanks_listening',
    difficulty: pick(DIFFICULTIES),
    prompt: { audioText: fullParts.join(' '), displayText: displayParts.join(' '), blankCount: numBlanks },
    answer_key: { blanks: words },
    time_limit_seconds: 90
  });
}

function genHighlightCorrectSummary() {
  const topic = pick(TOPICS);
  const audioText = buildPassage(topic, 7);
  const correct = `The recording discusses recent developments in ${topic} and their broader implications.`;
  const wrong = pickN(TOPICS.filter(t => t !== topic), 3)
    .map(t => `The recording primarily argues against continued investment in ${t}.`);
  const options = [correct, ...wrong].sort(() => Math.random() - 0.5);
  return row({
    section: 'listening', task_type: 'highlight_correct_summary',
    difficulty: pick(DIFFICULTIES),
    prompt: { audioText, options },
    answer_key: { correctIndex: options.indexOf(correct) },
    time_limit_seconds: 90
  });
}

function genSelectMissingWord() {
  const topic = pick(TOPICS);
  const tmpl = pick(getBlankTemplates(topic));
  const correct = pick(BLANK_WORD_GROUPS[tmpl.group]);
  const fullText = tmpl.text({ W: correct });
  const audioText = fullText.replace(new RegExp(`\\b${correct}\\b(?!.*\\b${correct}\\b)`), '[BEEP]');
  const distractors = pickN(BLANK_WORD_GROUPS[tmpl.group].filter(w => w !== correct), 3);
  const options = [...distractors, correct].sort(() => Math.random() - 0.5);
  return row({
    section: 'listening', task_type: 'select_missing_word',
    difficulty: pick(DIFFICULTIES),
    prompt: { audioText, fullTextForTTS: fullText, options },
    answer_key: { correctIndex: options.indexOf(correct) },
    time_limit_seconds: 60
  });
}

function genHighlightIncorrectWords() {
  const topic = pick(TOPICS);
  const text = buildSentence(topic) + ' ' + buildSentence(topic);
  const wordsArr = text.split(' ');
  const numErrors = 2 + Math.floor(Math.random() * 2);
  const errorIndices = pickN(wordsArr.map((_, i) => i).filter(i => wordsArr[i].length > 3), numErrors);
  const displayWords = [...wordsArr];
  errorIndices.forEach(i => {
    const replacement = pick(Object.values(BLANK_WORD_GROUPS).flat());
    displayWords[i] = replacement;
  });
  return row({
    section: 'listening', task_type: 'highlight_incorrect_words',
    difficulty: pick(DIFFICULTIES),
    prompt: { audioText: text, displayWords },
    answer_key: { incorrectIndices: errorIndices },
    time_limit_seconds: 90
  });
}

function genWriteFromDictation() {
  const topic = pick(TOPICS);
  const text = buildSentence(topic);
  const shortText = text.split(' ').slice(0, 6 + Math.floor(Math.random() * 4)).join(' ');
  return row({
    section: 'listening', task_type: 'write_from_dictation',
    difficulty: 'medium',
    prompt: { audioText: shortText },
    answer_key: { text: shortText },
    time_limit_seconds: 60, word_count: shortText.split(' ').length
  });
}

// ---------- orchestration ----------

const GENERATORS = [
  ['speaking:read_aloud', genReadAloud],
  ['speaking:repeat_sentence', genRepeatSentence],
  ['speaking:describe_image', genDescribeImage],
  ['speaking:retell_lecture', genRetellLecture],
  ['speaking:answer_short_question', genAnswerShortQuestion],
  ['speaking:respond_to_situation', genRespondToSituation],
  ['speaking:summarize_group_discussion', genSummarizeGroupDiscussion],
  ['writing:summarize_written_text', genSummarizeWrittenText],
  ['writing:essay', genEssay],
  ['reading:fill_blanks_rw', genFillBlanksRW],
  ['reading:fill_blanks_ro', genFillBlanksRO],
  ['reading:mcq_single', () => genMcq(false)],
  ['reading:mcq_multiple', () => genMcq(true)],
  ['reading:reorder_paragraphs', genReorderParagraphs],
  ['listening:summarize_spoken_text', genSummarizeSpokenText],
  ['listening:mcq_single_listening', () => genMcqListening(false)],
  ['listening:mcq_multiple_listening', () => genMcqListening(true)],
  ['listening:fill_blanks_listening', genFillBlanksListening],
  ['listening:highlight_correct_summary', genHighlightCorrectSummary],
  ['listening:select_missing_word', genSelectMissingWord],
  ['listening:highlight_incorrect_words', genHighlightIncorrectWords],
  ['listening:write_from_dictation', genWriteFromDictation],
];

async function generateAll(perType = 150) {
  let total = 0;
  for (const [label, fn] of GENERATORS) {
    const rows = [];
    // dedupe by prompt text within a type to avoid too many near-identical items
    const seen = new Set();
    let attempts = 0;
    while (rows.length < perType && attempts < perType * 4) {
      attempts++;
      const r = fn();
      const key = r.prompt.slice(0, 120);
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push(r);
    }
    await insertRows(rows);
    total += rows.length;
    console.log(`  ${label}: ${rows.length} items`);
  }
  console.log(`Generated ${total} questions total.`);
}

// Allow: node generateQuestions.js [perType]
const perTypeArg = parseInt(process.argv[2], 10);
await initSchema();
await generateAll(Number.isFinite(perTypeArg) ? perTypeArg : 150);
process.exit(0);
