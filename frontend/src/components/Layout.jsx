import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 32px', borderBottom: '1px solid var(--line)', background: 'var(--paper-raised)'
      }}>
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 22, color: 'var(--ink)' }}>
            Boarding<span style={{ color: 'var(--coral)' }}>Pass</span>
          </span>
          <span className="mono" style={{ fontSize: 11, color: 'var(--ink-soft)' }}>PTE PRACTICE</span>
        </Link>

        <nav style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          {user && (
            <>
              <Link to="/" style={navLink}>Dashboard</Link>
              <Link to="/browse" style={navLink}>Practice</Link>
              <Link to="/insights" style={navLink}>Insights</Link>
              <Link to="/history" style={navLink}>History</Link>
              <span style={{ fontSize: 14, color: 'var(--ink-soft)' }}>{user.name}</span>
              <button
                onClick={() => { logout(); navigate('/login'); }}
                style={{ ...ghostBtn }}
              >
                Log out
              </button>
            </>
          )}
          {!user && (
            <>
              <Link to="/login" style={navLink}>Log in</Link>
              <Link to="/register" style={{ ...ghostBtn, textDecoration: 'none', display: 'inline-block' }}>Sign up</Link>
            </>
          )}
        </nav>
      </header>
      <main style={{ flex: 1, padding: '32px', maxWidth: 1080, margin: '0 auto', width: '100%' }}>
        {children}
      </main>
      <footer style={{
        borderTop: '1px solid var(--line)', padding: '16px 32px', textAlign: 'center'
      }}>
        <p style={{ fontSize: 12, color: 'var(--ink-soft)', margin: 0 }}>
          BoardingPass is an independent practice tool with computer-generated questions. It is not
          affiliated with, endorsed by, or produced by Pearson. Scores are practice estimates only,
          not official PTE results.
        </p>
      </footer>
    </div>
  );
}

const navLink = { textDecoration: 'none', color: 'var(--ink)', fontSize: 14, fontWeight: 500 };
const ghostBtn = {
  padding: '8px 16px', borderRadius: 999, border: '1px solid var(--ink)',
  background: 'transparent', color: 'var(--ink)', fontSize: 14, fontWeight: 600
};
