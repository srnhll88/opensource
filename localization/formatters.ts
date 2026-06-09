/**
 * Localization Formatters
 *
 * Utilities for formatting currency, dates, numbers based on user locale.
 * Uses the browser's Intl API which respects device settings automatically.
 *
 * @version 1.0.0
 */

import { logger } from '../shared/logger';

const log = logger.child('formatters');

import { getDeviceLocale, getDeviceRegion } from './config';
import { CURRENCY_OPTIONS } from './types';

// Currency code mapping by region
const REGION_CURRENCY_MAP: Record<string, string> = {
  TR: 'TRY',
  US: 'USD',
  GB: 'GBP',
  EU: 'EUR',
  DE: 'EUR',
  FR: 'EUR',
  IT: 'EUR',
  ES: 'EUR',
  NL: 'EUR',
  BE: 'EUR',
  AT: 'EUR',
  JP: 'JPY',
  CN: 'CNY',
  KR: 'KRW',
  IN: 'INR',
  AU: 'AUD',
  CA: 'CAD',
  CH: 'CHF',
  SE: 'SEK',
  NO: 'NOK',
  DK: 'DKK',
  PL: 'PLN',
  RU: 'RUB',
  BR: 'BRL',
  MX: 'MXN',
  AE: 'AED',
  SA: 'SAR',
};

// Supported currencies for user selection
export const SUPPORTED_CURRENCIES = CURRENCY_OPTIONS;

export type SupportedCurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]['code'];

/**
 * Get the default currency code based on a region code
 */
export const getDefaultCurrencyForRegion = (regionCode?: string | null): string => {
  const region =
    typeof regionCode === 'string' && regionCode.trim().length > 0
      ? regionCode.trim().toUpperCase()
      : getDeviceRegion();

  return REGION_CURRENCY_MAP[region] || 'USD';
};

/**
 * Get the default currency code based on device region
 */
export const getDefaultCurrency = (): string => {
  return getDefaultCurrencyForRegion(getDeviceRegion());
};

/**
 * Format a number as currency
 *
 * @param amount - The numeric amount to format
 * @param currencyCode - Optional currency code (defaults to device region currency)
 * @param locale - Optional locale override (defaults to device locale)
 *
 * @example
 * formatCurrency(1234.5) // "₺1.234,50" (if device is TR)
 * formatCurrency(1234.5, 'USD') // "$1,234.50"
 * formatCurrency(1234.5, 'EUR', 'de-DE') // "1.234,50 €"
 */
