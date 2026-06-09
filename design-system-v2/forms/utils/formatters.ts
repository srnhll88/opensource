/**
 * Formatters - Input formatting utilities
 *
 * Provides formatting functions for various input types including
 * phone numbers, credit cards, currency, and custom formats.
 */

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

function groupInto(value: string, groupSize: number): string {
  return value.match(new RegExp(`.{1,${groupSize}}`, 'g'))?.join(' ') || value;
}

function parseNumberish(value: string | number): number | null {
  const normalized =
    typeof value === 'string' ? Number.parseFloat(value.replace(/[^0-9.-]/g, '')) : value;

  return Number.isNaN(normalized) ? null : normalized;
}

function normalizeSignedDecimalInput(value: string): {
  isNegative: boolean;
  integer: string;
  fraction: string;
  hasDecimal: boolean;
} {
  const trimmed = value.trim();
  const isNegative = trimmed.startsWith('-');
  const unsigned = trimmed.replace(/-/g, '').replace(/[^0-9.]/g, '');
  const [integer = '', ...fractionParts] = unsigned.split('.');
  const fraction = fractionParts.join('');

  return {
    isNegative,
    integer,
    fraction,
    hasDecimal: unsigned.includes('.'),
  };
}

// Phone number formatting
export const phoneFormatters = {
  /**
   * Format US phone number (xxx) xxx-xxxx
   */
  US: (value: string): string => {
    const cleaned = digitsOnly(value).slice(0, 11);
    const normalized =
      cleaned.length === 11 && cleaned.startsWith('1') ? cleaned.slice(1) : cleaned.slice(0, 10);

    const area = normalized.slice(0, 3);
    const prefix = normalized.slice(3, 6);
    const line = normalized.slice(6, 10);

    if (line) {
      return `(${area}) ${prefix}-${line}`;
    }
    if (prefix) {
      return `(${area}) ${prefix}`;
    }
    if (area) {
      return `(${area}`;
    }

    return '';
  },

  /**
   * Format UK phone number +44 xxxx xxxxxx
   */
  UK: (value: string): string => {
    const cleaned = digitsOnly(value).slice(0, 13);
    const normalized = cleaned.startsWith('44')
      ? cleaned
      : cleaned.startsWith('0')
        ? `44${cleaned.slice(1)}`
        : cleaned;

    const country = normalized.slice(0, 2);
    const area = normalized.slice(2, 6);
    const number = normalized.slice(6, 12);

    if (number) {
      return `+${country} ${area} ${number}`.trim();
    }
    if (area) {
      return `+${country} ${area}`.trim();
    }
    if (country) {
      return `+${country}`;
    }

    return '';
  },

  /**
   * Format international phone number
   */
  international: (value: string): string => {
    const cleaned = digitsOnly(value).slice(0, 15);

    if (cleaned.length <= 3) {
      return cleaned ? `+${cleaned}` : '';
    }

    const country = cleaned.slice(0, Math.min(3, cleaned.length - 4));
    const rest = cleaned.slice(country.length);
    const formatted = groupInto(rest, 3);

    return `+${country} ${formatted}`.trim();
  },
};

// Credit card formatting
export const creditCardFormatters = {
  /**
   * Format credit card number with spaces every 4 digits
   */
  standard: (value: string): string => {
    const cleaned = digitsOnly(value).slice(0, 19);
    return groupInto(cleaned, 4);
  },

  /**
   * Format American Express card (4-6-5 pattern)
   */
  amex: (value: string): string => {
    const cleaned = digitsOnly(value).slice(0, 15);

    const first = cleaned.slice(0, 4);
    const second = cleaned.slice(4, 10);
    const third = cleaned.slice(10, 15);

    return [first, second, third].filter(Boolean).join(' ');
  },

  /**
   * Auto-detect card type and format accordingly
   */
  auto: (value: string): string => {
    const cleaned = digitsOnly(value);

    if (/^3[47]/.test(cleaned)) {
      return creditCardFormatters.amex(value);
    }

    return creditCardFormatters.standard(value);
  },
};

// Currency formatting
export const currencyFormatters = {
  /**
   * Format as USD currency
   */
  USD: (value: string | number): string => {
    const numValue = parseNumberish(value);
    if (numValue === null) return '$0.00';

    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(numValue);
  },

  /**
   * Format as EUR currency
   */
  EUR: (value: string | number): string => {
    const numValue = parseNumberish(value);
    if (numValue === null) return '€0.00';

    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR',
    }).format(numValue);
  },

  /**
   * Format as GBP currency
   */
  GBP: (value: string | number): string => {
    const numValue = parseNumberish(value);
    if (numValue === null) return '£0.00';

    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
    }).format(numValue);
  },

  /**
   * Generic currency formatter
   */
  format: (value: string | number, currency: string = 'USD', locale: string = 'en-US'): string => {
    const numValue = parseNumberish(value);
    if (numValue === null) return '0.00';

    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
    }).format(numValue);
  },

  /**
   * Simple currency input formatter (preserves decimals while typing)
   */
  input: (value: string): string => {
    const { isNegative, integer, fraction, hasDecimal } = normalizeSignedDecimalInput(value);
    const normalizedInteger = integer.replace(/^0+(?=\d)/, '') || (hasDecimal ? '0' : integer);
    const prefix = isNegative ? '-' : '';

    if (hasDecimal) {
      return `${prefix}${normalizedInteger}.${fraction.slice(0, 2)}`;
    }

    return `${prefix}${normalizedInteger}`;
  },
};

