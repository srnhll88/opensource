/**
 * Auth Constants
 *
 * Centralized constants for authentication system
 *
 * @version 1.0.0
 */

/**
 * Storage Keys
 */
export const STORAGE_KEYS = {
  USER_PROFILE: '@user_profile',
  AUTH_TOKEN: '@auth_token',
  REFRESH_TOKEN: '@refresh_token',
  BIOMETRIC_ENABLED: '@biometric_enabled',
  REMEMBER_ME: '@remember_me',
  LAST_EMAIL: '@last_email',
  SESSION_ID: '@session_id',
} as const;

/**
 * Database Tables
 */
export const COLLECTIONS = {
  USERS: 'users',
  USER_PROFILES: 'user_profiles',
  USER_SESSIONS: 'user_sessions',
  USER_ACTIVITIES: 'user_activities',
} as const;

/**
 * Session Configuration
 */
export const SESSION_CONFIG = {
  DEFAULT_TIMEOUT: 30, // minutes
  MAX_TIMEOUT: 120, // minutes
  INACTIVITY_WARNING: 5, // minutes before timeout
  AUTO_REFRESH_INTERVAL: 10, // minutes
} as const;

/**
 * Password Requirements
 */
export const PASSWORD_REQUIREMENTS = {
  MIN_LENGTH: 8,
  MAX_LENGTH: 128,
  REQUIRE_UPPERCASE: true,
  REQUIRE_LOWERCASE: true,
  REQUIRE_NUMBER: true,
  REQUIRE_SPECIAL_CHAR: true,
  SPECIAL_CHARS: '!@#$%^&*()_+-=[]{}|;:,.<>?',
} as const;

/**
 * Email Configuration
 */
export const EMAIL_CONFIG = {
  VERIFICATION_TIMEOUT: 24, // hours
  RESET_CODE_TIMEOUT: 1, // hour
  MAX_RESEND_ATTEMPTS: 3,
  RESEND_COOLDOWN: 60, // seconds
} as const;

/**
 * Auth Retry Configuration
 */
export const RETRY_CONFIG = {
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000, // ms
  BACKOFF_MULTIPLIER: 2,
} as const;

/**
 * Biometric Configuration
 */
export const BIOMETRIC_CONFIG = {
  MAX_ATTEMPTS: 3,
  LOCKOUT_DURATION: 300, // seconds (5 minutes)
  PROMPT_TITLE: 'Authenticate',
  PROMPT_SUBTITLE: 'Use biometric authentication to continue',
  CANCEL_BUTTON: 'Use Password',
} as const;

/**
 * Social Auth Providers
 */
export const SOCIAL_PROVIDERS = {
  GOOGLE: 'google',
  APPLE: 'apple',
  FACEBOOK: 'facebook',
} as const;

/**
 * Auth Routes (for navigation)
 */
export const AUTH_ROUTES = {
  LOGIN: 'Login',
  SIGNUP: 'Signup',
  FORGOT_PASSWORD: 'ForgotPassword',
  RESET_PASSWORD: 'ResetPassword',
  EMAIL_VERIFICATION: 'EmailVerification',
  PROFILE: 'Profile',
  EDIT_PROFILE: 'EditProfile',
  CHANGE_PASSWORD: 'ChangePassword',
  ACCOUNT_SETTINGS: 'AccountSettings',
} as const;

/**
 * Auth Events for Analytics
 */
export const AUTH_EVENTS = {
  SIGN_IN_SUCCESS: 'sign_in_success',
  SIGN_IN_FAILURE: 'sign_in_failure',
  SIGN_UP_SUCCESS: 'sign_up_success',
  SIGN_UP_FAILURE: 'sign_up_failure',
  SIGN_OUT: 'sign_out',
  PASSWORD_RESET_REQUEST: 'password_reset_request',
  PASSWORD_RESET_SUCCESS: 'password_reset_success',
  EMAIL_VERIFICATION_SENT: 'email_verification_sent',
  EMAIL_VERIFIED: 'email_verified',
  BIOMETRIC_ENABLED: 'biometric_enabled',
  BIOMETRIC_DISABLED: 'biometric_disabled',
  PROFILE_UPDATED: 'profile_updated',
  PASSWORD_CHANGED: 'password_changed',
  ACCOUNT_DELETED: 'account_deleted',
} as const;

/**
 * Error Retry Delays (exponential backoff)
 */
export const ERROR_RETRY_DELAYS = [1000, 2000, 4000, 8000, 16000]; // ms

/**
 * Default User Avatar
 */
export const DEFAULT_AVATAR_URL = 'https://via.placeholder.com/150';

/**
 * Auth Timeouts
 */
export const AUTH_TIMEOUTS = {
  SIGN_IN: 30000, // 30 seconds
  SIGN_UP: 30000,
  PASSWORD_RESET: 30000,
  EMAIL_VERIFICATION: 30000,
  PROFILE_UPDATE: 20000,
  TOKEN_REFRESH: 10000,
} as const;
