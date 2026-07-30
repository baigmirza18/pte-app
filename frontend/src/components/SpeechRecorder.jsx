import { useEffect, useRef, useState } from 'react';
import { speakText } from '../lib/tts';

const SpeechRecognition = typeof window !== 'undefined'
  ? (window.SpeechRecognition || window.webkitSpeechRecognition)
  : null;

export function SpeechRecorder({ transcript, onTranscriptChange, disabled }) {
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [supported] = useState(!!SpeechRecognition);
  const recognitionRef = useRef(null);
  // The Web Speech API has no native pause/resume — each start() begins a fresh session
  // whose results are indexed from zero, so without this we'd lose whatever was
  // recognized before pausing. This holds the transcript accumulated from all sessions
  // prior to the current one; the current session's text gets appended to it.
  const committedRef = useRef('');

  useEffect(() => {
    if (!SpeechRecognition) return;
    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      let sessionText = '';
      for (let i = 0; i < event.results.length; i++) {
        sessionText += event.results[i][0].transcript + ' ';
      }
      const combined = (committedRef.current ? committedRef.current + ' ' : '') + sessionText.trim();
      onTranscriptChange(combined.trim());
    };
    rec.onend = () => setRecording(false);
    recognitionRef.current = rec;
    return () => rec.stop();
  }, []);

  function start() {
    if (!supported) return;
    committedRef.current = '';
    onTranscriptChange('');
    recognitionRef.current.start();
    setRecording(true);
    setPaused(false);
  }

  function pause() {
    committedRef.current = transcript; // snapshot what's been recognized so far
    try { recognitionRef.current?.stop(); } catch { /* already stopped, harmless */ }
    setRecording(false);
    setPaused(true);
  }

  function resume() {
    // committedRef already holds everything recognized before this pause — the new
    // session's onresult will append to it rather than overwrite.
    recognitionRef.current.start();
    setRecording(true);
    setPaused(false);
  }

  function restart() {
    try { recognitionRef.current?.stop(); } catch { /* already stopped, harmless */ }
    committedRef.current = '';
    onTranscriptChange('');
    setRecording(false);
    setPaused(false);
  }

  if (!supported) {
    return (
      <div>
        <p style={{ fontSize: 13, color: 'var(--ink-soft)' }}>
          Your browser doesn't support live speech recognition (try Chrome). You can type what you said instead:
        </p>
        <textarea
          rows={3}
          value={transcript}
          onChange={(e) => onTranscriptChange(e.target.value)}
          placeholder="Type your response here for scoring…"
          style={textareaStyle}
        />
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {!recording && !paused && (
          <button onClick={start} disabled={disabled} style={btnStyle('start')}>
            <Dot state="start" />
            Start recording
          </button>
        )}
        {recording && (
          <button onClick={pause} disabled={disabled} style={btnStyle('pause')}>
            <Dot state="pause" />
            Pause
          </button>
        )}
        {paused && (
          <button onClick={resume} disabled={disabled} style={btnStyle('start')}>
            <Dot state="start" />
            Resume
          </button>
        )}
        {(recording || paused) && (
          <button onClick={restart} disabled={disabled} style={ghostBtnStyle}>
            Restart
          </button>
        )}
      </div>
      {transcript && (
        <p style={{ marginTop: 12, fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.5 }}>
          <strong style={{ color: 'var(--ink)' }}>Heard: </strong>{transcript}
        </p>
      )}
    </div>
  );
}

function Dot({ state }) {
  return (
    <span style={{
      width: 10, height: 10, borderRadius: state === 'pause' ? 3 : 999,
      background: '#fff', display: 'inline-block'
    }} />
  );
}

function btnStyle(state) {
  return {
    display: 'inline-flex', alignItems: 'center', gap: 8,
    padding: '10px 18px', borderRadius: 999, border: 'none',
    background: state === 'pause' ? 'var(--coral)' : 'var(--ink)',
    color: '#fff', fontWeight: 600, fontSize: 14,
  };
}

const ghostBtnStyle = {
  padding: '10px 18px', borderRadius: 999, border: '1px solid var(--line)',
  background: 'var(--paper-raised)', color: 'var(--ink)', fontWeight: 600, fontSize: 14,
};

const textareaStyle = {
  width: '100%', padding: 12, borderRadius: 8, border: '1px solid var(--line)',
  fontFamily: 'var(--font-body)', fontSize: 14, resize: 'vertical'
};

export function speak(text, opts = {}) {
  return speakText(text, opts);
}
