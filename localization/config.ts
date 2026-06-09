import { logger } from '../shared/logger';

const log = logger.child('config');

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';

import { I18nManager } from 'react-native';

// Import translations
import enCommon from './translations/en/common.json';
import enNotifications from './translations/en/notifications.json';
import trCommon from './translations/tr/common.json';
import trNotifications from './translations/tr/notifications.json';
import esCommon from './translations/es/common.json';
import esNotifications from './translations/es/notifications.json';
import arCommon from './translations/ar/common.json';
import arNotifications from './translations/ar/notifications.json';
import frCommon from './translations/fr/common.json';
import frNotifications from './translations/fr/notifications.json';
import deCommon from './translations/de/common.json';
import deNotifications from './translations/de/notifications.json';

export const SUPPORTED_LANGUAGES = ['en', 'tr', 'es', 'ar', 'fr', 'de'] as const;
export type SupportedLanguageCode = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LOCALE_BY_LANGUAGE: Record<SupportedLanguageCode, string> = {
  en: 'en-US',
  tr: 'tr-TR',
  es: 'es-ES',
  ar: 'ar-EG',
  fr: 'fr-FR',
  de: 'de-DE',
};

type DeviceLocale = {
  languageTag?: string;
  languageCode?: string;
  regionCode?: string;
};

let cachedLocale: DeviceLocale | null = null;

const normalizeLocaleField = (value: string | null | undefined): string | undefined => {
  const normalized = typeof value === 'string' ? value.trim() : '';
  return normalized.length > 0 ? normalized : undefined;
};

const canonicalizeLocale = (value: string | null | undefined): string | undefined => {
  const normalized = normalizeLocaleField(value);
  if (!normalized) {
    return undefined;
  }

  try {
    return (Intl as any).getCanonicalLocales(normalized)[0];
  } catch {
    return normalized;
  }
};

const normalizeRegionCode = (value: string | null | undefined): string | undefined => {
  const normalized = normalizeLocaleField(value)?.toUpperCase();
  return normalized && /^[A-Z]{2}$/.test(normalized) ? normalized : undefined;
};

export const normalizeLanguageCode = (value: string | null | undefined): SupportedLanguageCode => {
  const normalized = normalizeLocaleField(value)?.toLowerCase();
  const languageCode = normalized?.split(/[-_]/)[0];

  return SUPPORTED_LANGUAGES.includes(languageCode as SupportedLanguageCode)
    ? (languageCode as SupportedLanguageCode)
    : 'en';
};

export const resolveLocaleForLanguage = (
  language: string | null | undefined,
  regionCode?: string | null | undefined
): string => {
  const normalizedLanguage = normalizeLanguageCode(language);
  const normalizedRegion = normalizeRegionCode(regionCode);

  if (normalizedRegion) {
    const locale = canonicalizeLocale(`${normalizedLanguage}-${normalizedRegion}`);
    if (locale) {
      return locale;
    }
  }

  return DEFAULT_LOCALE_BY_LANGUAGE[normalizedLanguage];
};

const getDefaultLocale = (): DeviceLocale => ({
  languageTag: DEFAULT_LOCALE_BY_LANGUAGE.en,
  languageCode: 'en',
  regionCode: 'US',
});

const getFirstLocale = (): DeviceLocale => {
  if (cachedLocale) {
    return cachedLocale;
  }

  try {
    const locales = getLocales();
    const firstLocale = locales && locales.length > 0 ? locales[0] : null;

    cachedLocale = firstLocale
      ? {
          languageTag: canonicalizeLocale(firstLocale.languageTag),
          languageCode: normalizeLocaleField(firstLocale.languageCode)?.toLowerCase(),
          regionCode: normalizeRegionCode(firstLocale.regionCode),
        }
      : getDefaultLocale();
  } catch (error) {
    log.warn('[i18n] Failed to get device locale:', error);
    cachedLocale = getDefaultLocale();
  }

  return cachedLocale ?? getDefaultLocale();
};

const getDeviceLanguage = (): SupportedLanguageCode => {
  const locale = getFirstLocale();
  return normalizeLanguageCode(locale.languageCode ?? locale.languageTag);
};

export const getDeviceRegion = (): string => {
  const locale = getFirstLocale();
  return normalizeRegionCode(locale.regionCode) ?? 'US';
};

export const getDeviceLocale = (): string => {
  const locale = getFirstLocale();
  return locale.languageTag ?? resolveLocaleForLanguage(getDeviceLanguage(), getDeviceRegion());
};

