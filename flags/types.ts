export interface FlagDefinition<T = boolean | string | number> {
  defaultValue: T;
  description: string;
}

export interface FeatureFlags {
  enableBetaFeature: FlagDefinition<boolean>;
  enableThemeCustomizer: FlagDefinition<boolean>;
  syncIntervalMs: FlagDefinition<number>;
  welcomeMessage: FlagDefinition<string>;
}

export type FlagKey = keyof FeatureFlags;
export type FlagValue<K extends FlagKey> = FeatureFlags[K]['defaultValue'];
