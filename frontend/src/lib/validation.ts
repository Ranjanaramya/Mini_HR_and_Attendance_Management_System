const ALLOWED_PHONE_CHARS = /^\+?[\d\s\-()]+$/;

export function validatePhoneNumber(rawValue: string): string | null {
  const value = rawValue.trim();
  if (!value) {
    return 'Phone number is required.';
  }

  if (!ALLOWED_PHONE_CHARS.test(value)) {
    return 'Phone number may only contain digits, spaces, hyphens, parentheses, and an optional leading +.';
  }

  let openParens = 0;
  for (const ch of value) {
    if (ch === '(') openParens += 1;
    if (ch === ')') openParens -= 1;
    if (openParens < 0 || openParens > 1) {
      return 'Phone number contains invalid parentheses.';
    }
  }
  if (openParens !== 0) {
    return 'Phone number contains unbalanced parentheses.';
  }

  const digits = value.replace(/\D/g, '');

  if (/^(\d)\1+$/.test(digits)) {
    return 'Please enter a real phone number.';
  }

  if (value.startsWith('+')) {
    if (!/^[1-9]\d{7,14}$/.test(digits)) {
      return 'International numbers must use E.164 format (8–15 digits, e.g. +94 77 123 4567).';
    }
    if (digits.startsWith('94') && digits.length !== 11) {
      return 'Sri Lanka (+94) numbers must have 9 digits after +94 (e.g. +94 77 123 4567).';
    }
    return null;
  }

  if (digits.length < 9 || digits.length > 15) {
    return 'Phone number must contain between 9 and 15 digits (e.g. 0771234567 or +94 77 123 4567).';
  }

  return null;
}