export const formatCurrency = (amount: number, currencyCode?: string, locale?: string): string => {
  const code = currencyCode || getDefaultCurrency();
  const deviceLocale = locale || getDeviceLocale();

  try {
    return new Intl.NumberFormat(deviceLocale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    // Fallback if currency code is invalid
    return `${code} ${amount.toFixed(2)}`;
  }
};

/**
 * Format a number as compact currency (for large amounts)
 *
 * @example
 * formatCompactCurrency(1234567) // "₺1,23 Mn" or "$1.23M"
 */
export const formatCompactCurrency = (
  amount: number,
  currencyCode?: string,
  locale?: string
): string => {
  const code = currencyCode || getDefaultCurrency();
  const deviceLocale = locale || getDeviceLocale();

  try {
    return new Intl.NumberFormat(deviceLocale, {
      style: 'currency',
      currency: code,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(0)}`;
  }
};

/**
 * Format a date
 *
 * @param date - Date object or timestamp
 * @param style - 'short' (12/02/2025), 'medium' (Dec 2, 2025), 'long' (December 2, 2025)
 * @param locale - Optional locale override
 *
 * @example
 * formatDate(new Date()) // "02.12.2025" (TR) or "12/2/2025" (US)
 * formatDate(new Date(), 'long') // "2 Aralık 2025" (TR) or "December 2, 2025" (US)
 */
export const formatDate = (
  date: Date | number | string,
  style: 'short' | 'medium' | 'long' | 'full' = 'short',
  locale?: string
): string => {
  const dateObj = parseDateInput(date);
  const deviceLocale = locale || getDeviceLocale();

  if (isNaN(dateObj.getTime())) {
    return 'Invalid Date';
  }

  try {
    return new Intl.DateTimeFormat(deviceLocale, {
      dateStyle: style,
    }).format(dateObj);
  } catch {
    return dateObj.toLocaleDateString();
  }
};

/**
 * Format a time
 *
 * @param date - Date object or timestamp
 * @param style - 'short' (14:30), 'medium' (14:30:00)
 * @param locale - Optional locale override
 *
 * @example
 * formatTime(new Date()) // "14:30" (24h) or "2:30 PM" (12h based on locale)
 */
export const formatTime = (
  date: Date | number | string,
  style: 'short' | 'medium' = 'short',
  locale?: string
): string => {
  const dateObj = parseDateInput(date);
  const deviceLocale = locale || getDeviceLocale();

  if (isNaN(dateObj.getTime())) {
    return 'Invalid Time';
  }

  try {
    return new Intl.DateTimeFormat(deviceLocale, {
      timeStyle: style,
    }).format(dateObj);
  } catch {
    return dateObj.toLocaleTimeString();
  }
};

/**
 * Format date and time together
 *
 * @example
 * formatDateTime(new Date()) // "02.12.2025 14:30" (TR) or "12/2/2025, 2:30 PM" (US)
 */
export const formatDateTime = (
  date: Date | number | string,
  dateStyle: 'short' | 'medium' | 'long' | 'full' = 'short',
  timeStyle: 'short' | 'medium' = 'short',
  locale?: string
): string => {
  const dateObj = parseDateInput(date);
  const deviceLocale = locale || getDeviceLocale();

  if (isNaN(dateObj.getTime())) {
    return 'Invalid DateTime';
  }

  try {
    return new Intl.DateTimeFormat(deviceLocale, {
      dateStyle,
      timeStyle,
    }).format(dateObj);
  } catch {
    return `${dateObj.toLocaleDateString()} ${dateObj.toLocaleTimeString()}`;
  }
};

/**
 * Format weekday name from a date
 *
 * @param date - Date object or timestamp
 * @param style - 'short' (Mon), 'long' (Monday), 'narrow' (M)
 * @param locale - Optional locale override
 *
 * @example
 * formatWeekday(new Date(), 'short') // "Pzt" (TR) or "Mon" (US)
 * formatWeekday(new Date(), 'narrow') // "P" (TR) or "M" (US)
 */
export const formatWeekday = (
  date: Date | number | string,
  style: 'short' | 'long' | 'narrow' = 'short',
  locale?: string
): string => {
  const dateObj = parseDateInput(date);
  const deviceLocale = locale || getDeviceLocale();

  if (isNaN(dateObj.getTime())) {
    return '';
  }

  try {
    return new Intl.DateTimeFormat(deviceLocale, { weekday: style }).format(dateObj);
  } catch {
    return dateObj.toLocaleDateString(undefined, { weekday: style });
  }
};

/**
 * Format month name from a date
 *
 * @param date - Date object or timestamp
 * @param style - 'short' (Dec), 'long' (December), 'narrow' (D)
 * @param locale - Optional locale override
 *
 * @example
 * formatMonth(new Date(), 'long') // "Aralık" (TR) or "December" (US)
 * formatMonth(new Date(), 'short') // "Ara" (TR) or "Dec" (US)
 */
export const formatMonth = (
  date: Date | number | string,
  style: 'short' | 'long' | 'narrow' = 'long',
  locale?: string
): string => {
  const dateObj = parseDateInput(date);
  const deviceLocale = locale || getDeviceLocale();

  if (isNaN(dateObj.getTime())) {
    return '';
  }

  try {
    return new Intl.DateTimeFormat(deviceLocale, { month: style }).format(dateObj);
  } catch {
    return dateObj.toLocaleDateString(undefined, { month: style });
  }
};

/**
 * Format month and day from a date (e.g., "Dec 5", "5 Ara")
 *
 * @param date - Date object or timestamp
 * @param monthStyle - 'short' or 'long'
 * @param locale - Optional locale override
 *
 * @example
 * formatMonthDay(new Date(), 'short') // "5 Ara" (TR) or "Dec 5" (US)
 */
export const formatMonthDay = (
  date: Date | number | string,
  monthStyle: 'short' | 'long' = 'short',
  locale?: string
): string => {
  const dateObj = parseDateInput(date);
  const deviceLocale = locale || getDeviceLocale();

  if (isNaN(dateObj.getTime())) {
    return '';
  }

  try {
    return new Intl.DateTimeFormat(deviceLocale, {
      month: monthStyle,
      day: 'numeric',
    }).format(dateObj);
  } catch {
    return dateObj.toLocaleDateString(undefined, { month: monthStyle, day: 'numeric' });
  }
};

/**
 * Format month and year from a date (e.g., "December 2025", "Aralık 2025")
 *
 * @param date - Date object or timestamp
 * @param monthStyle - 'short' or 'long'
 * @param locale - Optional locale override
 *
 * @example
 * formatMonthYear(new Date(), 'long') // "Aralık 2025" (TR) or "December 2025" (US)
 */
export const formatMonthYear = (
  date: Date | number | string,
  monthStyle: 'short' | 'long' = 'long',
  locale?: string
): string => {
  const dateObj = parseDateInput(date);
  const deviceLocale = locale || getDeviceLocale();

  if (isNaN(dateObj.getTime())) {
    return '';
  }

  try {
    return new Intl.DateTimeFormat(deviceLocale, {
      month: monthStyle,
      year: 'numeric',
    }).format(dateObj);
  } catch {
    return dateObj.toLocaleDateString(undefined, { month: monthStyle, year: 'numeric' });
  }
};

/**
 * Format a relative time (e.g., "2 days ago", "in 3 hours")
 *
 * @param date - Date to compare against now
 * @param locale - Optional locale override
 *
 * @example
 * formatRelativeTime(yesterday) // "1 gün önce" (TR) or "1 day ago" (US)
 */
export const formatRelativeTime = (date: Date | number | string, locale?: string): string => {
  const dateObj = parseDateInput(date);
  const deviceLocale = locale || getDeviceLocale();

  if (isNaN(dateObj.getTime())) {
    return 'Invalid Date';
  }

  const now = new Date();
  const diffInSeconds = Math.floor((dateObj.getTime() - now.getTime()) / 1000);
  const absDiff = Math.abs(diffInSeconds);

  try {
    const rtf = new Intl.RelativeTimeFormat(deviceLocale, { numeric: 'auto' });

    if (absDiff < 60) {
      return rtf.format(Math.round(diffInSeconds), 'second');
    } else if (absDiff < 3600) {
      return rtf.format(Math.round(diffInSeconds / 60), 'minute');
    } else if (absDiff < 86400) {
      return rtf.format(Math.round(diffInSeconds / 3600), 'hour');
    } else if (absDiff < 2592000) {
      return rtf.format(Math.round(diffInSeconds / 86400), 'day');
    } else if (absDiff < 31536000) {
      return rtf.format(Math.round(diffInSeconds / 2592000), 'month');
    } else {
      return rtf.format(Math.round(diffInSeconds / 31536000), 'year');
    }
  } catch {
    // Fallback for older devices
    const days = Math.floor(absDiff / 86400);
    return diffInSeconds < 0 ? `${days} days ago` : `in ${days} days`;
  }
};

/**
 * Format a number with locale-specific separators
 *
 * @example
 * formatNumber(1234567.89) // "1.234.567,89" (TR) or "1,234,567.89" (US)
 */
export const formatNumber = (
  value: number,
  options?: {
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
  },
  locale?: string
): string => {
  const deviceLocale = locale || getDeviceLocale();

  try {
    return new Intl.NumberFormat(deviceLocale, {
      minimumFractionDigits: options?.minimumFractionDigits ?? 0,
      maximumFractionDigits: options?.maximumFractionDigits ?? 2,
    }).format(value);
  } catch {
    return value.toString();
  }
};

/**
 * Format a percentage
 *
 * @example
 * formatPercent(0.1234) // "%12,34" (TR) or "12.34%" (US)
 */
export const formatPercent = (value: number, decimals: number = 0, locale?: string): string => {
  const deviceLocale = locale || getDeviceLocale();

  try {
    return new Intl.NumberFormat(deviceLocale, {
      style: 'percent',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  } catch {
    return `${(value * 100).toFixed(decimals)}%`;
  }
};

/**
 * Format a duration in human-readable format
 *
 * @param seconds - Duration in seconds
 * @param locale - Optional locale override
 *
 * @example
 * formatDuration(3661) // "1 sa 1 dk 1 sn" (TR) or "1 hr 1 min 1 sec" (US)
 */
export const formatDuration = (seconds: number, locale?: string): string => {
  const deviceLocale = locale || getDeviceLocale();
  const isTurkish = deviceLocale.startsWith('tr');

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const parts: string[] = [];

  if (hours > 0) {
    parts.push(isTurkish ? `${hours} sa` : `${hours} hr`);
  }
  if (minutes > 0) {
    parts.push(isTurkish ? `${minutes} dk` : `${minutes} min`);
  }
  if (secs > 0 || parts.length === 0) {
    parts.push(isTurkish ? `${secs} sn` : `${secs} sec`);
  }

  return parts.join(' ');
};

/**
 * Get the currency symbol for a currency code
 *
 * @example
 * getCurrencySymbol('TRY') // "₺"
 * getCurrencySymbol('USD') // "$"
 */
export const getCurrencySymbol = (currencyCode: string): string => {
  const currency = SUPPORTED_CURRENCIES.find((c) => c.code === currencyCode);
  if (currency) {
    return currency.symbol;
  }

  // Try to extract from Intl
  try {
    const parts = new Intl.NumberFormat('en', {
      style: 'currency',
      currency: currencyCode,
    }).formatToParts(0);

    const symbolPart = parts.find((p) => p.type === 'currency');
    return symbolPart?.value || currencyCode;
  } catch {
    return currencyCode;
  }
};

/**
 * Format a duration in minutes in human-readable format
 *
 * @param minutes - Duration in minutes
 * @param locale - Optional locale override
 *
 * @example
 * formatDurationMinutes(90) // "1sa 30dk" (TR) or "1h 30m" (US)
 * formatDurationMinutes(45) // "45dk" (TR) or "45m" (US)
 */
export const formatDurationMinutes = (minutes: number, locale?: string): string => {
  const deviceLocale = locale || getDeviceLocale();
  const isTurkish = deviceLocale.startsWith('tr');

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours === 0) {
    return isTurkish ? `${mins}dk` : `${mins}m`;
  }

  if (mins === 0) {
    return isTurkish ? `${hours}sa` : `${hours}h`;
  }

  return isTurkish ? `${hours}sa ${mins}dk` : `${hours}h ${mins}m`;
};

/**
 * Parse a locale-formatted number string back to a number
 *
 * @example
 * parseLocalizedNumber("1.234,56", "tr-TR") // 1234.56
 * parseLocalizedNumber("1,234.56", "en-US") // 1234.56
 */
export const parseLocalizedNumber = (value: string, locale?: string): number => {
  const deviceLocale = locale || getDeviceLocale();

  // Get the decimal separator for this locale
  const decimalSeparator =
    new Intl.NumberFormat(deviceLocale).formatToParts(1.1).find((p) => p.type === 'decimal')
      ?.value || '.';

  // Remove all non-numeric characters except the decimal separator
  const normalized = value
    .replace(new RegExp(`[^0-9${decimalSeparator}-]`, 'g'), '')
    .replace(decimalSeparator, '.');

  return parseFloat(normalized) || 0;
};

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Parse a date-like input while preserving local calendar dates.
 *
 * - Date instances are cloned
 * - YYYY-MM-DD strings are parsed as local calendar dates
 * - Other values fall back to the JavaScript Date constructor
 */
export function parseDateInput(value: Date | number | string | null | undefined): Date {
  if (value instanceof Date) {
    return new Date(value.getTime());
  }

  if (typeof value === 'number') {
    return new Date(value);
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return new Date(Number.NaN);
    }
    if (DATE_ONLY_REGEX.test(trimmed)) {
      return parseLocalDateString(trimmed);
    }
    return new Date(trimmed);
  }

  return new Date(Number.NaN);
}

// ============================================================================
// UTC DATE/TIME UTILITIES
// ============================================================================
//
// GOLDEN RULE: "Store UTC, Display Local"
//
// - Supabase/PostgreSQL uses timestamptz which stores everything in UTC
// - PowerSync converts timestamptz to ISO 8601 TEXT format ("2025-12-16T14:30:00.000Z")
// - Always use these utilities for database operations
// - Use formatDate/formatTime/formatDateTime for display (they handle local conversion)
//
// Flow:
//   User Input → toUTCString() → Store in DB → fromUTCString() → formatDate() → Display
// ============================================================================

/**
 * Check if a value is a valid date
 *
 * @param value - Any value to check
 * @returns true if valid date, false otherwise
 *
 * @example
 * isValidDate(new Date()) // true
 * isValidDate('2025-12-16') // true
 * isValidDate('invalid') // false
 * isValidDate(null) // false
 */
export const isValidDate = (value: unknown): boolean => {
  if (value === null || value === undefined) return false;
  if (value instanceof Date) return !isNaN(value.getTime());
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    return !isNaN(date.getTime());
  }
  return false;
};

/**
 * Convert a Date to UTC ISO string for database storage
 *
 * @param date - Date object, timestamp, or date string to convert
 * @returns UTC ISO string (e.g., "2025-12-16T14:30:00.000Z")
 *
 * @example
 * // Store in database:
 * const utcString = toUTCString(new Date()); // "2025-12-16T14:30:00.000Z"
 * await tx.execute('INSERT INTO events (created_at) VALUES (?)', [utcString]);
 */
export const toUTCString = (date: Date | number | string): string => {
  const dateObj = parseDateInput(date);

  if (isNaN(dateObj.getTime())) {
    log.warn('[toUTCString] Invalid date provided:', date);
    return new Date().toISOString();
  }

  return dateObj.toISOString();
};

/**
 * Parse a UTC string from database to Date object
 *
 * @param utcString - UTC ISO string from database (e.g., "2025-12-16T14:30:00.000Z")
 * @returns Date object in local timezone
 *
 * @example
 * // Read from database and convert:
 * const date = fromUTCString(row.created_at);
 * // Now use formatDate(date) for display
 */
export const fromUTCString = (utcString: string | null | undefined): Date | null => {
  if (!utcString) return null;

  const date = new Date(utcString);

  if (isNaN(date.getTime())) {
    log.warn('[fromUTCString] Invalid UTC string:', utcString);
    return null;
  }

  return date;
};

/**
 * Get the current UTC timestamp for database storage
 *
 * @returns Current UTC ISO string
 *
 * @example
 * const now = nowUTC(); // "2025-12-16T14:30:00.000Z"
 */
export const nowUTC = (): string => {
  return new Date().toISOString();
};

/**
 * Get UTC date-only string (YYYY-MM-DD) for timestamp fields.
 *
 * This is correct for UTC-backed instants and ISO timestamp storage.
 * For pure calendar dates tied to the user's locale, prefer getLocalDateOnly().
 *
 * @param date - Date to extract date from
 * @returns Date string in YYYY-MM-DD format (UTC)
 *
 * @example
 * getUTCDateOnly(new Date('2025-12-16T14:30:00Z')) // "2025-12-16"
 */
export const getUTCDateOnly = (date: Date | number | string): string => {
  const dateObj = parseDateInput(date);

  if (isNaN(dateObj.getTime())) {
    log.warn('[getUTCDateOnly] Invalid date:', date);
    return '';
  }

  return dateObj.toISOString().substring(0, 10);
};

/**
 * Backward-compatible alias for the historic UTC-only helper.
 * Prefer the explicit name getUTCDateOnly() in new code.
 */
export const getDateOnly = getUTCDateOnly;

/**
 * Get time-only string (HH:MM) for time fields
 * Returns time in UTC
 *
 * @param date - Date to extract time from
 * @returns Time string in HH:MM format (UTC)
 *
 * @example
 * getTimeOnly(new Date('2025-12-16T14:30:00Z')) // "14:30"
 */
export const getTimeOnly = (date: Date | number | string): string => {
  const dateObj = parseDateInput(date);

  if (isNaN(dateObj.getTime())) {
    log.warn('[getTimeOnly] Invalid date:', date);
    return '';
  }

  return dateObj.toISOString().substring(11, 16);
};

/**
 * Get local time string (HH:MM) in user's timezone
 * Use this for displaying time in user's local timezone
 *
 * @param date - Date to extract local time from
 * @returns Time string in HH:MM format (local)
 *
 * @example
 * getLocalTimeOnly(new Date('2025-12-16T14:30:00Z')) // "17:30" (if UTC+3)
 */
export const getLocalTimeOnly = (date: Date | number | string): string => {
  const dateObj = parseDateInput(date);

  if (isNaN(dateObj.getTime())) {
    log.warn('[getLocalTimeOnly] Invalid date:', date);
    return '';
  }

  const hours = dateObj.getHours().toString().padStart(2, '0');
  const minutes = dateObj.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
};

/**
 * Get local date string (YYYY-MM-DD) in user's timezone
 * Use this for displaying date in user's local timezone
 *
 * @param date - Date to extract local date from
 * @returns Date string in YYYY-MM-DD format (local)
 *
 * @example
 * getLocalDateOnly(new Date('2025-12-16T23:30:00Z')) // "2025-12-17" (if UTC+3)
 */
export const getLocalDateOnly = (date: Date | number | string = new Date()): string => {
  const dateObj = parseDateInput(date);

  if (isNaN(dateObj.getTime())) {
    log.warn('[getLocalDateOnly] Invalid date:', date);
    return '';
  }

  const year = dateObj.getFullYear();
  const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
  const day = dateObj.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Get today's local calendar date in YYYY-MM-DD format.
 */
export const getTodayLocalDate = (): string => getLocalDateOnly(new Date());

/**
 * Check whether a string is already a plain local date (YYYY-MM-DD).
 */
export const isDateOnlyString = (value: string | null | undefined): boolean => {
  if (typeof value !== 'string') return false;
  return DATE_ONLY_REGEX.test(value.trim());
};

/**
 * Normalize an input into a local calendar date string (YYYY-MM-DD).
 *
 * - Plain YYYY-MM-DD values are returned unchanged
 * - Full timestamps are converted to the user's local date
 * - Invalid inputs return null
 */
export const normalizeDateOnlyString = (value: string | null | undefined): string | null => {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  if (DATE_ONLY_REGEX.test(trimmed)) {
    return trimmed;
  }

  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) {
    return null;
  }

  return getLocalDateOnly(parsed);
};

/**
 * Extract a local calendar date string from a date-only value or ISO timestamp.
 */
export const extractLocalDateString = (value: string | null | undefined): string => {
  if (typeof value !== 'string') {
    return '';
  }

  const normalized = normalizeDateOnlyString(value);
  if (normalized) {
    return normalized;
  }

  const [datePart = ''] = value.split('T');
  return datePart;
};

const dateOnlyStringToEpochDay = (value: string): number | null => {
  const normalized = normalizeDateOnlyString(value);
  if (!normalized) {
    return null;
  }

  const match = DATE_ONLY_REGEX.exec(normalized);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return Math.floor(Date.UTC(year, month, day) / MS_PER_DAY);
};

/**
 * Compare two local date strings.
 * Returns -1, 0, or 1 when both dates are valid.
 */
export const compareDateOnlyStrings = (left: string, right: string): number => {
  const normalizedLeft = normalizeDateOnlyString(left);
  const normalizedRight = normalizeDateOnlyString(right);

  if (!normalizedLeft || !normalizedRight) {
    log.warn(`[compareDateOnlyStrings] Invalid date(s): left=${left}, right=${right}`);
    return 0;
  }

  return normalizedLeft.localeCompare(normalizedRight);
};

/**
 * Add calendar days to a local date string without introducing UTC drift.
 */
export const addDaysToLocalDateString = (value: string, days: number): string => {
  const normalized = normalizeDateOnlyString(value);
  if (!normalized) {
    log.warn('[addDaysToLocalDateString] Invalid date:', value);
    return '';
  }

  const dateObj = parseLocalDateString(normalized);
  dateObj.setDate(dateObj.getDate() + days);
  return getLocalDateOnly(dateObj);
};

/**
 * Get the signed difference between two local calendar dates in whole days.
 */
export const diffLocalDateStrings = (left: string, right: string): number => {
  const leftEpochDay = dateOnlyStringToEpochDay(left);
  const rightEpochDay = dateOnlyStringToEpochDay(right);

  if (leftEpochDay === null || rightEpochDay === null) {
    log.warn(`[diffLocalDateStrings] Invalid date(s): left=${left}, right=${right}`);
    return 0;
  }

  return leftEpochDay - rightEpochDay;
};

/**
 * Parse a date-only string (YYYY-MM-DD) as a local calendar date.
 * Avoids UTC shifting that occurs with `new Date('YYYY-MM-DD')` in JS runtimes.
 *
 * @param value - Date string or any parseable date value
 * @returns Date object
 */
export const parseLocalDateString = (value: string): Date => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return new Date(value);
  }

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(year, month, day);
};

/**
 * Combine a date string and time string into a UTC ISO string
 *
 * @param dateStr - Date in YYYY-MM-DD format
 * @param timeStr - Time in HH:MM format (assumed local time)
 * @returns UTC ISO string
 *
 * @example
 * // User picks date and time locally, store as UTC:
 * const utc = combineDateAndTime('2025-12-16', '14:30');
 * // Returns UTC ISO string accounting for timezone
 */
export const combineDateAndTime = (dateStr: string, timeStr: string): string => {
  if (!dateStr) {
    log.warn('[combineDateAndTime] Missing date string');
    return new Date().toISOString();
  }

  const time = timeStr || '00:00';
  const localDateStr = `${dateStr}T${time}:00`;
  const date = new Date(localDateStr);

  if (isNaN(date.getTime())) {
    log.warn(`[combineDateAndTime] Invalid date/time: dateStr=${dateStr}, timeStr=${timeStr}`);
    return new Date().toISOString();
  }

  return date.toISOString();
};

/**
 * Get start of day in UTC (00:00:00.000Z)
 * Useful for date range queries
 *
 * @param date - Date to get start of day for
 * @returns UTC ISO string at start of day
 *
 * @example
 * // Query activities for a specific day:
 * const start = startOfDayUTC(selectedDate);
 * const end = endOfDayUTC(selectedDate);
 * 'SELECT * FROM activities WHERE created_at >= ? AND created_at <= ?', [start, end]
 */
export const startOfDayUTC = (date: Date | number | string): string => {
  const dateObj = parseDateInput(date);

  if (isNaN(dateObj.getTime())) {
    log.warn('[startOfDayUTC] Invalid date:', date);
    return new Date().toISOString();
  }

  dateObj.setUTCHours(0, 0, 0, 0);
  return dateObj.toISOString();
};

/**
 * Get end of day in UTC (23:59:59.999Z)
 * Useful for date range queries
 *
 * @param date - Date to get end of day for
 * @returns UTC ISO string at end of day
 */
export const endOfDayUTC = (date: Date | number | string): string => {
  const dateObj = parseDateInput(date);

  if (isNaN(dateObj.getTime())) {
    log.warn('[endOfDayUTC] Invalid date:', date);
    return new Date().toISOString();
  }

  dateObj.setUTCHours(23, 59, 59, 999);
  return dateObj.toISOString();
};

/**
 * Get start of day in local timezone
 * Useful for filtering by local day
 *
 * @param date - Date to get start of local day for
 * @returns UTC ISO string at start of local day
 */
export const startOfLocalDay = (date: Date | number | string): string => {
  const dateObj = parseDateInput(date);

  if (isNaN(dateObj.getTime())) {
    log.warn('[startOfLocalDay] Invalid date:', date);
    return new Date().toISOString();
  }

  dateObj.setHours(0, 0, 0, 0);
  return dateObj.toISOString();
};

/**
 * Get end of day in local timezone
 * Useful for filtering by local day
 *
 * @param date - Date to get end of local day for
 * @returns UTC ISO string at end of local day
 */
export const endOfLocalDay = (date: Date | number | string): string => {
  const dateObj = parseDateInput(date);

  if (isNaN(dateObj.getTime())) {
    log.warn('[endOfLocalDay] Invalid date:', date);
    return new Date().toISOString();
  }

  dateObj.setHours(23, 59, 59, 999);
  return dateObj.toISOString();
};

/**
 * Check if two dates are the same day (in local timezone)
 *
 * @param date1 - First date
 * @param date2 - Second date
 * @returns true if same local day
 *
 * @example
 * isSameDay(new Date(), new Date()) // true
 * isSameDay('2025-12-16', '2025-12-17') // false
 */
export const isSameDay = (
  date1: Date | number | string,
  date2: Date | number | string
): boolean => {
  const d1 = date1 instanceof Date ? date1 : new Date(date1);
  const d2 = date2 instanceof Date ? date2 : new Date(date2);

  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) {
    return false;
  }

  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
};

/**
 * Check if a date is today (in local timezone)
 *
 * @param date - Date to check
 * @returns true if date is today
 */
export const isToday = (date: Date | number | string): boolean => {
  return isSameDay(date, new Date());
};

/**
 * Check if a date is in the past (before now)
 *
 * @param date - Date to check
 * @returns true if date is in the past
 */
export const isPast = (date: Date | number | string): boolean => {
  const dateObj = parseDateInput(date);
  return dateObj.getTime() < Date.now();
};

/**
 * Check if a date is in the future (after now)
 *
 * @param date - Date to check
 * @returns true if date is in the future
 */
export const isFuture = (date: Date | number | string): boolean => {
  const dateObj = parseDateInput(date);
  return dateObj.getTime() > Date.now();
};

/**
 * Add days to a date
 *
 * @param date - Starting date
 * @param days - Number of days to add (can be negative)
 * @returns New Date object
 */
export const addDays = (date: Date | number | string, days: number): Date => {
  const dateObj = parseDateInput(date);
  dateObj.setDate(dateObj.getDate() + days);
  return dateObj;
};

/**
 * Add hours to a date
 *
 * @param date - Starting date
 * @param hours - Number of hours to add (can be negative)
 * @returns New Date object
 */
export const addHours = (date: Date | number | string, hours: number): Date => {
  const dateObj = parseDateInput(date);
  dateObj.setTime(dateObj.getTime() + hours * 60 * 60 * 1000);
  return dateObj;
};

/**
 * Add minutes to a date
 *
 * @param date - Starting date
 * @param minutes - Number of minutes to add (can be negative)
 * @returns New Date object
 */
export const addMinutes = (date: Date | number | string, minutes: number): Date => {
  const dateObj = parseDateInput(date);
  dateObj.setTime(dateObj.getTime() + minutes * 60 * 1000);
  return dateObj;
};

/**
 * Get difference between two dates in days
 *
 * @param date1 - First date
 * @param date2 - Second date
 * @returns Number of days between dates (can be negative)
 */
export const diffInDays = (
  date1: Date | number | string,
  date2: Date | number | string
): number => {
  const d1 = date1 instanceof Date ? date1 : new Date(date1);
  const d2 = date2 instanceof Date ? date2 : new Date(date2);

  const diffMs = d1.getTime() - d2.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
};

/**
 * Get difference between two dates in hours
 *
 * @param date1 - First date
 * @param date2 - Second date
 * @returns Number of hours between dates (can be negative)
 */
export const diffInHours = (
  date1: Date | number | string,
  date2: Date | number | string
): number => {
  const d1 = date1 instanceof Date ? date1 : new Date(date1);
  const d2 = date2 instanceof Date ? date2 : new Date(date2);

  const diffMs = d1.getTime() - d2.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60));
};

/**
 * Get difference between two dates in minutes
 *
 * @param date1 - First date
 * @param date2 - Second date
 * @returns Number of minutes between dates (can be negative)
 */
export const diffInMinutes = (
  date1: Date | number | string,
  date2: Date | number | string
): number => {
  const d1 = date1 instanceof Date ? date1 : new Date(date1);
  const d2 = date2 instanceof Date ? date2 : new Date(date2);

  const diffMs = d1.getTime() - d2.getTime();
  return Math.floor(diffMs / (1000 * 60));
};

/**
 * Parse a time string (HH:MM or HH:MM:SS) to minutes since midnight
 *
 * @param timeStr - Time string in HH:MM or HH:MM:SS format
 * @returns Minutes since midnight
 *
 * @example
 * parseTimeToMinutes('14:30') // 870 (14*60 + 30)
 */
export const parseTimeToMinutes = (timeStr: string): number => {
  if (!timeStr) return 0;

  const parts = timeStr.split(':').map(Number);
  const hours = parts[0] || 0;
  const minutes = parts[1] || 0;

  return hours * 60 + minutes;
};

/**
 * Convert minutes since midnight to time string (HH:MM)
 *
 * @param minutes - Minutes since midnight
 * @returns Time string in HH:MM format
 *
 * @example
 * minutesToTimeString(870) // "14:30"
 */
export const minutesToTimeString = (minutes: number): string => {
  const hours = Math.floor(minutes / 60) % 24;
  const mins = minutes % 60;

  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
};

// ============================================================================
// LOCAL DATE INFO (FOR TIMEZONE-SAFE STORAGE)
// ============================================================================

/**
 * Information about a date in the user's local timezone
 * Used for timezone-safe date storage in database
 */
export interface LocalDateInfo {
  /** UTC ISO string for storage (e.g., "2025-12-17T04:00:00.000Z") */
  utcString: string;
  /** Local date YYYY-MM-DD (e.g., "2025-12-16") */
  localDate: string;
  /** Local time HH:MM (e.g., "23:00") */
  localTime: string;
  /** Timezone offset in minutes from Date.getTimezoneOffset() (positive west of UTC, negative east of UTC) */
  timezoneOffsetMinutes: number;
}

/**
 * Get complete local date information for timezone-safe storage
 *
 * Use this when storing timestamps that need accurate date grouping
 * regardless of the user's current timezone (e.g., for streaks, daily stats).
 *
 * @param date - Date to get info for (defaults to now)
 * @returns LocalDateInfo object with UTC string, local date, local time, and offset
 *
 * @example
 * // When creating an activity:
 * const dateInfo = getLocalDateInfo();
 * await tx.execute(
 *   'INSERT INTO activities (started_at, started_at_local_date, timezone_offset_minutes) VALUES (?, ?, ?)',
 *   [dateInfo.utcString, dateInfo.localDate, dateInfo.timezoneOffsetMinutes]
 * );
 *
 * @example
 * // Query with fallback for old records:
 * `SELECT COALESCE(started_at_local_date, DATE(started_at, 'localtime')) as date FROM activities`
 */
export const getLocalDateInfo = (date: Date = new Date()): LocalDateInfo => {
  const dateObj = parseDateInput(date);

  if (isNaN(dateObj.getTime())) {
    log.warn('[getLocalDateInfo] Invalid date, using current time');
    return getLocalDateInfo(new Date());
  }

  return {
    utcString: dateObj.toISOString(),
    localDate: getLocalDateOnly(dateObj),
    localTime: getLocalTimeOnly(dateObj),
    timezoneOffsetMinutes: dateObj.getTimezoneOffset(),
  };
};

/**
 * Get local date info from a specific date string (for DatePicker results)
 *
 * @param dateString - Date string from picker (e.g., "2025-12-16")
 * @param timeString - Optional time string (e.g., "14:30")
 * @returns LocalDateInfo object
 *
 * @example
 * // From DatePicker:
 * const dateInfo = getLocalDateInfoFromPicker(selectedDate, selectedTime);
 */
export const getLocalDateInfoFromPicker = (
  dateString: string,
  timeString?: string
): LocalDateInfo => {
  const time = timeString || '00:00';
  const localDateTimeStr = `${dateString}T${time}:00`;
  const date = new Date(localDateTimeStr);

  if (isNaN(date.getTime())) {
    log.warn(
      `[getLocalDateInfoFromPicker] Invalid date/time: dateString=${dateString}, timeString=${timeString}`
    );
    return getLocalDateInfo(new Date());
  }

  return {
    utcString: date.toISOString(),
    localDate: dateString,
    localTime: time,
    timezoneOffsetMinutes: date.getTimezoneOffset(),
  };
};
