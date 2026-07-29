import { useEffect, useRef, useState } from 'react';

const SpeechRecognition = typeof window !== 'undefined'
  ? (window.SpeechRecognition || window.webkitSpeechRecognition)
  : null;

export function SpeechRecorder({ transcript, onTranscriptChange, disabled }) {
  const [recording, setRecording] = useState(false);
  const [supported] = useState(!!SpeechRecognition);
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (!SpeechRecognition) return;
    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      let finalText = '';
      for (let i = 0; i < event.results.length; i++) {
        finalText += event.results[i][0].transcript + ' ';
      }
      onTranscriptChange(finalText.trim());
    };
    rec.onend = () => setRecording(false);
    recognitionRef.current = rec;
    return () => rec.stop();
  }, []);

  function start() {
    if (!supported) return;
    onTranscriptChange('');
    recognitionRef.current.start();
    setRecording(true);
  }
  function stop() {
    recognitionRef.current?.stop();
    setRecording(false);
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
      <button
        onClick={recording ? stop : start}
        disabled={disabled}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          padding: '10px 18px', borderRadius: 999, border: 'none',
          background: recording ? 'var(--coral)' : 'var(--ink)',
          color: '#fff', fontWeight: 600, fontSize: 14,
        }}
      >
        <span style={{
          width: 10, height: 10, borderRadius: recording ? 3 : 999,
          background: '#fff', display: 'inline-block'
        }} />
        {recording ? 'Stop recording' : 'Start recording'}
      </button>
      {transcript && (
        <p style={{ marginTop: 12, fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.5 }}>
          <strong style={{ color: 'var(--ink)' }}>Heard: </strong>{transcript}
        </p>
      )}
    </div>
  );
}

const textareaStyle = {
  width: '100%', padding: 12, borderRadius: 8, border: '1px solid var(--line)',
  fontFamily: 'var(--font-body)', fontSize: 14, resize: 'vertical'
};

export function speak(text, { rate = 0.95 } = {}) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = rate;
  window.speechSynthesis.speak(utter);
}
