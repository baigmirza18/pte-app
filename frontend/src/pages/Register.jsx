import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AuthCard, authInputStyle, authBtnStyle, authErrorStyle } from './authShared';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', target_score: 65 });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      await register({ ...form, target_score: Number(form.target_score) });
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Create your account" subtitle="Track your progress across all four PTE skills.">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <input required placeholder="Full name" value={form.name}
          onChange={(e) => update('name', e.target.value)} style={authInputStyle} />
        <input type="email" required placeholder="Email" value={form.email}
          onChange={(e) => update('email', e.target.value)} style={authInputStyle} />
        <input type="password" required minLength={6} placeholder="Password (min 6 characters)" value={form.password}
          onChange={(e) => update('password', e.target.value)} style={authInputStyle} />
        <label style={{ fontSize: 13, color: 'var(--ink-soft)' }}>
          Target overall score
          <input type="number" min={10} max={90} value={form.target_score}
            onChange={(e) => update('target_score', e.target.value)}
            style={{ ...authInputStyle, width: '100%', marginTop: 6 }} />
        </label>
        {error && <div style={authErrorStyle}>{error}</div>}
        <button type="submit" disabled={busy} style={authBtnStyle}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p style={{ marginTop: 18, fontSize: 14, color: 'var(--ink-soft)' }}>
        Already have an account? <Link to="/login" style={{ color: 'var(--coral)', fontWeight: 600 }}>Log in</Link>
      </p>
    </AuthCard>
  );
}
