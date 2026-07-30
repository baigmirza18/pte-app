// Generates a short, personalized critique of the student's ACTUAL submitted response —
// distinct from the static per-task-type tips in tips.js, which are generic and don't
// look at what the person actually wrote/said.
//
// Degrades gracefully: if ANTHROPIC_API_KEY isn't set, or the API call fails for any
// reason, this returns null and the app continues working normally with just the
// deterministic score — AI feedback is a bonus layer, never a dependency.

const API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.ANTHROPIC_FEEDBACK_MODEL || 'claude-haiku-4-5-20251001';

// Only task types where there's real free-form content worth commenting on.
// Pure objective types (MCQ, fill-blanks, etc.) already show the correct answer directly —
// AI commentary wouldn't add much there.
export const AI_FEEDBACK_TYPES = new Set([
  'essay', 'summarize_written_text', 'summarize_spoken_text',
  'read_aloud', 'repeat_sentence', 'describe_image', 'retell_lecture', 'answer_short_question',
  'respond_to_situation', 'summarize_group_discussion',
]);

function buildContext(taskType, prompt, response) {
  switch (taskType) {
    case 'essay':
      return { task: 'Essay', questionText: prompt.question, studentResponse: response?.text || '(no response submitted)' };
    case 'summarize_written_text':
      return { task: 'Summarize Written Text', questionText: prompt.passage, studentResponse: response?.text || '(no response submitted)' };
    case 'summarize_spoken_text':
      return { task: 'Summarize Spoken Text', questionText: prompt.audioText, studentResponse: response?.text || '(no response submitted)' };
    case 'read_aloud':
      return { task: 'Read Aloud', questionText: prompt.text, studentResponse: response?.transcript || '(no speech detected)' };
    case 'repeat_sentence':
      return { task: 'Repeat Sentence', questionText: prompt.text, studentResponse: response?.transcript || '(no speech detected)' };
    case 'retell_lecture':
      return { task: 'Retell Lecture', questionText: prompt.text, studentResponse: response?.transcript || '(no speech detected)' };
    case 'describe_image':
      return { task: 'Describe Image', questionText: `Chart titled "${prompt.title}" showing: ${prompt.categories?.map((c, i) => `${c}: ${prompt.values?.[i]}`).join(', ')}`, studentResponse: response?.transcript || '(no speech detected)' };
    case 'answer_short_question':
      return { task: 'Answer Short Question', questionText: prompt.question, studentResponse: response?.transcript || '(no speech detected)' };
    case 'respond_to_situation':
      return { task: 'Respond to a Situation', questionText: prompt.situationText, studentResponse: response?.transcript || '(no speech detected)' };
    case 'summarize_group_discussion':
      return { task: 'Summarize Group Discussion', questionText: prompt.discussionText, studentResponse: response?.transcript || '(no speech detected)' };
    default:
      return null;
  }
}

const SYSTEM_PROMPT = `You are a supportive PTE Academic (Pearson Test of English) coach giving quick feedback after one practice attempt.
Rules:
- Reference the student's ACTUAL response specifically — quote or paraphrase a real phrase they used. Never give feedback so generic it could apply to any answer.
- Give exactly one specific strength and one specific, actionable improvement.
- 2-4 sentences total. Encouraging but honest — don't inflate a weak response.
- If the response is empty, missing, or nonsensical, say so plainly and give one concrete tip for next time instead of inventing praise.
- Output plain text only, no markdown, no preamble like "Here's my feedback:".`;

export async function generateFeedback(taskType, prompt, response, scoreInfo) {
  if (!API_KEY) return null;
  const context = buildContext(taskType, prompt, response);
  if (!context) return null;

  const userPrompt = `Task type: ${context.task}
Question/prompt the student was given: ${context.questionText}
Student's actual response: "${context.studentResponse}"
Automated score: ${Math.round(scoreInfo.score)}/${Math.round(scoreInfo.maxScore)}

Give brief personalized feedback on this specific response.`;

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 250,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });
    if (!res.ok) {
      console.warn(`AI feedback call failed: ${res.status}`);
      return null;
    }
    const data = await res.json();
    const text = data.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
    return text || null;
  } catch (e) {
    console.warn('AI feedback error:', e.message);
    return null;
  }
}
