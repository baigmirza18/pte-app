// Splits passage text containing {{1}}, {{2}}... tokens into alternating
// text/blank segments, calling renderBlank(index) for each token.
export function renderWithBlanks(text, renderBlank) {
  const parts = text.split(/(\{\{\d+\}\})/g);
  return parts.map((part, i) => {
    const match = part.match(/^\{\{(\d+)\}\}$/);
    if (match) return <span key={i}>{renderBlank(Number(match[1]))}</span>;
    return <span key={i}>{part}</span>;
  });
}

export const optionRowStyle = {
  display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px',
  border: '1px solid var(--line)', borderRadius: 8, marginBottom: 8, cursor: 'pointer',
  fontSize: 14, lineHeight: 1.5
};

export const selectStyle = {
  display: 'inline-block', margin: '0 3px', padding: '3px 8px', borderRadius: 6,
  border: '1px solid var(--line)', fontFamily: 'var(--font-body)', fontSize: 14,
  background: 'var(--paper)'
};

export const textInputStyle = {
  display: 'inline-block', width: 110, margin: '0 3px', padding: '3px 6px', borderRadius: 6,
  border: '1px solid var(--line)', fontFamily: 'var(--font-mono)', fontSize: 13,
};
