const BLOCKED_TERMS = [
  'fuck',
  'shit',
  'bitch',
  'cunt',
  'asshole',
  'motherfucker',
  'faggot',
  'nigger',
  'slut',
  'whore',
  'kys',
  'kill yourself',
];

const URL_REGEX = /(https?:\/\/|www\.)\S+/gi;
const REPEATED_CHAR_REGEX = /(.)\1{14,}/;

/**
 * Sanitizes comment text to safe plain text (strips HTML tags & control chars)
 * and runs a basic spam/profanity filter.
 */
export function sanitizeAndFilterComment(rawText: string): {
  ok: boolean;
  text: string;
  error?: string;
} {
  // Strip any HTML angle-bracket tags and invisible control characters
  const stripped = rawText
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!stripped) {
    return { ok: false, text: '', error: 'Comment cannot be empty.' };
  }

  if (stripped.length > 500) {
    return {
      ok: false,
      text: stripped,
      error: 'Comment cannot exceed 500 characters.',
    };
  }

  const urls = stripped.match(URL_REGEX);
  if (urls && urls.length >= 2) {
    return {
      ok: false,
      text: stripped,
      error: 'Comments containing multiple links are blocked as spam.',
    };
  }

  if (REPEATED_CHAR_REGEX.test(stripped)) {
    return {
      ok: false,
      text: stripped,
      error: 'Comment flagged as repetitive spam.',
    };
  }

  const lower = stripped.toLowerCase();
  for (const term of BLOCKED_TERMS) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(lower)) {
      return {
        ok: false,
        text: stripped,
        error: 'Please keep reader notes respectful and free of profanity.',
      };
    }
  }

  return { ok: true, text: stripped };
}
