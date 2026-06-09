/**
 * @fileoverview Design System V2 - Type Definitions
 * @module types
 */

// Form Types
export type ValidationRule = (value: any) => string | undefined;
export type FormState = Record<string, any>;
export type FormContextType = {
  values: FormState;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  setFieldValue: (field: string, value: any) => void;
  setFieldError: (field: string, error: string) => void;
  validateField: (field: string) => Promise<void>;
  submitForm: () => Promise<void>;
};
export type FieldError = string | undefined;

// Theme Types
export type ThemeToken = Record<string, any>;
export type ThemePreset = {
  id: string;
  name: string;
  description: string;
  tokens: Partial<ThemeToken>;
  isDark: boolean;
};
export type ColorHarmony = {
  complementary: string;
  triadic: string[];
  tetradic: string[];
  analogous: string[];
  splitComplementary: string[];
};
export type AccessibilityReport = {
  contrast: {
    textOnBackground: number;
    textOnPrimary: number;
    textOnSecondary: number;
    passes: 'AA' | 'AAA' | 'FAIL';
  };
  colorBlindSafe: boolean;
  recommendations: string[];
};

// Accessibility Types
export type AnnouncementPriority = 'low' | 'normal' | 'high' | 'urgent';
export type PolitenessLevel = 'polite' | 'assertive' | 'off';
export type WCAGLevel = 'AA' | 'AAA';
export type TextSize = 'normal' | 'large';
export type AccessibilityRole = string;
export type AccessibilityState = {
  disabled?: boolean;
  selected?: boolean;
  checked?: boolean | 'mixed';
  busy?: boolean;
  expanded?: boolean;
};

// Component Types
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'text' | 'danger';
export type ButtonSize = 'small' | 'medium' | 'large';
export type BadgeVariant = 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info';
export type ChipVariant = 'filled' | 'outlined';
export type ToastPosition = 'top' | 'bottom' | 'center';
export type ToastType = 'success' | 'error' | 'warning' | 'info';
