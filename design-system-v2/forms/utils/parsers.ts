import { parseDateInput } from '../../../localization';
/**
 * Parsers - Input parsing utilities
 *
 * Provides parsing functions to convert formatted values back to raw data,
 * handle type coercion, and sanitization.
 */

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

function createValidatedDate(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month - 1, day);

  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function getRegexGroup(match: RegExpMatchArray, index: number): string | null {
  return match[index] ?? null;
}

function normalizeSignedNumericString(value: string, allowDecimal: boolean): string {
  const trimmed = value.trim();
  const isNegative = trimmed.startsWith('-');
  const unsigned = trimmed.replace(/-/g, '');
  const cleaned = unsigned.replace(allowDecimal ? /[^0-9.]/g : /[^0-9]/g, '');

  if (!allowDecimal) {
    return `${isNegative ? '-' : ''}${cleaned}`;
  }

  const [integer = '', ...fractionParts] = cleaned.split('.');
  const fraction = fractionParts.join('');
  const decimalPart = cleaned.includes('.') ? `.${fraction}` : '';
  return `${isNegative ? '-' : ''}${integer}${decimalPart}`;
}

function parseCsvLine(value: string, delimiter: string = ','): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    const nextCharacter = value[index + 1];

    if (character === '"') {
      if (inQuotes && nextCharacter === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (character === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
      continue;
    }

    current += character;
  }

  result.push(current.trim());
  return result;
}

// Phone number parsers
export const phoneParsers = {
  /**
   * Parse phone number to digits only
   */
  standard: (value: string): string => digitsOnly(value),

  /**
   * Parse phone number with country code
   */
  withCountryCode: (value: string): string => {
    const cleaned = digitsOnly(value);
    if (cleaned.startsWith('1') && cleaned.length === 11) {
      return `+${cleaned}`;
    }
    if (cleaned.startsWith('44') && cleaned.length >= 12) {
      return `+${cleaned}`;
    }
    return cleaned;
  },

  /**
   * Parse to E.164 format
   */
  e164: (value: string, defaultCountryCode: string = '1'): string => {
    const hasExplicitPlus = value.trim().startsWith('+');
    let cleaned = digitsOnly(value);

    if (hasExplicitPlus) {
      return cleaned ? `+${cleaned}` : '';
    }

    if (!cleaned.startsWith(defaultCountryCode)) {
      cleaned = `${defaultCountryCode}${cleaned}`;
    }

    return cleaned ? `+${cleaned}` : '';
  },
};

// Credit card parsers
export const creditCardParsers = {
  /**
   * Parse credit card number (digits only)
   */
  standard: (value: string): string => digitsOnly(value),

  /**
   * Parse and validate credit card number
   */
  withValidation: (value: string): string | null => {
    const cleaned = digitsOnly(value);

    if (cleaned.length < 13 || cleaned.length > 19) {
      return null;
    }

    let sum = 0;
    let isEven = false;

    for (let index = cleaned.length - 1; index >= 0; index -= 1) {
      let digit = Number.parseInt(cleaned.charAt(index), 10);

      if (isEven) {
        digit *= 2;
        if (digit > 9) {
          digit -= 9;
        }
      }

      sum += digit;
      isEven = !isEven;
    }

    return sum % 10 === 0 ? cleaned : null;
  },

  /**
   * Parse expiry date
   */
  expiry: (value: string): { month: number; year: number } | null => {
    const cleaned = digitsOnly(value);

    if (cleaned.length !== 4) {
      return null;
    }

    const month = Number.parseInt(cleaned.substring(0, 2), 10);
    const year = Number.parseInt(cleaned.substring(2, 4), 10) + 2000;

    if (month >= 1 && month <= 12) {
      return { month, year };
    }

    return null;
  },

  /**
   * Parse CVV
   */
  cvv: (value: string): string => digitsOnly(value).slice(0, 4),
};

