import { FeatureFlags } from './types';

export const DEFAULT_FLAGS: FeatureFlags = {
  enableBetaFeature: {
    defaultValue: false,
    description: 'Enables access to experimental beta features',
  },
  enableThemeCustomizer: {
    defaultValue: false,
    description: 'Enables custom theme settings panel',
  },
  syncIntervalMs: {
    defaultValue: 5000,
    description: 'Frequency of sync polling interval in milliseconds',
  },
  welcomeMessage: {
    defaultValue: 'Welcome to the local-first starter!',
    description: 'The banner greeting message shown on the home page',
  },
};