export const getDeviceTimeZone = (): string => {
  try {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone?.trim();
    return timezone || 'UTC';
  } catch (error) {
    log.warn('[i18n] Failed to get device timezone:', error);
    return 'UTC';
  }
};

const mergeTranslationTree = <T>(base: T, overrides: unknown): T => {
  if (Array.isArray(base)) {
    return (Array.isArray(overrides) ? overrides : [...base]) as T;
  }

  if (base && typeof base === 'object') {
    const baseEntries = base as Record<string, unknown>;
    const overrideEntries =
      overrides && typeof overrides === 'object' ? (overrides as Record<string, unknown>) : {};
    const merged: Record<string, unknown> = { ...baseEntries };

    for (const key of Object.keys(overrideEntries)) {
      const overrideValue = overrideEntries[key];
      const baseValue = baseEntries[key];

      merged[key] =
        baseValue === undefined ? overrideValue : mergeTranslationTree(baseValue, overrideValue);
    }

    return merged as T;
  }

  return (overrides === undefined ? base : overrides) as T;
};

const enResources = {
  common: enCommon,
  notifications: enNotifications,
} as const;

const trResourceOverrides = {
  common: trCommon,
  notifications: trNotifications,
} as const;

const esResourceOverrides = {
  common: esCommon,
  notifications: esNotifications,
} as const;

const arResourceOverrides = {
  common: arCommon,
  notifications: arNotifications,
} as const;

const frResourceOverrides = {
  common: frCommon,
  notifications: frNotifications,
} as const;

const deResourceOverrides = {
  common: deCommon,
  notifications: deNotifications,
} as const;

export const RAW_TRANSLATION_RESOURCES = {
  en: enResources,
  tr: trResourceOverrides,
  es: esResourceOverrides,
  ar: arResourceOverrides,
  fr: frResourceOverrides,
  de: deResourceOverrides,
} as const;

export const TRANSLATION_RESOURCES = {
  en: enResources,
  tr: mergeTranslationTree(enResources, trResourceOverrides),
  es: mergeTranslationTree(enResources, esResourceOverrides),
  ar: mergeTranslationTree(enResources, arResourceOverrides),
  fr: mergeTranslationTree(enResources, frResourceOverrides),
  de: mergeTranslationTree(enResources, deResourceOverrides),
} as const;

export type TranslationNamespace = keyof typeof enResources;

export const TRANSLATION_NAMESPACES = Object.keys(enResources) as TranslationNamespace[];

export const isRtlLanguage = (lang: string): boolean => {
  return lang === 'ar';
};

const detectedLanguage = getDeviceLanguage();

// Apply RTL configuration immediately on boot based on detected language
const isRtlOnBoot = isRtlLanguage(detectedLanguage);
if (I18nManager.isRTL !== isRtlOnBoot) {
  I18nManager.allowRTL(isRtlOnBoot);
  I18nManager.forceRTL(isRtlOnBoot);
}

i18n.use(initReactI18next).init({
  resources: TRANSLATION_RESOURCES,
  lng: detectedLanguage,
  fallbackLng: 'en',
  supportedLngs: [...SUPPORTED_LANGUAGES],
  nonExplicitSupportedLngs: true,
  load: 'languageOnly',
  ns: [...TRANSLATION_NAMESPACES],
  defaultNS: 'common',
  fallbackNS: 'common',
  compatibilityJSON: 'v3',
  returnNull: false,
  returnEmptyString: false,
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export const changeLanguage = async (language: SupportedLanguageCode): Promise<void> => {
  const nextLanguage = normalizeLanguageCode(language);
  const currentLanguage = getCurrentLanguage();

  if (currentLanguage === nextLanguage) {
    return;
  }

  const wasRtl = isRtlLanguage(currentLanguage);
  const isRtl = isRtlLanguage(nextLanguage);

  await i18n.changeLanguage(nextLanguage);

  if (wasRtl !== isRtl) {
    I18nManager.allowRTL(isRtl);
    I18nManager.forceRTL(isRtl);
    log.info(
      `[i18n] Layout direction changed. Force RTL: ${isRtl}. App restart required on native devices.`
    );
  }
};

export const getCurrentLanguage = (): SupportedLanguageCode => {
  return normalizeLanguageCode(i18n.resolvedLanguage ?? i18n.language);
};

export const getCurrentLocale = (): string => {
  return resolveLocaleForLanguage(getCurrentLanguage(), getDeviceRegion());
};

export default i18n;
