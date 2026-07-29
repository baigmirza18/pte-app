import { useEffect, useRef, useState } from 'react';

export function useCountdown(totalSeconds, running, onExpire) {
  const [remaining, setRemaining] = useState(totalSeconds);
  const expiredRef = useRef(false);

  useEffect(() => {
    setRemaining(totalSeconds);
    expiredRef.current = false;
  }, [totalSeconds]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(id);
          if (!expiredRef.current) { expiredRef.current = true; onExpire?.(); }
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  return remaining;
}

function fmt(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export function TimerBadge({ seconds, danger }) {
  return (
    <span
      className="mono"
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '4px 10px', borderRadius: 999,
        background: danger ? 'var(--coral-soft)' : 'var(--teal-soft)',
        color: danger ? 'var(--coral)' : 'var(--teal)',
        fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap'
      }}
    >
      ● {fmt(seconds)}
    </span>
  );
}
