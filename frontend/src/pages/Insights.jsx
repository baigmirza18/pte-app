import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

const LABELS = {
  read_aloud: 'Read Aloud', repeat_sentence: 'Repeat Sentence', describe_image: 'Describe Image',
  retell_lecture: 'Retell Lecture', answer_short_question: 'Answer Short Question',
  respond_to_situation: 'Respond to a Situation', summarize_group_discussion: 'Summarize Group Discussion',
  summarize_written_text: 'Summarize Written Text', essay: 'Essay',
  fill_blanks_rw: 'Fill in the Blanks (R&W)', fill_blanks_ro: 'Fill in the Blanks (Reading)',
  mcq_single: 'Multiple Choice (Single)', mcq_multiple: 'Multiple Choice (Multiple)',
  reorder_paragraphs: 'Re-order Paragraphs',
  summarize_spoken_text: 'Summarize Spoken Text', mcq_single_listening: 'Multiple Choice (Single)',
  mcq_multiple_listening: 'Multiple Choice (Multiple)', fill_blanks_listening: 'Fill in the Blanks',
  highlight_correct_summary: 'Highlight Correct Summary', select_missing_word: 'Select Missing Word',
  highlight_incorrect_words: 'Highlight Incorrect Words', write_from_dictation: 'Write from Dictation',
};
const SECTION_COLOR = { reading: 'var(--teal)', listening: 'var(--amber)', speaking: 'var(--coral)', writing: 'var(--ink)' };
const TREND_LABEL = {
  improving: ['↑ Improving', 'var(--teal)'],
  declining: ['↓ Declining', 'var(--coral)'],
  steady: ['→ Steady', 'var(--ink-soft)'],
  not_enough_data: ['Not enough data yet', 'var(--ink-soft)'],
};

const cardStyle = {
  background: 'var(--paper-raised)', borderRadius: 'var(--radius)', border: '1px solid var(--line)',
  boxShadow: 'var(--shadow-card)', padding: 22
};

export default function Insights() {
  const [data, setData] = useState(null);

  useEffect(() => { api.insights().then(setData); }, []);

  if (!data) return <p style={{ color: 'var(--ink-soft)' }}>Loading insights…</p>;

  if (!data.hasEnoughData) {
    return (
      <div>
        <h1 style={{ fontSize: 28, marginBottom: 10 }}>Performance insights</h1>
        <div style={cardStyle}>
          <p style={{ color: 'var(--ink-soft)', marginBottom: 16 }}>
            Complete at least 2 attempts in a task type to unlock weak-area recommendations.
          </p>
          <Link to="/browse" style={{ color: 'var(--coral)', fontWeight: 600, textDecoration: 'none' }}>
            Start practicing →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ fontSize: 28, marginBottom: 4 }}>Performance insights</h1>
      <p style={{ color: 'var(--ink-soft)', marginBottom: 24 }}>
        Based on {data.bySection.reduce((s, b) => s + b.attempts, 0)} scored attempts.
      </p>

      {/* Section trends */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 28 }}>
        {data.bySection.map((s) => {
          const trend = data.trendBySection[s.section];
          const [label, color] = TREND_LABEL[trend?.direction] || TREND_LABEL.steady;
          return (
            <div key={s.section} style={cardStyle}>
              <div style={{
                fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase',
                color: SECTION_COLOR[s.section], marginBottom: 10
              }}>{s.section}</div>
              <div className="mono" style={{ fontSize: 30, fontWeight: 700 }}>{s.avg_score}<span style={{ fontSize: 14, color: 'var(--ink-soft)' }}>/90</span></div>
              <div style={{ fontSize: 13, fontWeight: 600, color, marginTop: 8 }}>{label}</div>
            </div>
          );
        })}
      </div>

      {/* Weakest task types with tips */}
      <h3 style={{ fontSize: 18, marginBottom: 12 }}>Where to focus next</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 28 }}>
        {data.weakestTaskTypes.map((t) => (
          <div key={t.task_type} style={{ ...cardStyle, borderLeft: `4px solid ${SECTION_COLOR[t.section]}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: SECTION_COLOR[t.section] }}>
                  {t.section}
                </span>
                <h4 style={{ fontSize: 16, marginTop: 4 }}>{LABELS[t.task_type] || t.task_type}</h4>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span className="mono" style={{ fontSize: 20, fontWeight: 700, color: 'var(--coral)' }}>{t.avg_score}</span>
                <div style={{ fontSize: 11, color: 'var(--ink-soft)' }}>{t.attempts} attempts</div>
              </div>
            </div>
            <p style={{ fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.6, margin: 0 }}>{t.tip}</p>
            <Link
              to={`/practice/${t.section}/${t.task_type}`}
              style={{ display: 'inline-block', marginTop: 12, fontSize: 13, fontWeight: 600, color: 'var(--coral)', textDecoration: 'none' }}
            >
              Practice this now →
            </Link>
          </div>
        ))}
        {data.weakestTaskTypes.length === 0 && (
          <p style={{ color: 'var(--ink-soft)', fontSize: 14 }}>Complete a couple more attempts per task type to surface specific weak areas.</p>
        )}
      </div>

      {/* Section-level recommendation */}
      {data.sectionRecommendation && (
        <div style={{ ...cardStyle, background: 'var(--ink)', color: '#fff', marginBottom: 28 }}>
          <div className="mono" style={{ fontSize: 11, letterSpacing: '0.06em', opacity: 0.7, marginBottom: 8 }}>
            BIGGEST OPPORTUNITY: {data.sectionRecommendation.section.toUpperCase()}
          </div>
          <p style={{ fontSize: 14, lineHeight: 1.6, margin: 0, opacity: 0.9 }}>{data.sectionRecommendation.tip}</p>
        </div>
      )}

      {/* Strongest areas */}
      {data.strongestTaskTypes.length > 0 && (
        <>
          <h3 style={{ fontSize: 18, marginBottom: 12 }}>Your strongest areas</h3>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {data.strongestTaskTypes.map((t) => (
              <div key={t.task_type} style={{
                ...cardStyle, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 10
              }}>
                <span className="mono" style={{ fontWeight: 700, color: 'var(--teal)' }}>{t.avg_score}</span>
                <span style={{ fontSize: 13 }}>{LABELS[t.task_type] || t.task_type}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