// Date formatting
export const dateFormatters = {
  /**
   * Format as MM/DD/YYYY
   */
  'MM/DD/YYYY': (value: string): string => {
    const cleaned = digitsOnly(value).slice(0, 8);
    const month = cleaned.slice(0, 2);
    const day = cleaned.slice(2, 4);
    const year = cleaned.slice(4, 8);

    return [month, day, year].filter(Boolean).join('/').replace(/\/$/, '');
  },

  /**
   * Format as DD/MM/YYYY
   */
  'DD/MM/YYYY': (value: string): string => {
    const cleaned = digitsOnly(value).slice(0, 8);
    const day = cleaned.slice(0, 2);
    const month = cleaned.slice(2, 4);
    const year = cleaned.slice(4, 8);

    return [day, month, year].filter(Boolean).join('/').replace(/\/$/, '');
  },

  /**
   * Format as YYYY-MM-DD
   */
  'YYYY-MM-DD': (value: string): string => {
    const cleaned = digitsOnly(value).slice(0, 8);
    const year = cleaned.slice(0, 4);
    const month = cleaned.slice(4, 6);
    const day = cleaned.slice(6, 8);

    return [year, month, day].filter(Boolean).join('-').replace(/-$/, '');
  },
};

// Number formatting
export const numberFormatters = {
  /**
   * Format with thousand separators
   */
  thousands: (value: string | number): string => {
    const raw = typeof value === 'string' ? value.replace(/,/g, '') : value.toString();
    if (!raw) return '';

    const sign = raw.startsWith('-') ? '-' : '';
    const normalized = sign ? raw.slice(1) : raw;
    const [integerPart = '', fractionPart] = normalized.split('.');
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

    return `${sign}${formattedInteger}${fractionPart !== undefined ? `.${fractionPart}` : ''}`;
  },

  /**
   * Format as percentage
   */
  percentage: (value: string | number): string => {
    const numValue = parseNumberish(value);
    if (numValue === null) return '0%';

    return `${numValue}%`;
  },

  /**
   * Format with fixed decimal places
   */
  decimal:
    (places: number = 2) =>
    (value: string | number): string => {
      const numValue = parseNumberish(value);
      if (numValue === null) return '0';

      return numValue.toFixed(places);
    },

  /**
   * Format as ordinal (1st, 2nd, 3rd, etc.)
   */
  ordinal: (value: string | number): string => {
    const num = typeof value === 'string' ? Number.parseInt(value, 10) : value;

    if (Number.isNaN(num)) return '';

    const suffixes = ['th', 'st', 'nd', 'rd'];
    const remainder = num % 100;

    return `${num}${suffixes[(remainder - 20) % 10] || suffixes[remainder] || suffixes[0]}`;
  },
};

function tokenizeWords(value: string): string[] {
  return value
    .trim()
    .replace(/[_-]+/g, ' ')
    .split(/\s+|\B(?=[A-Z])/)
    .filter(Boolean);
}

// Text formatting
export const textFormatters = {
  /**
   * Format as uppercase
   */
  uppercase: (value: string): string => value.toUpperCase(),

  /**
   * Format as lowercase
   */
  lowercase: (value: string): string => value.toLowerCase(),

  /**
   * Format as title case
   */
  titleCase: (value: string): string =>
    tokenizeWords(value)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' '),

  /**
   * Format as camel case
   */
  camelCase: (value: string): string =>
    tokenizeWords(value)
      .map((word, index) =>
        index === 0
          ? word.toLowerCase()
          : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
      )
      .join(''),

  /**
   * Format as snake case
   */
  snakeCase: (value: string): string =>
    tokenizeWords(value)
      .map((word) => word.toLowerCase())
      .join('_'),

  /**
   * Format as kebab case
   */
  kebabCase: (value: string): string =>
    tokenizeWords(value)
      .map((word) => word.toLowerCase())
      .join('-'),
};

// Custom formatter creator
export function createFormatter(
  pattern: string,
  placeholder: string = '_'
): (value: string) => string {
  return (value: string) => {
    const cleaned = value.replace(/[^0-9A-Za-z]/g, '');
    let formatted = '';
    let valueIndex = 0;

    for (let index = 0; index < pattern.length && valueIndex < cleaned.length; index += 1) {
      if (pattern[index] === placeholder) {
        formatted += cleaned[valueIndex];
        valueIndex += 1;
      } else {
        formatted += pattern[index];
      }
    }

    return formatted;
  };
}

// Mask formatter
export function maskFormatter(mask: string, maskChar: string = '*'): (value: string) => string {
  return (value: string) => {
    let result = '';
    let valueIndex = 0;

    for (let index = 0; index < mask.length && valueIndex < value.length; index += 1) {
      if (mask[index] === maskChar) {
        result += value[valueIndex];
        valueIndex += 1;
      } else {
        result += mask[index];
        if (value[valueIndex] === mask[index]) {
          valueIndex += 1;
        }
      }
    }

    return result;
  };
}

// Composite formatter
export function composeFormatters(
  ...formatters: Array<(value: string) => string>
): (value: string) => string {
  return (value: string) => formatters.reduce((acc, formatter) => formatter(acc), value);
}
