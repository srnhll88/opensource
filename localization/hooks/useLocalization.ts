/**
 * useLocalization Hook
 *
 * Comprehensive hook for accessing localization features including
 * translations, formatting, and locale preferences.
 *
 * @version 1.0.0
 */

import { useCallback, useMemo } from 'react';
import { useTranslation as useI18nTranslation } from 'react-i18next';

import {
  changeLanguage as changeI18nLanguage,
  getDeviceRegion,
  normalizeLanguageCode,
  resolveLocaleForLanguage,
  SUPPORTED_LANGUAGES,
} from '../config';
import {
  formatCurrency,
  formatCompactCurrency,
  formatDate,
  formatTime,
  formatDateTime,
  formatRelativeTime,
  formatNumber,
  formatPercent,
  formatDuration,
  getCurrencySymbol,
  getDefaultCurrencyForRegion,
  parseLocalizedNumber,
} from '../formatters';
import type {
  TranslationNamespace,
  SupportedLanguage,
  CurrencyCode,
  UserLocalePreferences,
  ResolvedLocaleSettings,
  TimeStyle,
} from '../types';
import { LANGUAGE_OPTIONS, CURRENCY_OPTIONS } from '../types';

type FormatDateStyle = 'short' | 'medium' | 'long' | 'full';

interface UseLocalizationOptions {
  // Translation namespace
  ns?: TranslationNamespace | TranslationNamespace[];

  // User preferences from auth context
  userPreferences?: UserLocalePreferences | null;
}

interface UseLocalizationReturn {
  // Translation function
  t: (key: string, options?: Record<string, unknown>) => string;

  // Current settings
  language: SupportedLanguage;
  currency: CurrencyCode;
  gameLanguage: SupportedLanguage;
  locale: string;

  // Settings info
  settings: ResolvedLocaleSettings;

  // Change functions
  changeLanguage: (language: SupportedLanguage) => Promise<void>;

  // Formatting functions (bound to current locale/currency)
  formatCurrency: (amount: number, currencyOverride?: CurrencyCode) => string;
  formatCompactCurrency: (amount: number, currencyOverride?: CurrencyCode) => string;
  formatDate: (date: Date | number | string, style?: FormatDateStyle) => string;
  formatTime: (date: Date | number | string, style?: TimeStyle) => string;
  formatDateTime: (
    date: Date | number | string,
    dateStyle?: FormatDateStyle,
    timeStyle?: TimeStyle
  ) => string;
  formatRelativeTime: (date: Date | number | string) => string;
  formatNumber: (
    value: number,
    options?: { minimumFractionDigits?: number; maximumFractionDigits?: number }
  ) => string;
  formatPercent: (value: number, decimals?: number) => string;
  formatDuration: (seconds: number) => string;
  getCurrencySymbol: (currencyCode?: CurrencyCode) => string;
  parseNumber: (value: string) => number;

  // Available options for settings UI
  languageOptions: typeof LANGUAGE_OPTIONS;
  currencyOptions: typeof CURRENCY_OPTIONS;
  supportedLanguages: readonly SupportedLanguage[];
}

export interface ResolveLocalizationSettingsInput {
  currentLanguage?: string | null;
  deviceRegion?: string | null;
  userPreferences?: UserLocalePreferences | null;
}

export const resolveLocalizationSettings = (
  input: ResolveLocalizationSettingsInput = {}
): ResolvedLocaleSettings => {
  const language = normalizeLanguageCode(input.currentLanguage);
  const region = input.deviceRegion ?? getDeviceRegion();
  const defaultCurrency = getDefaultCurrencyForRegion(region) as CurrencyCode;
  const userPreferences = input.userPreferences;
  const gameLanguage = normalizeLanguageCode(
    userPreferences?.gameLanguage ?? userPreferences?.language ?? language
  );

  return {
    language,
    currency: userPreferences?.currency ?? defaultCurrency,
    gameLanguage,
    locale: resolveLocaleForLanguage(language, region),
    isCustomLanguage: Boolean(userPreferences?.language),
    isCustomCurrency: Boolean(userPreferences?.currency),
    isCustomGameLanguage: Boolean(userPreferences?.gameLanguage),
  };
};

