// ElevenLabs TTS provider. Unlike OpenAI's fixed 6-voice list, ElevenLabs voice
// availability varies per account/plan — so instead of hardcoding voice IDs (which
// could be wrong or discontinued), this fetches the account's actual voice list from
// the API and picks deterministically from whatever's really available.

const API_KEY = process.env.ELEVENLABS_API_KEY;
const MODEL_ID = process.env.ELEVENLABS_MODEL_ID || 'eleven_turbo_v2_5'; // cheaper per-character than Multilingual v2

export function isConfigured() {
  return !!API_KEY;
}

let voiceListCache = null;
let voiceListFetchedAt = 0;
const VOICE_LIST_TTL_MS = 60 * 60 * 1000; // re-fetch at most once an hour

async function fetchVoiceList() {
  const now = Date.now();
  if (voiceListCache && (now - voiceListFetchedAt) < VOICE_LIST_TTL_MS) return voiceListCache;

  const res = await fetch('https://api.elevenlabs.io/v1/voices', {
    headers: { 'xi-api-key': API_KEY },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`ElevenLabs voice list error ${res.status}: ${errText.slice(0, 300)}`);
  }
  const data = await res.json();
  const voices = (data.voices || []).map(v => v.voice_id);
  if (!voices.length) throw new Error('ElevenLabs returned no available voices for this account.');
  voiceListCache = voices;
  voiceListFetchedAt = now;
  return voices;
}

export async function getVoiceForQuestion(questionId, hashFn) {
  const voices = await fetchVoiceList();
  return voices[hashFn(questionId) % voices.length];
}

export async function generateSpeech(text, voiceId) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'xi-api-key': API_KEY,
    },
    body: JSON.stringify({ text, model_id: MODEL_ID }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`ElevenLabs TTS error ${res.status}: ${errText.slice(0, 300)}`);
  }
  const arrayBuffer = await res.arrayBuffer();
  return { buffer: Buffer.from(arrayBuffer), contentType: 'audio/mpeg' };
}
