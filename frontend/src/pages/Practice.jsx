import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useCountdown, TimerBadge } from '../components/Timer';
import { SpeechRecorder } from '../components/SpeechRecorder';
import { AudioPlayer } from '../components/AudioPlayer';
import { ResultPanel } from '../components/ResultPanel';
import { renderWithBlanks, optionRowStyle, selectStyle, textInputStyle } from '../components/BlankUtils';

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

const cardStyle = {
  background: 'var(--paper-raised)', borderRadius: 'var(--radius)', border: '1px solid var(--line)',
  boxShadow: 'var(--shadow-card)', padding: 28
};
const primaryBtn = {
  padding: '12px 24px', borderRadius: 999, border: 'none', background: 'var(--ink)',
  color: '#fff', fontWeight: 600, fontSize: 14
};
const passageStyle = { fontSize: 16, lineHeight: 1.8, color: 'var(--ink)' };

export default function Practice() {
  const { section, taskType } = useParams();
  const [question, setQuestion] = useState(null);
  const [response, setResponse] = useState({});
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [running, setRunning] = useState(false);
  const startRef = useRef(null);

  function loadQuestion() {
    setResult(null);
    setResponse({});
    setRunning(false);
    api.randomQuestion({ section, task_type: taskType }).then(setQuestion);
  }

  useEffect(() => { loadQuestion(); }, [section, taskType]);

  const remaining = useCountdown(question?.time_limit_seconds || 60, running, () => handleSubmit());

  function start() {
    startRef.current = Date.now();
    setRunning(true);
  }

  async function handleSubmit() {
    if (!question || submitting || result) return;
    setSubmitting(true);
    setRunning(false);
    const timeTaken = startRef.current ? Math.round((Date.now() - startRef.current) / 1000) : 0;
    try {
      const res = await api.submitAttempt({
        question_id: question.id, response, time_taken_seconds: timeTaken
      });
      setResult(res);
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!question) return <p style={{ color: 'var(--ink-soft)' }}>Loading question…</p>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <Link to="/browse" style={{ fontSize: 13, color: 'var(--ink-soft)', textDecoration: 'none' }}>← Back to modules</Link>
        <TimerBadge seconds={remaining} danger={remaining <= 10} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', margin: '10px 0 20px' }}>
        <h1 style={{ fontSize: 26 }}>{LABELS[taskType] || taskType}</h1>
        <span style={{
          fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase',
          color: 'var(--ink-soft)'
        }}>{question.difficulty}</span>
      </div>

      <div style={cardStyle}>
        <TaskBody
          question={question}
          response={response}
          setResponse={setResponse}
          running={running}
          onStart={start}
          disabled={!!result}
        />

        {!result && (
          <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
            {!running && <button style={primaryBtn} onClick={start}>Start question</button>}
            {running && (
              <button style={primaryBtn} onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Scoring (personalized feedback can take a few seconds)…' : 'Submit answer'}
              </button>
            )}
          </div>
        )}

        <ResultPanel result={result} />

        {result && (
          <button style={{ ...primaryBtn, marginTop: 20, background: 'var(--teal)' }} onClick={loadQuestion}>
            Next question →
          </button>
        )}
      </div>
    </div>
  );
}

