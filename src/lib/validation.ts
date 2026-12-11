export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const DONATION_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export function isValidEmail(value: string) {
  return EMAIL_PATTERN.test(value.trim());
}

export function validatePassword(value: string): string | null {
  if (value.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Use at least one letter and one number.';
  return null;
}

export function validateFullName(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < 2) return 'Enter your full name (at least 2 characters).';
  if (trimmed.length > 100) return 'Name must be 100 characters or fewer.';
  return null;
}

export function validateImageFile(file: File, maxBytes = DONATION_IMAGE_MAX_BYTES): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return 'Please choose a JPEG, PNG or WebP image.';
  if (file.size > maxBytes) return `Image must be ${Math.round(maxBytes / 1024 / 1024)} MB or smaller.`;
  return null;
}

const AUTH_MESSAGES: Array<[RegExp, string]> = [
  [/invalid login credentials/i, 'Email or password is incorrect. Please try again.'],
  [/email not confirmed/i, 'Please verify your email address first. Check your inbox for the verification link.'],
  [/already registered|already exists/i, 'An account with this email already exists. Try signing in instead.'],
  [/password should be at least|weak password/i, 'Password is too weak. Use at least 8 characters with a letter and a number.'],
  [/rate limit|too many/i, 'Too many attempts. Please wait a few minutes and try again.'],
  [/failed to fetch|network/i, 'Network error. Check your connection and try again.'],
];

export function authErrorMessage(raw: string) {
  const match = AUTH_MESSAGES.find(([pattern]) => pattern.test(raw));
  return match ? match[1] : 'Something went wrong. Please try again.';
}
