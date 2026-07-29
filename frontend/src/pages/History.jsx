import { useEffect, useState } from 'react';
import { api } from '../lib/api';

const SECTIONS = ['', 'reading', 'listening', 'speaking', 'writing'];

export default function History() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [section, setSection] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const params = { page, pageSize: 15 };
    if (section) params.section = section;
    api.history(params).then(({ items, total }) => { setItems(items); setTotal(total); });
  }, [section, page]);

  return (
    <div>
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>Attempt history</h1>
      <p style={{ color: 'var(--ink-soft)', marginBottom: 20 }}>{total} total attempts recorded.</p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {SECTIONS.map((s) => (
          <button
            key={s || 'all'}
            onClick={() => { setSection(s); setPage(1); }}
            style={{
              padding: '8px 16px', borderRadius: 999, fontSize: 13, fontWeight: 600,
              border: '1px solid var(--line)',
              background: section === s ? 'var(--ink)' : 'var(--paper-raised)',
              color: section === s ? '#fff' : 'var(--ink)'
            }}
          >
            {s ? s[0].toUpperCase() + s.slice(1) : 'All'}
          </button>
        ))}
      </div>

      <div style={{
        background: 'var(--paper-raised)', borderRadius: 'var(--radius)', border: '1px solid var(--line)',
        boxShadow: 'var(--shadow-card)', overflow: 'hidden'
      }}>
        {items.length === 0 && (
          <p style={{ padding: 24, color: 'var(--ink-soft)' }}>No attempts in this category yet.</p>
        )}
        {items.map((it, i) => (
          <div key={it.id} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '14px 20px', borderBottom: i < items.length - 1 ? '1px solid var(--line)' : 'none'
          }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, textTransform: 'capitalize' }}>
                {it.task_type.replace(/_/g, ' ')}
                <span style={{
                  marginLeft: 8, fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
                  color: 'var(--ink-soft)'
                }}>· {it.section}</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 2 }}>
                {new Date(it.created_at).toLocaleString()} · {it.time_taken_seconds ?? '–'}s taken
              </div>
            </div>
            <span className="mono" style={{ fontWeight: 700, fontSize: 16 }}>{Math.round(it.score)}/{Math.round(it.max_score)}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
        <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={pageBtn}>← Previous</button>
        <span style={{ fontSize: 13, color: 'var(--ink-soft)', alignSelf: 'center' }}>Page {page}</span>
        <button disabled={items.length < 15} onClick={() => setPage((p) => p + 1)} style={pageBtn}>Next →</button>
      </div>
    </div>
  );
}

const pageBtn = {
  padding: '8px 16px', borderRadius: 8, border: '1px solid var(--line)',
  background: 'var(--paper-raised)', fontSize: 13, fontWeight: 600
};
