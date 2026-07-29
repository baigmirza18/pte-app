import { useState } from 'react';
import { speak } from './SpeechRecorder';

export function AudioPlayer({ text, onPlayed }) {
  const [played, setPlayed] = useState(false);
  const [playing, setPlaying] = useState(false);

  function handlePlay() {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      alert('Speech synthesis is not supported in this browser.');
      return;
    }
    setPlaying(true);
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.95;
    utter.onend = () => { setPlaying(false); setPlayed(true); onPlayed?.(); };
    window.speechSynthesis.speak(utter);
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
