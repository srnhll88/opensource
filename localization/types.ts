/**
 * Localization Types
 *
 * TypeScript types for the localization system
 *
 * @version 1.0.0
 */

import type { SupportedLanguageCode, TranslationNamespace } from './config';

export type SupportedLanguage = SupportedLanguageCode;
export type { TranslationNamespace };

// Supported currencies
export type CurrencyCode = 'TRY' | 'USD' | 'EUR' | 'GBP';

// User locale preferences (stored in user profile)
export interface UserLocalePreferences {
  // UI language override (null = use device default)
  language?: SupportedLanguage | null;

  // Currency override (null = use device region default)
  currency?: CurrencyCode | null;

  // Secondary language setting (null = same as UI language)
  gameLanguage?: SupportedLanguage | null;
}

// Device locale info (detected automatically)
export interface DeviceLocaleInfo {
  // Full locale string (e.g., "tr-TR", "en-US")
  locale: string;

  // Language code (e.g., "tr", "en")
  language: string;

  // Region/country code (e.g., "TR", "US")
  region: string;

  // Default currency for this region
  defaultCurrency: CurrencyCode;
}

// Resolved locale settings (combines active app language + user preferences)
export interface ResolvedLocaleSettings {
  // Active UI language
  language: SupportedLanguage;

  // Active currency code
  currency: CurrencyCode;

  // Active game language
  gameLanguage: SupportedLanguage;

  // Full locale for Intl formatting
  locale: string;

  // Whether settings are from user preference (true) or defaults (false)
  isCustomLanguage: boolean;
  isCustomCurrency: boolean;
  isCustomGameLanguage: boolean;
}

// Date format styles
export type DateStyle = 'short' | 'medium' | 'long' | 'full';

// Time format styles
export type TimeStyle = 'short' | 'medium';

// Number format options
export interface NumberFormatOptions {
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}

// Currency display options
export interface CurrencyDisplayOptions {
  // Show compact notation for large numbers (e.g., $1.2M)
  compact?: boolean;

  // Override currency code
  currencyCode?: CurrencyCode;

  // Override locale for formatting
  locale?: string;
}

// Language option for settings UI
export interface LanguageOption {
  code: SupportedLanguage;
  name: string; // Display name in that language
  nativeName: string; // Display name in native language
}

// Currency option for settings UI
export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  name: string;
}

// Available language options
export const LANGUAGE_OPTIONS = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
] as const satisfies readonly LanguageOption[];

// Available currency options
export const CURRENCY_OPTIONS = [
  { code: 'TRY', symbol: '₺', name: 'Turkish Lira' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
] as const satisfies readonly CurrencyOption[];
