import { useEffect, useState } from 'react';
import { TicketCard } from '../components/TicketCard';

const LABELS = {
  read_aloud: 'Read Aloud', repeat_sentence: 'Repeat Sentence', describe_image: 'Describe Image',
  retell_lecture: 'Retell Lecture', answer_short_question: 'Answer Short Question',
  respond_to_situation: 'Respond to a Situation', summarize_group_discussion: 'Summarize Group Discussion',
  summarize_written_text: 'Summarize Written Text', essay: 'Essay',
  fill_blanks_rw: 'Fill in the Blanks (Reading & Writing)', fill_blanks_ro: 'Fill in the Blanks (Reading)',
  mcq_single: 'Multiple Choice (Single Answer)', mcq_multiple: 'Multiple Choice (Multiple Answers)',
  reorder_paragraphs: 'Re-order Paragraphs',
  summarize_spoken_text: 'Summarize Spoken Text', mcq_single_listening: 'Multiple Choice (Single Answer)',
  mcq_multiple_listening: 'Multiple Choice (Multiple Answers)', fill_blanks_listening: 'Fill in the Blanks',
  highlight_correct_summary: 'Highlight Correct Summary', select_missing_word: 'Select Missing Word',
  highlight_incorrect_words: 'Highlight Incorrect Words', write_from_dictation: 'Write from Dictation',
};

const SECTION_ORDER = ['speaking', 'writing', 'reading', 'listening'];
const SECTION_TITLE = { speaking: 'Speaking', writing: 'Writing', reading: 'Reading', listening: 'Listening' };
const TIME_LIMITS = {
  read_aloud: 40, repeat_sentence: 15, describe_image: 40, retell_lecture: 40, answer_short_question: 10,
  respond_to_situation: 40, summarize_group_discussion: 120,
  summarize_written_text: 600, essay: 1200,
  fill_blanks_rw: 120, fill_blanks_ro: 120, mcq_single: 90, mcq_multiple: 120, reorder_paragraphs: 120,
  summarize_spoken_text: 600, mcq_single_listening: 60, mcq_multiple_listening: 60, fill_blanks_listening: 90,
  highlight_correct_summary: 90, select_missing_word: 60, highlight_incorrect_words: 90, write_from_dictation: 60,
};

export default function Browse() {
  const [counts, setCounts] = useState([]);
  const [activeSection, setActiveSection] = useState('speaking');

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000/api'}/questions/meta/counts`)
      .then((r) => r.json()).then(({ counts }) => setCounts(counts));
  }, []);

  const bySection = counts.filter((c) => c.section === activeSection);

  return (
    <div>
      <h1 style={{ fontSize: 30, marginBottom: 6 }}>Practice modules</h1>
      <p style={{ color: 'var(--ink-soft)', marginBottom: 24 }}>
        Pick a task type to start a timed practice question.
      </p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24, borderBottom: '1px solid var(--line)' }}>
        {SECTION_ORDER.map((s) => (
          <button
            key={s}
            onClick={() => setActiveSection(s)}
            style={{
              padding: '10px 18px', border: 'none', background: 'transparent',
              borderBottom: activeSection === s ? '2px solid var(--coral)' : '2px solid transparent',
              fontWeight: 600, fontSize: 14,
              color: activeSection === s ? 'var(--ink)' : 'var(--ink-soft)'
            }}
          >
            {SECTION_TITLE[s]}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        {bySection.map((c) => (
          <TicketCard
            key={c.task_type}
            section={c.section}
            taskType={c.task_type}
            label={LABELS[c.task_type] || c.task_type}
            count={c.count}
            sample={{ time_limit_seconds: TIME_LIMITS[c.task_type] }}
          />
        ))}
      </div>
    </div>
  );
}
