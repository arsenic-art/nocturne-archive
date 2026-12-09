export const RESERVED_USERNAME_ROOTS = [
  'piyush',
  'admin',
  'moderator',
  'owner',
  'mod',
  'staff',
  'support',
  'system',
  'anonymous',
] as const;

export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;

const LOOKALIKE_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  l: 'i',
  '3': 'e',
  '5': 's',
};

/**
 * Normalizes a username for reserved-name and case-insensitive uniqueness checks:
 * - lowercases
 * - removes underscores
 * - maps common lookalikes (0->o, 1/l->i, 3->e, 5->s)
 */
export function normalizeUsername(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/_/g, '')
    .split('')
    .map((ch) => LOOKALIKE_MAP[ch] ?? ch)
    .join('');
}

const NORMALIZED_RESERVED_SET = new Set(
  RESERVED_USERNAME_ROOTS.map((name) => normalizeUsername(name)),
);

export function isReservedUsername(username: string): boolean {
  const normalized = normalizeUsername(username);
  if (!normalized) return false;

  // Strip trailing digits (e.g. "admin99" -> "admin") for root match
  const withoutTrailingDigits = normalized.replace(/\d+$/, '');
  if (
    NORMALIZED_RESERVED_SET.has(normalized) ||
    NORMALIZED_RESERVED_SET.has(withoutTrailingDigits)
  ) {
    return true;
  }

  // Block any impersonation containing the author's name or "admin"
  if (normalized.includes('piyush') || normalized.includes('admin')) {
    return true;
  }

  return false;
}

export function validateUsernameFormat(username: string): {
  valid: boolean;
  error?: string;
} {
  const trimmed = username.trim();
  if (!USERNAME_REGEX.test(trimmed)) {
    return {
      valid: false,
      error: 'Use 3 to 20 characters: letters, numbers, and underscores only.',
    };
  }
  if (isReservedUsername(trimmed)) {
    return {
      valid: false,
      error: 'This name is reserved and cannot be claimed.',
    };
  }
  return { valid: true };
}
