import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AuthCard, authInputStyle, authBtnStyle, authErrorStyle } from './authShared';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Welcome back" subtitle="Log in to continue your PTE practice.">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <input type="email" required placeholder="Email" value={email}
          onChange={(e) => setEmail(e.target.value)} style={authInputStyle} />
        <input type="password" required placeholder="Password" value={password}
          onChange={(e) => setPassword(e.target.value)} style={authInputStyle} />
        {error && <div style={authErrorStyle}>{error}</div>}
        <button type="submit" disabled={busy} style={authBtnStyle}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p style={{ marginTop: 18, fontSize: 14, color: 'var(--ink-soft)' }}>
        New here? <Link to="/register" style={{ color: 'var(--coral)', fontWeight: 600 }}>Create an account</Link>
      </p>
    </AuthCard>
  );
}
