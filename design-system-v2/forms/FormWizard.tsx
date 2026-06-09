/**
 * Design System V2 - FormWizard (Compatibility Wrapper)
 *
 * @deprecated Prefer the canonical `FormWizard` exported from `design-system-v2/forms`.
 * This file exists only for direct-path legacy imports.
 */

import { logger } from '../../shared/logger';

const log = logger.child('FormWizard');

import React, { useEffect } from 'react';
import {
  LegacyFormWizard,
  type LegacyFormWizardProps,
  type LegacyWizardStep,
} from './legacy/LegacyFormWizard';

let hasWarnedLegacyFormWizardPath = false;

export type WizardStep = LegacyWizardStep;
export type FormWizardProps = LegacyFormWizardProps;

export const FormWizard: React.FC<FormWizardProps> = (props) => {
  useEffect(() => {
    if (__DEV__ && !hasWarnedLegacyFormWizardPath) {
      hasWarnedLegacyFormWizardPath = true;
      // eslint-disable-next-line no-console
      log.warn(
        '[design-system-v2] forms/FormWizard is legacy. Use the canonical FormWizard from forms/index.'
      );
    }
  }, []);

  return <LegacyFormWizard {...props} />;
};

export default FormWizard;
