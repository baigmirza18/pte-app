import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const SECTIONS = [
  { key: 'reading', label: 'Reading', color: 'var(--teal)', bg: 'var(--teal-soft)' },
  { key: 'listening', label: 'Listening', color: 'var(--amber)', bg: 'var(--amber-soft)' },
  { key: 'speaking', label: 'Speaking', color: 'var(--coral)', bg: 'var(--coral-soft)' },
  { key: 'writing', label: 'Writing', color: 'var(--ink)', bg: '#EAEAF2' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);
  const [totalQuestions, setTotalQuestions] = useState(null);

  useEffect(() => {
    api.summary().then(({ summary, recent }) => { setSummary(summary); setRecent(recent); });
    api.counts().then(({ counts }) => setTotalQuestions(counts.reduce((a, c) => a + c.count, 0)));
  }, []);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 28 }}>
        <div>
          <div className="mono" style={{ fontSize: 11, color: 'var(--ink-soft)', letterSpacing: '0.08em' }}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </div>
          <h1 style={{ fontSize: 32 }}>Welcome back, {user?.name?.split(' ')[0]}</h1>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <Link to="/insights" style={{
            padding: '12px 22px', borderRadius: 999, border: '1px solid var(--ink)', color: 'var(--ink)',
            textDecoration: 'none', fontWeight: 600, fontSize: 14
          }}>
            View insights
          </Link>
          <Link to="/browse" style={{
            padding: '12px 22px', borderRadius: 999, background: 'var(--ink)', color: '#fff',
            textDecoration: 'none', fontWeight: 600, fontSize: 14
          }}>
            Start practicing →
          </Link>
        </div>
      </div>

      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 32
      }}>
        {SECTIONS.map((s) => (
          <div key={s.key} style={{
            background: 'var(--paper-raised)', borderRadius: 'var(--radius)', border: '1px solid var(--line)',
            boxShadow: 'var(--shadow-card)', padding: '20px'
          }}>
            <div style={{
              display: 'inline-block', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase',
              color: s.color, marginBottom: 12
            }}>{s.label}</div>
            <div className="mono" style={{ fontSize: 34, fontWeight: 600 }}>
              {summary ? summary[`${s.key}_score`] : '–'}
              <span style={{ fontSize: 16, color: 'var(--ink-soft)' }}> /90</span>
            </div>
          </div>
        ))}
      </div>

      <div style={{
        display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 20, alignItems: 'start'
      }}>
        <div style={{
          background: 'var(--paper-raised)', borderRadius: 'var(--radius)', border: '1px solid var(--line)',
          boxShadow: 'var(--shadow-card)', padding: '24px'
        }}>
          <h3 style={{ fontSize: 16, marginBottom: 16 }}>Recent attempts</h3>
          {recent.length === 0 && (
            <p style={{ color: 'var(--ink-soft)', fontSize: 14 }}>
              No attempts yet — pick a module and take your first question.
            </p>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recent.map((r, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 0', borderBottom: i < recent.length - 1 ? '1px solid var(--line)' : 'none'
              }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500, textTransform: 'capitalize' }}>
                    {r.task_type.replace(/_/g, ' ')}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>
                    {new Date(r.created_at).toLocaleString()}
                  </div>
                </div>
                <span className="mono" style={{ fontWeight: 600 }}>{Math.round(r.score)}/90</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{
          background: 'var(--ink)', color: '#fff', borderRadius: 'var(--radius)', padding: '24px'
        }}>
          <div className="mono" style={{ fontSize: 11, letterSpacing: '0.08em', opacity: 0.7, marginBottom: 8 }}>
            QUESTION BANK
          </div>
          <div className="mono" style={{ fontSize: 40, fontWeight: 600 }}>
            {totalQuestions ?? '—'}
          </div>
          <p style={{ fontSize: 13, opacity: 0.75, marginTop: 8 }}>
            questions across 20 task types, all four skills.
          </p>
          <p style={{ fontSize: 13, opacity: 0.75, marginTop: 16 }}>
            Target score: <strong>{user?.target_score}</strong> · Total attempts: <strong>{summary?.total_attempts ?? 0}</strong>
          </p>
        </div>
      </div>
    </div>
  );
}
