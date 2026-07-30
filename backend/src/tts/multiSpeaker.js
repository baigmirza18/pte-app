import { generateSpeech, pickVoice } from './index.js';

// Matches "Speaker A: ", "Speaker B: ", etc. — this is the exact format both the
// template generator and (if extended later) the AI generator produce for
// summarize_group_discussion questions.
const SPEAKER_LABEL_RE = /Speaker\s+([A-Z]):\s*/g;

// Splits "Speaker A: ... Speaker B: ... Speaker C: ..." into individual turns.
// Returns null if fewer than 2 distinct speaker turns are found — callers should
// fall back to normal single-voice generation in that case (e.g. for task types
// that don't use this format at all).
export function parseSpeakerTurns(text) {
  const matches = [...text.matchAll(SPEAKER_LABEL_RE)];
  if (matches.length < 2) return null;

  const turns = [];
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
    const speaker = matches[i][1];
    const turnText = text.slice(start, end).trim();
    if (turnText) turns.push({ speaker, text: turnText });
  }
  return turns.length >= 2 ? turns : null;
}

// Generates one audio clip per speaker turn (each speaker gets a consistent, distinct
// voice for this question) and concatenates them into a single clip. Returns null if
// the text doesn't actually contain multiple speaker turns, so the caller can fall
// back to normal single-voice generation.
export async function generateMultiSpeakerAudio(questionId, text) {
  const turns = parseSpeakerTurns(text);
  if (!turns) return null;

  const buffers = [];
  let contentType = 'audio/mpeg';
  for (const turn of turns) {
    const voice = await pickVoice(`${questionId}:speaker-${turn.speaker}`);
    if (!voice) throw new Error('No voice available for multi-speaker generation');
    const audio = await generateSpeech(turn.text, voice);
    buffers.push(audio.buffer);
    contentType = audio.contentType;
  }
  return { buffer: Buffer.concat(buffers), contentType };
}
