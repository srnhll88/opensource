import enCommon from '../../localization/translations/en/common.json';
import enNotifications from '../../localization/translations/en/notifications.json';
import trCommon from '../../localization/translations/tr/common.json';
import trNotifications from '../../localization/translations/tr/notifications.json';
import esCommon from '../../localization/translations/es/common.json';
import esNotifications from '../../localization/translations/es/notifications.json';
import arCommon from '../../localization/translations/ar/common.json';
import arNotifications from '../../localization/translations/ar/notifications.json';
import frCommon from '../../localization/translations/fr/common.json';
import frNotifications from '../../localization/translations/fr/notifications.json';
import deCommon from '../../localization/translations/de/common.json';
import deNotifications from '../../localization/translations/de/notifications.json';

import { isRtlLanguage } from '../../localization/config';

describe('Localization Completeness & Key Parity', () => {
  const getKeysRecursive = (obj: any, prefix = ''): string[] => {
    let keys: string[] = [];
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      const fullKey = prefix ? `${prefix}.${key}` : key;
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        keys = keys.concat(getKeysRecursive(val, fullKey));
      } else {
        keys.push(fullKey);
      }
    }
    return keys;
  };

  const compareLocales = (base: any, target: any, label: string) => {
    const baseKeys = getKeysRecursive(base);
    const targetKeys = getKeysRecursive(target);

    const missingKeys = baseKeys.filter((k) => !targetKeys.includes(k));
    const extraKeys = targetKeys.filter((k) => !baseKeys.includes(k));

    expect({ label, missingKeys }).toEqual({ label, missingKeys: [] });
    expect({ label, extraKeys }).toEqual({ label, extraKeys: [] });
  };

  it('should have 100% key parity for common.json across all languages', () => {
    compareLocales(enCommon, trCommon, 'tr/common');
    compareLocales(enCommon, esCommon, 'es/common');
    compareLocales(enCommon, arCommon, 'ar/common');
    compareLocales(enCommon, frCommon, 'fr/common');
    compareLocales(enCommon, deCommon, 'de/common');
  });

  it('should have 100% key parity for notifications.json across all languages', () => {
    compareLocales(enNotifications, trNotifications, 'tr/notifications');
    compareLocales(enNotifications, esNotifications, 'es/notifications');
    compareLocales(enNotifications, arNotifications, 'ar/notifications');
    compareLocales(enNotifications, frNotifications, 'fr/notifications');
    compareLocales(enNotifications, deNotifications, 'de/notifications');
  });

  describe('isRtlLanguage', () => {
    it('should correctly classify Arabic as RTL', () => {
      expect(isRtlLanguage('ar')).toBe(true);
    });

    it('should correctly classify English, Turkish, Spanish, French, and German as non-RTL', () => {
      expect(isRtlLanguage('en')).toBe(false);
      expect(isRtlLanguage('tr')).toBe(false);
      expect(isRtlLanguage('es')).toBe(false);
      expect(isRtlLanguage('fr')).toBe(false);
      expect(isRtlLanguage('de')).toBe(false);
    });
  });
});
