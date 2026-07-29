import { Link } from 'react-router-dom';

const SECTION_LABEL = { reading: 'Reading', listening: 'Listening', speaking: 'Speaking', writing: 'Writing' };
const SECTION_COLOR = {
  reading: 'var(--teal)', listening: 'var(--amber)', speaking: 'var(--coral)', writing: 'var(--ink)'
};

function fmtTime(s) {
  if (s >= 60) return `${Math.round(s / 60)} min`;
  return `${s} sec`;
}

export function TicketCard({ section, taskType, label, count, sample }) {
  const color = SECTION_COLOR[section];
  return (
    <Link
      to={`/practice/${section}/${taskType}`}
      style={{ textDecoration: 'none', color: 'inherit' }}
    >
      <div style={{
        display: 'flex', background: 'var(--paper-raised)', borderRadius: 'var(--radius)',
        boxShadow: 'var(--shadow-card)', overflow: 'hidden', border: '1px solid var(--line)',
        transition: 'transform 0.15s ease', cursor: 'pointer'
      }}
        onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
        onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
      >
        <div style={{ flex: 1, padding: '18px 20px' }}>
          <div style={{
            fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase',
            color, marginBottom: 6
          }}>
            {SECTION_LABEL[section]}
          </div>
          <h3 style={{ fontSize: 18, marginBottom: 6 }}>{label}</h3>
          <p style={{ fontSize: 13, color: 'var(--ink-soft)', margin: 0 }}>
            {count} question{count === 1 ? '' : 's'} available
          </p>
        </div>
        <div style={{
          width: 1, background: `repeating-linear-gradient(to bottom, var(--line) 0 6px, transparent 6px 12px)`
        }} />
        <div style={{
          width: 92, display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', gap: 4, background: 'var(--paper)', padding: '10px 8px'
        }}>
          <span className="mono" style={{ fontSize: 11, color: 'var(--ink-soft)' }}>TIME LIMIT</span>
          <span className="mono" style={{ fontSize: 16, fontWeight: 600 }}>{fmtTime(sample?.time_limit_seconds || 60)}</span>
        </div>
      </div>
    </Link>
  );
}
