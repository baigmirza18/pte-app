import { useRef, useState } from 'react';
import { speakText } from '../lib/tts';
import { BASE_URL } from '../lib/api';

// Tries real TTS audio first (generated server-side via OpenAI, cached per question so
// it's only ever paid for once). Falls back to the browser's built-in speech synthesis
// if real audio isn't configured on the backend, or if the request fails for any reason —
// this component should never leave the user with nothing to click.
export function AudioPlayer({ questionId, fallbackText, onPlayed }) {
  const [played, setPlayed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [usingRealAudio, setUsingRealAudio] = useState(null); // null = unknown yet, true/false once determined
  const audioElRef = useRef(null);

  async function tryRealAudio() {
    if (!questionId) return false;
    try {
      const res = await fetch(`${BASE_URL}/audio/${questionId}`);
      if (!res.ok) return false; // 404 (not configured / no audio for this type) or 502 (generation failed)
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audioEl = new Audio(url);
      audioElRef.current = audioEl;
      audioEl.onended = () => { setPlaying(false); setPlayed(true); onPlayed?.(); };
      await audioEl.play();
      return true;
    } catch {
      return false;
    }
  }

  async function handlePlay() {
    setPlaying(true);

    // Once we know which mode works for this question, don't re-probe every replay.
    if (usingRealAudio === true && audioElRef.current) {
      audioElRef.current.currentTime = 0;
      audioElRef.current.play();
      return;
    }
    if (usingRealAudio === false) {
      if (!fallbackText || typeof window === 'undefined' || !window.speechSynthesis) {
        setPlaying(false);
        return;
      }
      await speakText(fallbackText, { rate: 0.95, onEnd: () => { setPlaying(false); setPlayed(true); onPlayed?.(); } });
      return;
    }

    const realWorked = await tryRealAudio();
    setUsingRealAudio(realWorked);
    if (!realWorked) {
      if (!fallbackText || typeof window === 'undefined' || !window.speechSynthesis) {
        setPlaying(false);
        return;
      }
      await speakText(fallbackText, { rate: 0.95, onEnd: () => { setPlaying(false); setPlayed(true); onPlayed?.(); } });
    }
  }

  return (
    <button
      onClick={handlePlay}
      disabled={playing}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 10,
        padding: '12px 20px', borderRadius: 10, border: '1px solid var(--line)',
        background: played ? 'var(--teal-soft)' : 'var(--paper-raised)',
        color: played ? 'var(--teal)' : 'var(--ink)',
        fontWeight: 600, fontSize: 14, boxShadow: 'var(--shadow-card)'
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path d="M4 9v6h4l5 5V4L8 9H4z" fill="currentColor" />
        <path d="M17 8a5 5 0 010 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </svg>
      {playing ? 'Playing…' : played ? 'Play again' : 'Play audio'}
    </button>
  );
}
