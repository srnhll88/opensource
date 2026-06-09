import { useCallback } from 'react';
import { useTranslation as useI18nTranslation } from 'react-i18next';

import { changeLanguage as changeAppLanguage, getCurrentLanguage } from '../config';
import type { SupportedLanguage } from '../types';

/**
 * Hook for component-specific translations
 * Usage: const alertT = useComponentTranslation('alert');
 *        alertT.ct('title') // returns translation for 'components.alert.title'
 */
export function useComponentTranslation(componentName: string) {
  const { t } = useI18nTranslation();

  const ct = useCallback(
    (key: string) => {
      return t(`components.${componentName}.${key}`);
    },
    [componentName, t]
  );

  const changeLanguage = useCallback((language: SupportedLanguage) => {
    return changeAppLanguage(language);
  }, []);

  return {
    ct,
    t,
    language: getCurrentLanguage(),
    changeLanguage,
  };
}
