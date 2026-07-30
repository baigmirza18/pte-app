import { useRef, useState } from 'react';
import { speakText } from '../lib/tts';
import { BASE_URL } from '../lib/api';

const SPEED_OPTIONS = [0.8, 1, 1.2, 1.5];
const SPEED_STORAGE_KEY = 'pte_audio_speed';

function getStoredSpeed() {
  if (typeof window === 'undefined') return 1;
  const stored = Number(window.localStorage.getItem(SPEED_STORAGE_KEY));
  return SPEED_OPTIONS.includes(stored) ? stored : 1;
}

// Tries real TTS audio first (generated server-side, cached per question so it's only
// ever paid for once). Falls back to the browser's built-in speech synthesis if real
// audio isn't configured on the backend, or if the request fails for any reason — this
// component should never leave the user with nothing to click.
export function AudioPlayer({ questionId, fallbackText, onPlayed }) {
  const [played, setPlayed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [usingRealAudio, setUsingRealAudio] = useState(null); // null = unknown yet, true/false once determined
  const [speed, setSpeed] = useState(getStoredSpeed);
  const audioElRef = useRef(null);

  function changeSpeed(newSpeed) {
    setSpeed(newSpeed);
    if (typeof window !== 'undefined') window.localStorage.setItem(SPEED_STORAGE_KEY, String(newSpeed));
    // Takes effect immediately even mid-playback for real audio; browser TTS can only
    // pick up a new rate on the next play (the Web Speech API can't change an
    // in-progress utterance's rate).
    if (audioElRef.current) audioElRef.current.playbackRate = newSpeed;
  }

  async function tryRealAudio() {
    if (!questionId) return false;
    try {
      const res = await fetch(`${BASE_URL}/audio/${questionId}`);
      if (!res.ok) return false; // 404 (not configured / no audio for this type) or 502 (generation failed)
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audioEl = new Audio(url);
      audioEl.playbackRate = speed;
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
      audioElRef.current.playbackRate = speed;
      audioElRef.current.play();
      return;
    }
    if (usingRealAudio === false) {
      if (!fallbackText || typeof window === 'undefined' || !window.speechSynthesis) {
        setPlaying(false);
        return;
      }
      await speakText(fallbackText, { rate: speed, onEnd: () => { setPlaying(false); setPlayed(true); onPlayed?.(); } });
      return;
    }

    const realWorked = await tryRealAudio();
    setUsingRealAudio(realWorked);
    if (!realWorked) {
      if (!fallbackText || typeof window === 'undefined' || !window.speechSynthesis) {
        setPlaying(false);
        return;
      }
      await speakText(fallbackText, { rate: speed, onEnd: () => { setPlaying(false); setPlayed(true); onPlayed?.(); } });
    }
  }

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 8 }}>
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
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <span style={{ fontSize: 11, color: 'var(--ink-soft)', fontWeight: 700, letterSpacing: '0.04em' }}>SPEED</span>
        {SPEED_OPTIONS.map((s) => (
          <button
            key={s}
            onClick={() => changeSpeed(s)}
            style={{
              padding: '4px 10px', borderRadius: 999, border: '1px solid var(--line)',
              background: speed === s ? 'var(--ink)' : 'var(--paper-raised)',
              color: speed === s ? '#fff' : 'var(--ink)',
              fontSize: 12, fontWeight: 600
            }}
          >
            {s}x
          </button>
        ))}
      </div>
    </div>
  );
}