// Currency parsers
export const currencyParsers = {
  /**
   * Parse currency to number
   */
  toNumber: (value: string): number => {
    const cleaned = value.replace(/[^0-9.-]/g, '');
    const parsed = Number.parseFloat(cleaned);
    return Number.isNaN(parsed) ? 0 : parsed;
  },

  /**
   * Parse currency to cents (integer)
   */
  toCents: (value: string): number => {
    const number = currencyParsers.toNumber(value);
    return Math.round(number * 100);
  },

  /**
   * Parse currency with specific decimal places
   */
  withPrecision:
    (precision: number = 2) =>
    (value: string): number => {
      const number = currencyParsers.toNumber(value);
      return Number.parseFloat(number.toFixed(precision));
    },

  /**
   * Parse accounting format (negatives in parentheses)
   */
  accounting: (value: string): number => {
    const isNegative = (value.includes('(') && value.includes(')')) || value.trim().startsWith('-');
    const cleaned = normalizeSignedNumericString(value, true).replace(/^-/, '');
    const parsed = Number.parseFloat(cleaned);

    if (Number.isNaN(parsed)) {
      return 0;
    }

    return isNegative ? -parsed : parsed;
  },
};

// Date parsers
export const dateParsers = {
  /**
   * Parse MM/DD/YYYY to Date object
   */
  fromMMDDYYYY: (value: string): Date | null => {
    const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) return null;

    const month = getRegexGroup(match, 1);
    const day = getRegexGroup(match, 2);
    const year = getRegexGroup(match, 3);
    if (!month || !day || !year) return null;

    return createValidatedDate(
      Number.parseInt(year, 10),
      Number.parseInt(month, 10),
      Number.parseInt(day, 10)
    );
  },

  /**
   * Parse DD/MM/YYYY to Date object
   */
  fromDDMMYYYY: (value: string): Date | null => {
    const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) return null;

    const day = getRegexGroup(match, 1);
    const month = getRegexGroup(match, 2);
    const year = getRegexGroup(match, 3);
    if (!day || !month || !year) return null;

    return createValidatedDate(
      Number.parseInt(year, 10),
      Number.parseInt(month, 10),
      Number.parseInt(day, 10)
    );
  },

  /**
   * Parse YYYY-MM-DD to Date object
   */
  fromYYYYMMDD: (value: string): Date | null => {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;

    const year = getRegexGroup(match, 1);
    const month = getRegexGroup(match, 2);
    const day = getRegexGroup(match, 3);
    if (!year || !month || !day) return null;

    return createValidatedDate(
      Number.parseInt(year, 10),
      Number.parseInt(month, 10),
      Number.parseInt(day, 10)
    );
  },

  /**
   * Parse ISO string to Date object
   */
  fromISO: (value: string): Date | null => {
    const date = parseDateInput(value);
    return Number.isNaN(date.getTime()) ? null : date;
  },

  /**
   * Parse to ISO string
   */
  toISO: (value: string | Date): string | null => {
    const date = typeof value === 'string' ? parseDateInput(value) : value;
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  },

  /**
   * Parse time string to minutes
   */
  timeToMinutes: (value: string): number | null => {
    const match = value.match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return null;

    const hours = getRegexGroup(match, 1);
    const minutes = getRegexGroup(match, 2);
    if (!hours || !minutes) return null;

    const hourNumber = Number.parseInt(hours, 10);
    const minuteNumber = Number.parseInt(minutes, 10);

    if (hourNumber < 0 || hourNumber > 23 || minuteNumber < 0 || minuteNumber > 59) {
      return null;
    }

    return hourNumber * 60 + minuteNumber;
  },
};

