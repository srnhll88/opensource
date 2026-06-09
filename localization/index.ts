/**
 * Localization Module
 *
 * Centralized exports for the localization system.
 * Provides translations, formatting, and locale detection.
 *
 * @version 1.0.0
 */

// Initialize i18n configuration
import './config';

// Export i18n instance and config utilities
export {
  default as i18n,
  changeLanguage,
  getCurrentLanguage,
  getCurrentLocale,
  getDeviceLocale,
  getDeviceRegion,
  getDeviceTimeZone,
  normalizeLanguageCode,
  resolveLocaleForLanguage,
  SUPPORTED_LANGUAGES,
  TRANSLATION_NAMESPACES,
} from './config';
export type { SupportedLanguageCode } from './config';

// Export hooks
export { useTranslation } from './hooks/useTranslation';
export { useComponentTranslation } from './hooks/useComponentTranslation';
export { useLocalization, resolveLocalizationSettings } from './hooks/useLocalization';

// Export formatters
export {
  formatCurrency,
  formatCompactCurrency,
  formatDate,
  formatTime,
  formatDateTime,
  formatRelativeTime,
  formatNumber,
  formatPercent,
  formatDuration,
  formatDurationMinutes,
  getCurrencySymbol,
  getDefaultCurrency,
  getDefaultCurrencyForRegion,
  parseLocalizedNumber,
  SUPPORTED_CURRENCIES,
  // UTC Date/Time utilities (Store UTC, Display Local)
  isValidDate,
  toUTCString,
  fromUTCString,
  nowUTC,
  getUTCDateOnly,
  getDateOnly,
  getTimeOnly,
  getLocalDateOnly,
  getTodayLocalDate,
  isDateOnlyString,
  normalizeDateOnlyString,
  extractLocalDateString,
  parseLocalDateString,
  parseDateInput,
  compareDateOnlyStrings,
  addDaysToLocalDateString,
  diffLocalDateStrings,
  getLocalTimeOnly,
  combineDateAndTime,
  startOfDayUTC,
  endOfDayUTC,
  startOfLocalDay,
  endOfLocalDay,
  isSameDay,
  isToday,
  isPast,
  isFuture,
  addDays,
  addHours,
  addMinutes,
  diffInDays,
  diffInHours,
  diffInMinutes,
  parseTimeToMinutes,
  minutesToTimeString,
  // Partial date formatters (weekday, month, etc.)
  formatWeekday,
  formatMonth,
  formatMonthDay,
  formatMonthYear,
  // Local date info (for timezone-safe storage)
  getLocalDateInfo,
  getLocalDateInfoFromPicker,
} from './formatters';
export type { SupportedCurrencyCode, LocalDateInfo } from './formatters';

// Export types
export type {
  SupportedLanguage,
  TranslationNamespace,
  CurrencyCode,
  UserLocalePreferences,
  DeviceLocaleInfo,
  ResolvedLocaleSettings,
  DateStyle,
  TimeStyle,
  NumberFormatOptions,
  CurrencyDisplayOptions,
  LanguageOption,
  CurrencyOption,
} from './types';

export { LANGUAGE_OPTIONS, CURRENCY_OPTIONS } from './types';
