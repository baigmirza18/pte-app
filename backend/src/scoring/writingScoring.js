// Heuristic writing scorer. This is NOT Pearson's proprietary AI scoring model —
// it approximates content/form/grammar/vocabulary signals well enough for
// practice feedback. Score is scaled to 0-90 to match PTE's reporting scale.

function countWords(text) {
  return (text || '').trim().split(/\s+/).filter(Boolean).length;
}

function sentenceCount(text) {
  return (text || '').split(/[.!?]+/).filter(s => s.trim().length > 0).length;
}

function keywordCoverage(text, keywords = []) {
  const lower = (text || '').toLowerCase();
  const hit = keywords.filter(k => lower.includes(k.toLowerCase()));
  return { hit: hit.length, total: keywords.length, hitList: hit };
}

// Very rough grammar/mechanics heuristic: penalize run-ons, missing capitalization,
// repeated words, and very short/long sentences. Not a real grammar checker.
function mechanicsScore(text) {
  if (!text || !text.trim()) return 0;
  const sentences = text.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
  let issues = 0;
  sentences.forEach(s => {
    const words = s.split(/\s+/).filter(Boolean);
    if (words.length > 0 && !/^[A-Z]/.test(s.trim())) issues++;
    if (words.length > 45) issues++; // likely run-on
    if (words.length < 3) issues++;  // fragment
  });
  const repeatPenalty = /\b(\w+)\b\s+\1\b/i.test(text) ? 1 : 0;
  const issueRate = sentences.length ? issues / sentences.length : 1;
  return Math.max(0, 1 - issueRate * 0.6 - repeatPenalty * 0.15);
}

export function scoreSummarizeWrittenText(responseText, answerKey) {
  const words = countWords(responseText);
  const { minWords, maxWords, keywords } = answerKey;
  const lengthOk = words >= minWords && words <= maxWords;
  const isSingleSentence = sentenceCount(responseText) <= 1;
  const { hit, total } = keywordCoverage(responseText, keywords);
  const contentScore = total ? hit / total : 0.5;
  const mechanics = mechanicsScore(responseText);

  const formScore = (lengthOk ? 1 : 0.3) * (isSingleSentence ? 1 : 0.5);
  const composite = (contentScore * 0.5) + (formScore * 0.25) + (mechanics * 0.25);
  const score = Math.round(composite * 90);

  return {
    score, maxScore: 90,
    breakdown: {
      words, lengthOk, isSingleSentence,
      keywordsMatched: hit, keywordsTotal: total,
      contentScore: Math.round(contentScore * 100) / 100,
      mechanicsScore: Math.round(mechanics * 100) / 100,
      note: 'Heuristic practice score, not an official PTE AI score.'
    }
  };
}

export function scoreEssay(responseText, answerKey) {
  const words = countWords(responseText);
  const { minWords, maxWords, keywords } = answerKey;
  const lengthScore = words < minWords ? words / minWords
    : words > maxWords * 1.3 ? 0.7
    : 1;
  const { hit, total } = keywordCoverage(responseText, keywords);
  const contentScore = total ? hit / total : 0.5;
  const mechanics = mechanicsScore(responseText);
  const paragraphs = (responseText || '').split(/\n+/).filter(p => p.trim().length > 20).length;
  const structureScore = Math.min(1, paragraphs / 3); // reward multi-paragraph structure

  const composite = (contentScore * 0.35) + (mechanics * 0.3) + (structureScore * 0.2) + (Math.min(1, lengthScore) * 0.15);
  const score = Math.round(composite * 90);

  return {
    score, maxScore: 90,
    breakdown: {
      words, lengthScore: Math.round(lengthScore * 100) / 100,
      keywordsMatched: hit, keywordsTotal: total,
      paragraphs, structureScore: Math.round(structureScore * 100) / 100,
      mechanicsScore: Math.round(mechanics * 100) / 100,
      note: 'Heuristic practice score, not an official PTE AI score.'
    }
  };
}