function TaskBody({ question, response, setResponse, running, onStart, disabled }) {
  const { id: questionId, task_type, prompt } = question;
  const set = (patch) => setResponse((r) => ({ ...r, ...patch }));

  switch (task_type) {
    // ---------- SPEAKING ----------
    // Read Aloud is the one speaking task where the text IS shown on screen in the real
    // exam (you're reading it aloud). Every other speaking task below is audio-only in
    // the real exam — no transcript visible — so we use AudioPlayer instead of <p> text.
    case 'read_aloud':
      return (
        <>
          <p style={passageStyle}>{prompt.text}</p>
          {running
            ? <SpeechRecorder transcript={response.transcript || ''} onTranscriptChange={(t) => set({ transcript: t })} />
            : <Hint text="Press “Start question” to begin your prep time, then record your response." />}
        </>
      );
    case 'repeat_sentence':
      return (
        <>
          <AudioPlayer questionId={questionId} fallbackText={prompt.text} />
          {running
            ? <SpeechRecorder transcript={response.transcript || ''} onTranscriptChange={(t) => set({ transcript: t })} />
            : <Hint text="Listen to the sentence, then repeat it exactly." />}
        </>
      );
    case 'retell_lecture':
      return (
        <>
          <h4 style={{ marginBottom: 12 }}>{prompt.title}</h4>
          <AudioPlayer questionId={questionId} fallbackText={prompt.text} />
          {running
            ? <SpeechRecorder transcript={response.transcript || ''} onTranscriptChange={(t) => set({ transcript: t })} />
            : <Hint text="Listen to the lecture, then record your retelling." />}
        </>
      );
    case 'describe_image':
      return (
        <>
          <h4 style={{ marginBottom: 12 }}>{prompt.title}</h4>
          <BarChart categories={prompt.categories} values={prompt.values} />
          {running
            ? <SpeechRecorder transcript={response.transcript || ''} onTranscriptChange={(t) => set({ transcript: t })} />
            : <Hint text="Study the chart, then describe its key trends aloud." />}
        </>
      );
    case 'answer_short_question':
      return (
        <>
          <AudioPlayer questionId={questionId} fallbackText={prompt.question} />
          {running
            ? <SpeechRecorder transcript={response.transcript || ''} onTranscriptChange={(t) => set({ transcript: t })} />
            : <Hint text="Listen to the question, then answer in a single word or short phrase." />}
        </>
      );
    case 'respond_to_situation':
      // Real exam shows the situation text AND plays audio of it — both modalities together.
      return (
        <>
          <p style={{ ...passageStyle, marginBottom: 14 }}>{prompt.situationText}</p>
          <AudioPlayer questionId={questionId} fallbackText={prompt.situationText} />
          {running
            ? <SpeechRecorder transcript={response.transcript || ''} onTranscriptChange={(t) => set({ transcript: t })} />
            : <Hint text="Review the situation, then respond appropriately." />}
        </>
      );
    case 'summarize_group_discussion':
      return (
        <>
          <h4 style={{ marginBottom: 12 }}>{prompt.title}</h4>
          <AudioPlayer questionId={questionId} fallbackText={prompt.discussionText} />
          {running
            ? <SpeechRecorder transcript={response.transcript || ''} onTranscriptChange={(t) => set({ transcript: t })} />
            : <Hint text="Listen to the discussion, then summarize the key points and viewpoints." />}
        </>
      );

    // ---------- WRITING ----------
    case 'summarize_written_text':
    case 'essay': {
      const words = (response.text || '').trim().split(/\s+/).filter(Boolean).length;
      const { minWords, maxWords } = task_type === 'essay'
        ? { minWords: 200, maxWords: 300 } : { minWords: 5, maxWords: 75 };
      return (
        <>
          <p style={{ ...passageStyle, marginBottom: 16 }}>{prompt.passage || prompt.question}</p>
          <p style={{ fontSize: 13, color: 'var(--ink-soft)', marginBottom: 8 }}>{prompt.instructions}</p>
          <textarea
            rows={task_type === 'essay' ? 12 : 5}
            value={response.text || ''}
            onChange={(e) => set({ text: e.target.value })}
            placeholder="Write your response here…"
            style={{ width: '100%', padding: 14, borderRadius: 8, border: '1px solid var(--line)', fontSize: 14, lineHeight: 1.6, resize: 'vertical' }}
          />
          <div className="mono" style={{ fontSize: 12, color: words < minWords || words > maxWords ? 'var(--coral)' : 'var(--teal)', marginTop: 6 }}>
            {words} words (target {minWords}–{maxWords})
          </div>
        </>
      );
    }

    // ---------- READING ----------
    case 'fill_blanks_rw':
      return (
        <p style={{ ...passageStyle }}>
          {renderWithBlanks(prompt.passage, (idx) => (
            <select
              style={selectStyle}
              value={response.answers?.[idx] ?? ''}
              onChange={(e) => set({ answers: { ...response.answers, [idx]: Number(e.target.value) } })}
            >
              <option value="">choose…</option>
              {prompt.options[idx].map((opt, i) => <option key={i} value={i}>{opt}</option>)}
            </select>
          ))}
        </p>
      );
    case 'fill_blanks_ro':
      return (
        <>
          <p style={passageStyle}>
            {renderWithBlanks(prompt.passage, (idx) => (
              <select
                style={selectStyle}
                value={response.answers?.[idx] ?? ''}
                onChange={(e) => set({ answers: { ...response.answers, [idx]: e.target.value } })}
              >
                <option value="">choose…</option>
                {prompt.wordBank.map((w, i) => <option key={i} value={w}>{w}</option>)}
              </select>
            ))}
          </p>
          <p style={{ fontSize: 12, color: 'var(--ink-soft)' }}>Word bank: {prompt.wordBank.join(', ')}</p>
        </>
      );
    case 'mcq_single':
    case 'mcq_single_listening':
      return (
        <>
          {task_type === 'mcq_single_listening'
            ? <AudioPlayer questionId={questionId} fallbackText={prompt.audioText} />
            : <p style={passageStyle}>{prompt.passage}</p>}
          <p style={{ fontWeight: 600, margin: '16px 0 10px' }}>{prompt.question}</p>
          {prompt.options.map((opt, i) => (
            <label key={i} style={optionRowStyle}>
              <input type="radio" name="mcq" checked={response.selectedIndex === i}
                onChange={() => set({ selectedIndex: i })} />
              {opt}
            </label>
          ))}
        </>
      );
    case 'mcq_multiple':
    case 'mcq_multiple_listening': {
      const selected = response.selectedIndices || [];
      const toggle = (i) => set({
        selectedIndices: selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i]
      });
      return (
        <>
          {task_type === 'mcq_multiple_listening'
            ? <AudioPlayer questionId={questionId} fallbackText={prompt.audioText} />
            : <p style={passageStyle}>{prompt.passage}</p>}
          <p style={{ fontWeight: 600, margin: '16px 0 10px' }}>{prompt.question}</p>
          {prompt.options.map((opt, i) => (
            <label key={i} style={optionRowStyle}>
              <input type="checkbox" checked={selected.includes(i)} onChange={() => toggle(i)} />
              {opt}
            </label>
          ))}
        </>
      );
    }
    case 'reorder_paragraphs': {
      const order = response.order || prompt.paragraphs.map((_, i) => i);
      const move = (pos, dir) => {
        const next = [...order];
        const target = pos + dir;
        if (target < 0 || target >= next.length) return;
        [next[pos], next[target]] = [next[target], next[pos]];
        set({ order: next });
      };
      return (
        <div>
          <p style={{ fontSize: 13, color: 'var(--ink-soft)', marginBottom: 12 }}>
            Use the arrows to arrange the paragraphs in the correct logical order.
          </p>
          {order.map((paraIdx, pos) => (
            <div key={paraIdx} style={{
              display: 'flex', gap: 10, alignItems: 'flex-start', padding: 12,
              border: '1px solid var(--line)', borderRadius: 8, marginBottom: 8
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <button onClick={() => move(pos, -1)} style={arrowBtn}>↑</button>
                <button onClick={() => move(pos, 1)} style={arrowBtn}>↓</button>
              </div>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>{prompt.paragraphs[paraIdx]}</p>
            </div>
          ))}
        </div>
      );
    }

    // ---------- LISTENING ----------
    case 'summarize_spoken_text': {
      const words = (response.text || '').trim().split(/\s+/).filter(Boolean).length;
      return (
        <>
          <AudioPlayer questionId={questionId} fallbackText={prompt.audioText} />
          <p style={{ fontSize: 13, color: 'var(--ink-soft)', margin: '14px 0 8px' }}>{prompt.instructions}</p>
          <textarea
            rows={5}
            value={response.text || ''}
            onChange={(e) => set({ text: e.target.value })}
            placeholder="Write your summary here…"
            style={{ width: '100%', padding: 14, borderRadius: 8, border: '1px solid var(--line)', fontSize: 14, resize: 'vertical' }}
          />
          <div className="mono" style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 6 }}>{words} words (target 50–70)</div>
        </>
      );
    }
    case 'fill_blanks_listening':
      return (
        <>
          <AudioPlayer questionId={questionId} fallbackText={prompt.audioText} />
          <p style={{ ...passageStyle, marginTop: 16 }}>
            {(() => {
              const parts = prompt.displayText.split(/(_____\(\d+\)_____)/g);
              return parts.map((part, i) => {
                const m = part.match(/_____\((\d+)\)_____/);
                if (!m) return <span key={i}>{part}</span>;
                const idx = Number(m[1]);
                return (
                  <input
                    key={i}
                    style={textInputStyle}
                    value={response.answers?.[idx] || ''}
                    onChange={(e) => set({ answers: { ...response.answers, [idx]: e.target.value } })}
                  />
                );
              });
            })()}
          </p>
        </>
      );
    case 'highlight_correct_summary':
      return (
        <>
          <AudioPlayer questionId={questionId} fallbackText={prompt.audioText} />
          <p style={{ fontWeight: 600, margin: '16px 0 10px' }}>Which summary best matches the recording?</p>
          {prompt.options.map((opt, i) => (
            <label key={i} style={optionRowStyle}>
              <input type="radio" name="summary" checked={response.selectedIndex === i}
                onChange={() => set({ selectedIndex: i })} />
              {opt}
            </label>
          ))}
        </>
      );
    case 'select_missing_word':
      return (
        <>
          <AudioPlayer questionId={questionId} fallbackText={prompt.fullTextForTTS} />
          <p style={{ ...passageStyle, marginTop: 16, fontStyle: 'italic' }}>{prompt.audioText}</p>
          <p style={{ fontWeight: 600, margin: '16px 0 10px' }}>What word completes the recording?</p>
          {prompt.options.map((opt, i) => (
            <label key={i} style={optionRowStyle}>
              <input type="radio" name="missing" checked={response.selectedIndex === i}
                onChange={() => set({ selectedIndex: i })} />
              {opt}
            </label>
          ))}
        </>
      );
    case 'highlight_incorrect_words': {
      const selected = response.selectedIndices || [];
      const toggle = (i) => set({
        selectedIndices: selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i]
      });
      return (
        <>
          <AudioPlayer questionId={questionId} fallbackText={prompt.audioText} />
          <p style={{ fontSize: 13, color: 'var(--ink-soft)', margin: '14px 0 10px' }}>
            Click every word in the transcript below that does not match what you heard.
          </p>
          <p style={{ ...passageStyle }}>
            {prompt.displayWords.map((w, i) => (
              <span
                key={i}
                onClick={() => toggle(i)}
                style={{
                  cursor: 'pointer', padding: '2px 3px', borderRadius: 4, marginRight: 4,
                  background: selected.includes(i) ? 'var(--coral-soft)' : 'transparent',
                  color: selected.includes(i) ? 'var(--coral)' : 'var(--ink)',
                  fontWeight: selected.includes(i) ? 600 : 400,
                }}
              >
                {w}
              </span>
            ))}
          </p>
        </>
      );
    }
    case 'write_from_dictation':
      return (
        <>
          <AudioPlayer questionId={questionId} fallbackText={prompt.audioText} />
          <input
            style={{ width: '100%', marginTop: 16, padding: 12, borderRadius: 8, border: '1px solid var(--line)', fontSize: 14 }}
            value={response.text || ''}
            onChange={(e) => set({ text: e.target.value })}
            placeholder="Type exactly what you heard…"
          />
        </>
      );

    default:
      return <p>Unsupported task type.</p>;
  }
}

function Hint({ text }) {
  return <p style={{ fontSize: 13, color: 'var(--ink-soft)', fontStyle: 'italic' }}>{text}</p>;
}

const arrowBtn = {
  width: 28, height: 24, border: '1px solid var(--line)', borderRadius: 4,
  background: 'var(--paper)', fontSize: 12, lineHeight: 1
};

function BarChart({ categories, values }) {
  const max = Math.max(...values);
  const w = 480, h = 220, barW = w / categories.length - 20;
  return (
    <svg viewBox={`0 0 ${w} ${h + 30}`} style={{ width: '100%', maxWidth: 480, marginBottom: 16 }}>
      {values.map((v, i) => {
        const barH = (v / max) * h;
        const x = i * (w / categories.length) + 10;
        return (
          <g key={i}>
            <rect x={x} y={h - barH} width={barW} height={barH} fill="var(--teal)" rx="3" />
            <text x={x + barW / 2} y={h + 16} textAnchor="middle" fontSize="11" fill="var(--ink-soft)">
              {categories[i]}
            </text>
            <text x={x + barW / 2} y={h - barH - 6} textAnchor="middle" fontSize="11" fill="var(--ink)">
              {v}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
