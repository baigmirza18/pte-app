// OpenAI TTS provider. Static 6-voice list, no extra API call needed to pick a voice.

const API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.OPENAI_TTS_MODEL || 'tts-1';

export const VOICES = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'];

export function isConfigured() {
  return !!API_KEY;
}

export async function getVoiceForQuestion(questionId, hashFn) {
  return VOICES[hashFn(questionId) % VOICES.length];
}

export async function generateSpeech(text, voice) {
  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({ model: MODEL, voice, input: text }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`OpenAI TTS error ${res.status}: ${errText.slice(0, 300)}`);
  }
  const arrayBuffer = await res.arrayBuffer();
  return { buffer: Buffer.from(arrayBuffer), contentType: 'audio/mpeg' };
}
