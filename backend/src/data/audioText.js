// Every task type that plays audio needs to know which prompt field is the
// actual spoken content. Centralized here so the backend (real TTS generation)
// and frontend (browser-fallback TTS) never drift out of sync on this mapping.

export function extractAudioText(taskType, prompt) {
  switch (taskType) {
    case 'repeat_sentence':
    case 'retell_lecture':
      return prompt.text;
    case 'answer_short_question':
      return prompt.question;
    case 'respond_to_situation':
      return prompt.situationText;
    case 'summarize_group_discussion':
      return prompt.discussionText;
    case 'summarize_spoken_text':
    case 'mcq_single_listening':
    case 'mcq_multiple_listening':
    case 'highlight_correct_summary':
    case 'highlight_incorrect_words':
    case 'write_from_dictation':
      return prompt.audioText;
    case 'fill_blanks_listening':
      return prompt.audioText; // full text with blanks filled in, not the display version
    case 'select_missing_word':
      return prompt.fullTextForTTS; // the complete sentence, before the [BEEP] masking
    default:
      return null;
  }
}