// Number parsers
export const numberParsers = {
  /**
   * Parse to integer
   */
  toInt: (value: string): number => {
    const cleaned = normalizeSignedNumericString(value, false);
    const parsed = Number.parseInt(cleaned, 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  },

  /**
   * Parse to float
   */
  toFloat: (value: string): number => {
    const cleaned = normalizeSignedNumericString(value, true);
    const parsed = Number.parseFloat(cleaned);
    return Number.isNaN(parsed) ? 0 : parsed;
  },

  /**
   * Parse percentage to decimal
   */
  percentageToDecimal: (value: string): number => {
    const cleaned = normalizeSignedNumericString(value, true);
    const parsed = Number.parseFloat(cleaned);
    return Number.isNaN(parsed) ? 0 : parsed / 100;
  },

  /**
   * Parse with thousand separators
   */
  withThousands: (value: string): number => {
    const cleaned = value.replace(/,/g, '');
    const parsed = Number.parseFloat(cleaned);
    return Number.isNaN(parsed) ? 0 : parsed;
  },

  /**
   * Parse hex to decimal
   */
  hexToDecimal: (value: string): number => {
    const cleaned = value.replace(/^#/, '');
    const parsed = Number.parseInt(cleaned, 16);
    return Number.isNaN(parsed) ? 0 : parsed;
  },

  /**
   * Parse binary to decimal
   */
  binaryToDecimal: (value: string): number => {
    const cleaned = value.replace(/[^01]/g, '');
    const parsed = Number.parseInt(cleaned, 2);
    return Number.isNaN(parsed) ? 0 : parsed;
  },
};

// Boolean parsers
export const booleanParsers = {
  /**
   * Parse string to boolean
   */
  standard: (value: string): boolean => {
    const lower = value.toLowerCase().trim();
    return ['true', 'yes', '1', 'on'].includes(lower);
  },

  /**
   * Parse checkbox value
   */
  checkbox: (value: any): boolean => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') return booleanParsers.standard(value);
    if (typeof value === 'number') return value !== 0;
    return Boolean(value);
  },

  /**
   * Parse to numeric boolean (0 or 1)
   */
  toNumeric: (value: any): number => (booleanParsers.checkbox(value) ? 1 : 0),
};

// Text parsers
export const textParsers = {
  /**
   * Trim whitespace
   */
  trim: (value: string): string => value.trim(),

  /**
   * Remove extra spaces
   */
  normalizeSpaces: (value: string): string => value.replace(/\s+/g, ' ').trim(),

  /**
   * Remove non-alphanumeric characters
   */
  alphanumeric: (value: string): string => value.replace(/[^a-zA-Z0-9]/g, ''),

  /**
   * Remove HTML tags
   */
  stripHtml: (value: string): string => value.replace(/<[^>]*>/g, ''),

  /**
   * Escape HTML entities
   */
  escapeHtml: (value: string): string => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return value.replace(/[&<>"']/g, (match) => map[match] ?? match);
  },

  /**
   * Parse JSON string
   */
  json: <T = any>(value: string): T | null => {
    try {
      return JSON.parse(value) as T;
    } catch {
      return null;
    }
  },

  /**
   * Parse CSV line
   */
  csv: (value: string, delimiter: string = ','): string[] => parseCsvLine(value, delimiter),
};

// Array parsers
export const arrayParsers = {
  /**
   * Parse comma-separated values
   */
  fromCSV: (value: string): string[] => parseCsvLine(value).filter(Boolean),

  /**
   * Parse space-separated values
   */
  fromSpace: (value: string): string[] => value.split(/\s+/).filter(Boolean),

  /**
   * Parse tags (hashtags, mentions)
   */
  tags: (value: string, prefix: string = '#'): string[] => {
    const regex = new RegExp(`\\${prefix}[\\w-]+`, 'g');
    return (value.match(regex) || []).map((tag) => tag.slice(1));
  },

  /**
   * Parse to unique values
   */
  unique: (value: string[]): string[] => Array.from(new Set(value)),
};

// Type coercion helper
export function coerce(
  value: any,
  type: 'string' | 'number' | 'boolean' | 'date' | 'array' | 'object'
): any {
  switch (type) {
    case 'string':
      return String(value ?? '');

    case 'number':
      return numberParsers.toFloat(String(value ?? ''));

    case 'boolean':
      return booleanParsers.checkbox(value);

    case 'date':
      return dateParsers.fromISO(String(value ?? ''));

    case 'array':
      if (Array.isArray(value)) return value;
      if (typeof value === 'string') return arrayParsers.fromCSV(value);
      return value === undefined || value === null ? [] : [value];

    case 'object':
      if (typeof value === 'object' && value !== null) return value;
      if (typeof value === 'string') return textParsers.json(value) ?? {};
      return {};

    default:
      return value;
  }
}

// Sanitization helper
export function sanitize(
  value: string,
  options: {
    trim?: boolean;
    lowercase?: boolean;
    uppercase?: boolean;
    alphanumeric?: boolean;
    maxLength?: number;
  } = {}
): string {
  let result = value;

  if (options.trim) {
    result = result.trim();
  }

  if (options.lowercase) {
    result = result.toLowerCase();
  }

  if (options.uppercase) {
    result = result.toUpperCase();
  }

  if (options.alphanumeric) {
    result = result.replace(/[^a-zA-Z0-9]/g, '');
  }

  if (typeof options.maxLength === 'number') {
    result = result.slice(0, options.maxLength);
  }

  return result;
}

// Create custom parser
export function createParser<T>(parser: (value: string) => T, fallback?: T): (value: string) => T {
  return (value: string) => {
    try {
      return parser(value);
    } catch {
      return fallback as T;
    }
  };
}
