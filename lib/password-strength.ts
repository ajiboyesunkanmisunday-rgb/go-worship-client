/** A guide to how hard a new password is to guess. The API sets the real rules. */

export type PasswordStrength = {
  /** 0 when empty, 1 (too short or weak) to 4 (strong). */
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  tips: string[];
};

const LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'] as const;

export function passwordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: '', tips: [] };

  const tips: string[] = [];
  if (password.length < 8) tips.push('Use at least 8 characters');
  if (password.length < 12) tips.push('Use 12 or more characters');
  const mixedCase = /[a-z]/.test(password) && /[A-Z]/.test(password);
  if (!mixedCase) tips.push('Mix upper and lower case letters');
  const hasNumber = /\d/.test(password);
  if (!hasNumber) tips.push('Add a number');
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  if (!hasSymbol) tips.push('Add a symbol');

  if (password.length < 8) return { score: 1, label: 'Too short', tips };
  if (new Set(password).size < 4) return { score: 1, label: 'Weak', tips: ['Avoid repeating the same characters', ...tips] };

  const points = [password.length >= 12, mixedCase, hasNumber, hasSymbol].filter(Boolean).length;
  const score = Math.min(4, Math.max(1, points)) as 1 | 2 | 3 | 4;
  return { score, label: LABELS[score], tips };
}
