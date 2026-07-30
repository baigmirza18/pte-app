// Heuristic speaking scorer. Real PTE speaking scoring uses proprietary audio
// models (pronunciation, fluency, oral-fluency timing). We approximate using
// the browser's Web Speech transcript (sent from the frontend) compared
// against the target text/keypoints, plus timing as a fluency proxy.

import { wordOverlapScore, normalizeWord } from './objectiveScoring.js';

function fluencyFromTiming(timeTakenSeconds, expectedSeconds) {
  if (!timeTakenSeconds || !expectedSeconds) return 0.6;
  const ratio = timeTakenSeconds / expectedSeconds;
  // Reward using a reasonable portion of the time window (not near-zero, not cut off)
  if (ratio < 0.15) return 0.3; // suspiciously short — likely didn't really attempt it
  if (ratio > 1.05) return 0.5; // ran over time
  return 1 - Math.abs(ratio - 0.7) * 0.5;
}

export function scoreSpeaking(taskType, response, answerKey, timeTakenSeconds, timeLimitSeconds) {
  const transcript = response?.transcript || '';
  const fluency = fluencyFromTiming(timeTakenSeconds, timeLimitSeconds);

  switch (taskType) {
    case 'read_aloud':
    case 'repeat_sentence':
    case 'write_from_dictation': {
      const overlap = wordOverlapScore(transcript, answerKey.text);
      const contentScore = overlap.total ? overlap.matched / overlap.total : 0;
      // If nothing was recognized at all, the score must be 0 — fluency (which is purely
      // timing-based) should never be able to produce points on its own for a silent or
      // empty submission. Fluency only matters as a modifier ON TOP OF actual content.
      const composite = contentScore > 0 ? contentScore * 0.65 + fluency * 0.35 : 0;
      return {
        score: Math.round(composite * 90), maxScore: 90,
        breakdown: {
          wordsMatched: overlap.matched, wordsTotal: overlap.total,
          fluencyEstimate: Math.round(fluency * 100) / 100,
          note: transcript.trim()
            ? 'Heuristic score from browser speech-to-text transcript, not official PTE audio scoring.'
            : 'No speech was detected in your recording, so this scored 0.'
        }
      };
    }
    case 'describe_image':
    case 'retell_lecture':
    case 'respond_to_situation':
    case 'summarize_group_discussion': {
      const keyPoints = answerKey.keyPoints || [];
      const lower = transcript.toLowerCase();
      const hit = keyPoints.filter(kp => kp.split(' ').some(w => normalizeWord(w) && lower.includes(normalizeWord(w))));
      const contentScore = keyPoints.length ? hit.length / keyPoints.length : 0.4;
      // Same fix as above: zero key points hit (typically an empty/silent transcript)
      // must force a 0 score rather than letting fluency alone produce points.
      const composite = (hit.length > 0 || !keyPoints.length) ? contentScore * 0.6 + fluency * 0.4 : 0;
      return {
        score: Math.round(composite * 90), maxScore: 90,
        breakdown: {
          keyPointsHit: hit.length, keyPointsTotal: keyPoints.length,
          fluencyEstimate: Math.round(fluency * 100) / 100,
          note: transcript.trim()
            ? 'Heuristic score from browser speech-to-text transcript, not official PTE audio scoring.'
            : 'No speech was detected in your recording, so this scored 0.'
        }
      };
    }
    case 'answer_short_question': {
      const targetWords = (answerKey.answer || '').toLowerCase().split(/\s+/).map(normalizeWord);
      const userNorm = normalizeWord(transcript.split(/\s+/).join(''));
      const correct = targetWords.some(t => t && userNorm.includes(t));
      return {
        score: correct ? 90 : 0, maxScore: 90,
        breakdown: { correct, note: 'Matched against expected short answer.' }
      };
    }
    default:
      return { score: 0, maxScore: 90, breakdown: {} };
  }
}