/**
 * Comprehensive localization hook
 *
 * @example
 * const { t, formatCurrency, formatDate } = useLocalization();
 *
 * @example
 * const { profile } = useSupabaseAuth();
 * const { t, formatCurrency } = useLocalization({
 *   userPreferences: profile?.locale_preferences
 * });
 */
export function useLocalization(options?: UseLocalizationOptions): UseLocalizationReturn {
  const { t: i18nT, i18n } = useI18nTranslation(options?.ns);
  const userPrefs = options?.userPreferences;
  const deviceRegion = getDeviceRegion();

  const settings = useMemo<ResolvedLocaleSettings>(() => {
    return resolveLocalizationSettings({
      currentLanguage: i18n.resolvedLanguage ?? i18n.language,
      deviceRegion,
      userPreferences: userPrefs,
    });
  }, [deviceRegion, i18n.language, i18n.resolvedLanguage, userPrefs]);

  const handleChangeLanguage = useCallback(async (language: SupportedLanguage) => {
    await changeI18nLanguage(language);
  }, []);

  const boundFormatCurrency = useCallback(
    (amount: number, currencyOverride?: CurrencyCode) => {
      return formatCurrency(amount, currencyOverride || settings.currency, settings.locale);
    },
    [settings.currency, settings.locale]
  );

  const boundFormatCompactCurrency = useCallback(
    (amount: number, currencyOverride?: CurrencyCode) => {
      return formatCompactCurrency(amount, currencyOverride || settings.currency, settings.locale);
    },
    [settings.currency, settings.locale]
  );

  const boundFormatDate = useCallback(
    (date: Date | number | string, style?: FormatDateStyle) => {
      return formatDate(date, style, settings.locale);
    },
    [settings.locale]
  );

  const boundFormatTime = useCallback(
    (date: Date | number | string, style?: TimeStyle) => {
      return formatTime(date, style, settings.locale);
    },
    [settings.locale]
  );

  const boundFormatDateTime = useCallback(
    (date: Date | number | string, dateStyle?: FormatDateStyle, timeStyle?: TimeStyle) => {
      return formatDateTime(date, dateStyle, timeStyle, settings.locale);
    },
    [settings.locale]
  );

  const boundFormatRelativeTime = useCallback(
    (date: Date | number | string) => {
      return formatRelativeTime(date, settings.locale);
    },
    [settings.locale]
  );

  const boundFormatNumber = useCallback(
    (value: number, opts?: { minimumFractionDigits?: number; maximumFractionDigits?: number }) => {
      return formatNumber(value, opts, settings.locale);
    },
    [settings.locale]
  );

  const boundFormatPercent = useCallback(
    (value: number, decimals?: number) => {
      return formatPercent(value, decimals, settings.locale);
    },
    [settings.locale]
  );

  const boundFormatDuration = useCallback(
    (seconds: number) => {
      return formatDuration(seconds, settings.locale);
    },
    [settings.locale]
  );

  const boundGetCurrencySymbol = useCallback(
    (currencyCode?: CurrencyCode) => {
      return getCurrencySymbol(currencyCode || settings.currency);
    },
    [settings.currency]
  );

  const boundParseNumber = useCallback(
    (value: string) => {
      return parseLocalizedNumber(value, settings.locale);
    },
    [settings.locale]
  );

  return {
    t: i18nT,
    language: settings.language,
    currency: settings.currency,
    gameLanguage: settings.gameLanguage,
    locale: settings.locale,
    settings,
    changeLanguage: handleChangeLanguage,
    formatCurrency: boundFormatCurrency,
    formatCompactCurrency: boundFormatCompactCurrency,
    formatDate: boundFormatDate,
    formatTime: boundFormatTime,
    formatDateTime: boundFormatDateTime,
    formatRelativeTime: boundFormatRelativeTime,
    formatNumber: boundFormatNumber,
    formatPercent: boundFormatPercent,
    formatDuration: boundFormatDuration,
    getCurrencySymbol: boundGetCurrencySymbol,
    parseNumber: boundParseNumber,
    languageOptions: LANGUAGE_OPTIONS,
    currencyOptions: CURRENCY_OPTIONS,
    supportedLanguages: SUPPORTED_LANGUAGES,
  };
}
