import {
  getDefaultCurrencyForRegion,
  getDefaultCurrency,
  formatCurrency,
  formatCompactCurrency,
  formatDate,
  formatTime,
  formatDateTime,
  formatWeekday,
  formatMonth,
  formatMonthDay,
  formatMonthYear,
  formatRelativeTime,
  formatNumber,
  formatPercent,
  formatDuration,
  getCurrencySymbol,
  formatDurationMinutes,
  parseLocalizedNumber,
  parseDateInput,
  isValidDate,
  toUTCString,
  fromUTCString,
  getUTCDateOnly,
  getTimeOnly,
  getLocalTimeOnly,
  getLocalDateOnly,
  getTodayLocalDate,
  isDateOnlyString,
  normalizeDateOnlyString,
} from '../../localization/formatters';

describe('Localization Formatters Tests', () => {
  describe('Currency helpers', () => {
    it('should get default currency for region', () => {
      expect(getDefaultCurrencyForRegion('TR')).toBe('TRY');
      expect(getDefaultCurrencyForRegion('US')).toBe('USD');
      expect(getDefaultCurrencyForRegion('GB')).toBe('GBP');
      expect(getDefaultCurrencyForRegion('DE')).toBe('EUR');
      expect(getDefaultCurrencyForRegion('INVALID')).toBe('USD');
      expect(getDefaultCurrencyForRegion(null)).toBe('USD');
    });

    it('should get default currency', () => {
      expect(getDefaultCurrency()).toBe('USD'); // Mock returns US as region
    });

    it('should format currency correctly', () => {
      // TR locale, TRY currency
      const formattedTR = formatCurrency(1234.56, 'TRY', 'tr-TR');
      // Should contain 1.234,56 and ₺ or TRY
      expect(formattedTR).toContain('1.234,56');
      expect(formattedTR).toContain('₺');

      // US locale, USD currency
      const formattedUS = formatCurrency(1234.56, 'USD', 'en-US');
      expect(formattedUS).toContain('1,234.56');
      expect(formattedUS).toContain('$');
    });

    it('should format compact currency', () => {
      const formatted = formatCompactCurrency(1200000, 'USD', 'en-US');
      expect(formatted).toContain('1.2');
      expect(formatted).toContain('M');
    });

    it('should return currency symbols', () => {
      expect(getCurrencySymbol('TRY')).toBe('₺');
      expect(getCurrencySymbol('USD')).toBe('$');
      expect(getCurrencySymbol('EUR')).toBe('€');
      expect(getCurrencySymbol('INVALID')).toBe('INVALID');
    });
  });

  describe('Number & Percent helpers', () => {
    it('should format numbers correctly', () => {
      expect(formatNumber(1234567.89, { maximumFractionDigits: 1 }, 'tr-TR')).toBe('1.234.567,9');
      expect(
        formatNumber(1234567.89, { minimumFractionDigits: 3, maximumFractionDigits: 3 }, 'en-US')
      ).toBe('1,234,567.890');
    });

    it('should format percent correctly', () => {
      expect(formatPercent(0.1234, 2, 'en-US')).toContain('12.34%');
      expect(formatPercent(0.12, 0, 'tr-TR')).toContain('%12');
    });

    it('should parse localized numbers', () => {
      expect(parseLocalizedNumber('1.234,56', 'tr-TR')).toBe(1234.56);
      expect(parseLocalizedNumber('1,234.56', 'en-US')).toBe(1234.56);
      expect(parseLocalizedNumber('invalid', 'en-US')).toBe(0);
    });
  });

  describe('Date & Time helpers', () => {
    const baseDate = new Date('2025-12-16T14:30:00Z');

    it('should check if date is valid', () => {
      expect(isValidDate(baseDate)).toBe(true);
      expect(isValidDate('2025-12-16')).toBe(true);
      expect(isValidDate('invalid')).toBe(false);
      expect(isValidDate(null)).toBe(false);
    });

    it('should format date correctly', () => {
      const formatted = formatDate(baseDate, 'long', 'en-US');
      expect(formatted).toContain('December');
      expect(formatted).toContain('2025');
    });

    it('should format time correctly', () => {
      const formatted = formatTime(baseDate, 'short', 'en-US');
      expect(formatted).toBeTruthy();
    });

    it('should format datetime together', () => {
      const formatted = formatDateTime(baseDate, 'short', 'short', 'en-US');
      expect(formatted).toBeTruthy();
    });

    it('should format weekday and month', () => {
      expect(formatWeekday(baseDate, 'long', 'en-US')).toBe('Tuesday');
      expect(formatMonth(baseDate, 'long', 'en-US')).toBe('December');
    });

    it('should format monthDay and monthYear', () => {
      expect(formatMonthDay(baseDate, 'short', 'en-US')).toContain('Dec');
      expect(formatMonthYear(baseDate, 'long', 'en-US')).toContain('December');
      expect(formatMonthYear(baseDate, 'long', 'en-US')).toContain('2025');
    });

    it('should parse date inputs correctly', () => {
      const parsedDate = parseDateInput(baseDate);
      expect(parsedDate.getTime()).toBe(baseDate.getTime());

      const parsedString = parseDateInput('2025-12-16');
      expect(parsedString.getFullYear()).toBe(2025);
      expect(parsedString.getMonth()).toBe(11); // December (0-indexed)
      expect(parsedString.getDate()).toBe(16);
    });
  });

  describe('UTC Database helpers', () => {
    const baseDate = new Date('2025-12-16T14:30:00.000Z');

    it('should convert date to UTC string', () => {
      expect(toUTCString(baseDate)).toBe('2025-12-16T14:30:00.000Z');
    });

    it('should parse UTC string from database', () => {
      const parsed = fromUTCString('2025-12-16T14:30:00.000Z');
      expect(parsed?.getTime()).toBe(baseDate.getTime());
      expect(fromUTCString(null)).toBeNull();
    });

    it('should get UTC date only and time only strings', () => {
      expect(getUTCDateOnly(baseDate)).toBe('2025-12-16');
      expect(getTimeOnly(baseDate)).toBe('14:30');
    });

    it('should get local date and time only strings', () => {
      expect(getLocalTimeOnly(baseDate)).toBeTruthy();
      expect(getLocalDateOnly(baseDate)).toBeTruthy();
    });

    it('should normalize and check date-only strings', () => {
      expect(isDateOnlyString('2025-12-16')).toBe(true);
      expect(isDateOnlyString('2025-12-16 14:30:00')).toBe(false);
      expect(normalizeDateOnlyString('2025-12-16')).toBe('2025-12-16');
    });
  });

  describe('Duration helpers', () => {
    it('should format seconds duration correctly', () => {
      expect(formatDuration(3665, 'en-US')).toBe('1 hr 1 min 5 sec');
      expect(formatDuration(3665, 'tr-TR')).toBe('1 sa 1 dk 5 sn');
    });

    it('should format minutes duration correctly', () => {
      expect(formatDurationMinutes(90, 'en-US')).toBe('1h 30m');
      expect(formatDurationMinutes(90, 'tr-TR')).toBe('1sa 30dk');
      expect(formatDurationMinutes(45, 'tr-TR')).toBe('45dk');
    });
  });
});
