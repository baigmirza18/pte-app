// Deterministic scoring for task types with a single correct answer.
// Returns { score, maxScore, breakdown } where score/maxScore are on a 0-90-ish
// scale to stay consistent with attempts.score across the app.

function normalizeWord(w) {
  return (w || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function wordOverlapScore(userText, targetText) {
  const userWords = (userText || '').toLowerCase().split(/\s+/).map(normalizeWord).filter(Boolean);
  const targetWords = (targetText || '').toLowerCase().split(/\s+/).map(normalizeWord).filter(Boolean);
  if (targetWords.length === 0) return { score: 0, maxScore: 1, matched: 0, total: 0 };
  const targetSet = [...targetWords];
  let matched = 0;
  const userCopy = [...userWords];
  for (const t of targetSet) {
    const idx = userCopy.indexOf(t);
    if (idx !== -1) { matched++; userCopy.splice(idx, 1); }
  }
  return { score: matched, maxScore: targetSet.length, matched, total: targetSet.length };
}

export function scoreObjective(taskType, response, answerKey) {
  switch (taskType) {
    case 'mcq_single':
    case 'mcq_single_listening': {
      const correct = response?.selectedIndex === answerKey.correctIndex;
      return { score: correct ? 1 : 0, maxScore: 1, breakdown: { correct } };
    }
    case 'mcq_multiple':
    case 'mcq_multiple_listening': {
      const selected = new Set(response?.selectedIndices || []);
      const correctSet = new Set(answerKey.correctIndices || []);
      let right = 0, wrong = 0;
      selected.forEach(i => correctSet.has(i) ? right++ : wrong++);
      const score = Math.max(0, right - wrong);
      return { score, maxScore: correctSet.size, breakdown: { right, wrong, correctSet: [...correctSet] } };
    }
    case 'fill_blanks_rw': {
      const resp = response?.answers || {};
      let correct = 0;
      const total = Object.keys(answerKey).length;
      for (const k of Object.keys(answerKey)) {
        if (resp[k] === answerKey[k]) correct++;
      }
      return { score: correct, maxScore: total, breakdown: { correct, total } };
    }
    case 'fill_blanks_ro':
    case 'fill_blanks_listening': {
      const resp = response?.answers || {};
      const key = taskType === 'fill_blanks_listening' ? { ...answerKey.blanks?.reduce((acc, w, i) => ({ ...acc, [i + 1]: w }), {}) } : answerKey;
      const total = Object.keys(key).length;
      let correct = 0;
      for (const k of Object.keys(key)) {
        if (normalizeWord(resp[k]) === normalizeWord(key[k])) correct++;
      }
      return { score: correct, maxScore: total, breakdown: { correct, total } };
    }
    case 'reorder_paragraphs': {
      const userOrder = response?.order || []; // array of display-indices in user's chosen sequence
      const correctOrder = answerKey.correctOrder || [];
      const correctSequence = correctOrder.map((_, k) => k)
        .sort((a, b) => correctOrder[a] - correctOrder[b]);
      let adjacentCorrect = 0;
      for (let i = 0; i < correctSequence.length - 1; i++) {
        const uIdx = userOrder.indexOf(correctSequence[i]);
        if (userOrder[uIdx + 1] === correctSequence[i + 1]) adjacentCorrect++;
      }
      return {
        score: adjacentCorrect, maxScore: Math.max(1, correctSequence.length - 1),
        breakdown: { adjacentCorrect, correctSequence }
      };
    }
    case 'select_missing_word': {
      const correct = response?.selectedIndex === answerKey.correctIndex;
      return { score: correct ? 1 : 0, maxScore: 1, breakdown: { correct } };
    }
    case 'highlight_correct_summary': {
      const correct = response?.selectedIndex === answerKey.correctIndex;
      return { score: correct ? 1 : 0, maxScore: 1, breakdown: { correct } };
    }
    case 'highlight_incorrect_words': {
      const selected = new Set(response?.selectedIndices || []);
      const correctSet = new Set(answerKey.incorrectIndices || []);
      let right = 0, wrong = 0;
      selected.forEach(i => correctSet.has(i) ? right++ : wrong++);
      const score = Math.max(0, right - wrong);
      return { score, maxScore: correctSet.size, breakdown: { right, wrong } };
    }
    case 'write_from_dictation': {
      const result = wordOverlapScore(response?.text, answerKey.text);
      return { score: result.matched, maxScore: result.total, breakdown: result };
    }
    case 'answer_short_question': {
      const userText = normalizeWord((response?.transcript || '').split(/\s+/).join(''));
      const targetWords = (answerKey.answer || '').toLowerCase().split(/\s+/).map(normalizeWord);
      const correct = targetWords.some(t => t && userText.includes(t));
      return { score: correct ? 1 : 0, maxScore: 1, breakdown: { correct } };
    }
    default:
      return { score: 0, maxScore: 1, breakdown: {} };
  }
}

export { wordOverlapScore, normalizeWord };
