/**
 * User Types
 *
 * User-related TypeScript interfaces and types
 *
 * @version 1.0.0
 */

import type { SupportedLanguage, CurrencyCode } from '../../localization';

/**
 * Locale Preferences
 * Controls language, currency, and game language settings
 */
export interface LocalePreferences {
  // UI language override (null/undefined = use device default)
  language?: SupportedLanguage | null;

  // Currency override (null/undefined = use device region default)
  currency?: CurrencyCode | null;

  // Secondary language setting (null/undefined = same as UI language)
  gameLanguage?: SupportedLanguage | null;
}

/**
 * User Preferences
 */
export interface UserPreferences {
  theme?: 'light' | 'dark' | 'auto';
  locale?: LocalePreferences;
  notifications?: {
    email: boolean;
    push: boolean;
    sms: boolean;
  };
  privacy?: {
    profileVisibility: 'public' | 'private' | 'friends';
    showEmail: boolean;
    showPhone: boolean;
  };
}

/**
 * User Settings
 */
export interface UserSettings {
  biometricAuth: boolean;
  rememberDevice: boolean;
  sessionTimeout: number; // in minutes
  twoFactorEnabled: boolean;
  emailNotifications: boolean;
  pushNotifications: boolean;
}

/**
 * User Activity
 */
export interface UserActivity {
  userId: string;
  action: string;
  timestamp: number;
  metadata?: Record<string, any>;
}

/**
 * User Statistics
 */
export interface UserStatistics {
  totalBooks?: number;
  totalNotes?: number;
  totalTasks?: number;
  joinDate: number;
  lastActiveDate: number;
  streakDays?: number;
}

/**
 * User Status
 */
export type UserStatus = 'active' | 'inactive' | 'suspended' | 'deleted';

/**
 * User Role
 */
export type UserRole = 'user' | 'premium' | 'admin';

/**
 * Complete User Data
 */
export interface CompleteUserData {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  phoneNumber?: string;
  emailVerified: boolean;
  createdAt: number;
  lastLoginAt: number;
  updatedAt?: number;
  status: UserStatus;
  role: UserRole;
  preferences?: UserPreferences;
  settings?: UserSettings;
  statistics?: UserStatistics;
}
