// Browser speechSynthesis voice quality varies wildly by OS/browser — the *default*
// voice is often the older, more robotic one even when better voices are installed.
// Chrome/Edge in particular often expose noticeably more natural "Online"/"Natural"/
// "Neural" voices alongside the classic robotic ones; this picks the best one available
// rather than trusting whatever the browser defaults to.

let cachedVoice = null;
let voicesReadyPromise = null;

// Ranked by how natural these tend to sound in practice, based on common naming
// conventions across Chrome, Edge, and OS-level voice packs. Not exhaustive — falls
// through to "any English voice" if nothing matches.
const QUALITY_HINTS = [
  /neural/i, /natural/i, /online/i, /premium/i, /enhanced/i,
  /google/i, // Chrome's "Google US English" etc. are generally clearer than legacy OS voices
];

function waitForVoices() {
  if (voicesReadyPromise) return voicesReadyPromise;
  voicesReadyPromise = new Promise((resolve) => {
    const existing = window.speechSynthesis.getVoices();
    if (existing.length > 0) return resolve(existing);
    // Some browsers (notably Chrome) load voices asynchronously and fire this event once ready.
    const onVoicesChanged = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        window.speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged);
        resolve(voices);
      }
    };
    window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged);
    // Fallback in case the event never fires on some browsers — don't hang forever.
    setTimeout(() => resolve(window.speechSynthesis.getVoices()), 1000);
  });
  return voicesReadyPromise;
}

export async function getBestVoice() {
  if (cachedVoice) return cachedVoice;
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;

  const voices = await waitForVoices();
  const englishVoices = voices.filter(v => v.lang?.toLowerCase().startsWith('en'));
  const pool = englishVoices.length ? englishVoices : voices;
  if (!pool.length) return null;

  for (const hint of QUALITY_HINTS) {
    const match = pool.find(v => hint.test(v.name));
    if (match) { cachedVoice = match; return match; }
  }
  // No quality hint matched — prefer a US/UK English voice over other English locales,
  // then just take the first available as a last resort.
  const preferredLocale = pool.find(v => /en-(US|GB)/i.test(v.lang)) || pool[0];
  cachedVoice = preferredLocale;
  return preferredLocale;
}

export async function speakText(text, { rate = 0.95, pitch = 1, onEnd } = {}) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return false;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = rate;
  utter.pitch = pitch;
  const voice = await getBestVoice();
  if (voice) utter.voice = voice;
  if (onEnd) utter.onend = onEnd;
  window.speechSynthesis.speak(utter);
  return true;
}
