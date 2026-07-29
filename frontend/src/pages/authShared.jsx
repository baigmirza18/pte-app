export function AuthCard({ title, subtitle, children }) {
  return (
    <div style={{ maxWidth: 420, margin: '48px auto 0' }}>
      <div style={{
        background: 'var(--paper-raised)', borderRadius: 'var(--radius)',
        boxShadow: 'var(--shadow-card)', border: '1px solid var(--line)', padding: '32px 28px'
      }}>
        <h1 style={{ fontSize: 26, marginBottom: 6 }}>{title}</h1>
        <p style={{ fontSize: 14, color: 'var(--ink-soft)', marginBottom: 24 }}>{subtitle}</p>
        {children}
      </div>
    </div>
  );
}

export const authInputStyle = {
  padding: '12px 14px', borderRadius: 8, border: '1px solid var(--line)',
  fontSize: 14, fontFamily: 'var(--font-body)'
};

export const authBtnStyle = {
  padding: '12px 14px', borderRadius: 8, border: 'none',
  background: 'var(--ink)', color: '#fff', fontWeight: 600, fontSize: 15, marginTop: 4
};

export const authErrorStyle = {
  background: 'var(--coral-soft)', color: 'var(--coral)', padding: '10px 12px',
  borderRadius: 8, fontSize: 13
};
