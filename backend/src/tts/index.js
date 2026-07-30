import * as elevenlabs from './providers/elevenlabs.js';
import * as openai from './providers/openai.js';

// Prefer ElevenLabs when configured — it tests as higher quality than OpenAI's preset
// voices. Falls back to OpenAI if only that's configured. If neither is set, the route
// layer returns 404 and the frontend falls back to browser speech synthesis.
function activeProvider() {
  if (elevenlabs.isConfigured()) return elevenlabs;
  if (openai.isConfigured()) return openai;
  return null;
}

export function isConfigured() {
  return !!activeProvider();
}

export function providerName() {
  const p = activeProvider();
  if (p === elevenlabs) return 'elevenlabs';
  if (p === openai) return 'openai';
  return null;
}

// Simple deterministic string hash — doesn't need to be cryptographically strong,
// just consistent, so the same question_id always maps to the same voice.
function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

// Generalized: `seed` can be a question ID (for single-voice questions) or a composite
// string like `${questionId}:speaker-A` (for assigning distinct voices to each speaker
// in a multi-speaker discussion) — same deterministic hashing either way.
export async function pickVoice(seed) {
  const provider = activeProvider();
  if (!provider) return null;
  return provider.getVoiceForQuestion(seed, hashString);
}

export async function generateSpeech(text, voice) {
  const provider = activeProvider();
  if (!provider) throw new Error('No TTS provider is configured.');
  return provider.generateSpeech(text, voice);
}
