import { useCallback } from 'react';
import { useTranslation as useI18nTranslation } from 'react-i18next';

import { changeLanguage as changeAppLanguage, getCurrentLanguage } from '../config';
import type { SupportedLanguage, TranslationNamespace } from '../types';

interface UseTranslationOptions {
  ns?: TranslationNamespace | TranslationNamespace[];
}

export function useTranslation(options?: UseTranslationOptions) {
  const { t } = useI18nTranslation(options?.ns);

  const changeLanguage = useCallback((language: SupportedLanguage) => {
    return changeAppLanguage(language);
  }, []);

  return {
    t,
    language: getCurrentLanguage(),
    changeLanguage,
  };
}
