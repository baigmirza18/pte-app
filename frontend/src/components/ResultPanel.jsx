export function ResultPanel({ result }) {
  if (!result) return null;
  const pct = Math.round((result.score / result.max_score) * 100);
  const color = pct >= 70 ? 'var(--teal)' : pct >= 40 ? 'var(--amber)' : 'var(--coral)';
  const bg = pct >= 70 ? 'var(--teal-soft)' : pct >= 40 ? 'var(--amber-soft)' : 'var(--coral-soft)';

  return (
    <div style={{
      marginTop: 24, padding: 20, borderRadius: 'var(--radius)',
      background: bg, border: `1px solid ${color}`
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 10 }}>
        <span className="mono" style={{ fontSize: 28, fontWeight: 700, color }}>
          {Math.round(result.score)}
        </span>
        <span style={{ color: 'var(--ink-soft)', fontSize: 14 }}>/ {Math.round(result.max_score)} scaled points</span>
      </div>
      <div style={{ fontSize: 13, color: 'var(--ink-soft)', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {Object.entries(result.breakdown || {}).filter(([k]) => k !== 'note' && k !== 'aiFeedback').map(([k, v]) => (
          <div key={k}>
            <strong style={{ color: 'var(--ink)' }}>{k.replace(/([A-Z])/g, ' $1')}:</strong>{' '}
            {Array.isArray(v) ? v.join(', ') : String(v)}
          </div>
        ))}
      </div>
      {result.breakdown?.note && (
        <p style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 10, fontStyle: 'italic' }}>
          {result.breakdown.note}
        </p>
      )}
      {result.breakdown?.aiFeedback && (
        <div style={{
          marginTop: 16, padding: 16, borderRadius: 8,
          background: 'var(--paper-raised)', border: '1px solid var(--line)'
        }}>
          <div style={{
            fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase',
            color: 'var(--ink-soft)', marginBottom: 8
          }}>
            Personalized feedback
          </div>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--ink)', margin: 0 }}>
            {result.breakdown.aiFeedback}
          </p>
        </div>
      )}
    </div>
  );
}

