// audit-ignore PERF-IMPORT-001: heavy dependency is owned by the isolated integration surface.
/**
 * Auth Types
 *
 * Centralized TypeScript types for authentication system
 * Uses Supabase Auth types
 *
 * @version 2.0.0 - Supabase Migration
 */

import type { User } from '@supabase/supabase-js';

/**
 * User Profile Interface
 * Maps to user_profiles table in PostgreSQL
 */
export interface UserProfile {
  id: string; // Supabase user ID (UUID)
  email: string;
  display_name?: string;
  photo_url?: string;
  phone_number?: string;
  email_verified?: boolean;
  created_at: string;
  last_login_at: string;
  updated_at?: string;
}

/**
 * Auth User (combines Supabase user with profile)
 */
export interface AuthUser {
  supabaseUser: User;
  profile: UserProfile;
}

/**
 * Sign In Credentials
 */
export interface SignInCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

/**
 * Sign Up Data
 */
export interface SignUpData {
  email: string;
  password: string;
  displayName?: string;
  phoneNumber?: string;
}

/**
 * Social Auth Provider Types
 */
export type SocialAuthProvider = 'google' | 'apple' | 'facebook';

/**
 * Password Reset Request
 */
export interface PasswordResetRequest {
  email: string;
}

/**
 * Password Reset Confirmation
 */
export interface PasswordResetConfirmation {
  code: string;
  newPassword: string;
}

/**
 * Change Password Request
 */
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/**
 * Update Profile Request
 */
export interface UpdateProfileRequest {
  displayName?: string;
  photoURL?: string;
  phoneNumber?: string;
}

/**
 * Email Update Request
 */
export interface EmailUpdateRequest {
  newEmail: string;
  password: string; // Re-auth required
}

/**
 * Biometric Auth Config
 */
export interface BiometricAuthConfig {
  enabled: boolean;
  type?: 'fingerprint' | 'face' | 'iris';
  fallbackToPassword: boolean;
}

/**
 * Auth Session Info
 */
export interface AuthSession {
  userId: string;
  sessionId: string;
  createdAt: number;
  expiresAt: number;
  deviceInfo?: {
    platform: string;
    deviceId?: string;
    deviceName?: string;
  };
}

/**
 * Auth Error Codes
 */
export enum AuthErrorCode {
  // Sign In Errors
  INVALID_EMAIL = 'auth/invalid-email',
  USER_DISABLED = 'auth/user-disabled',
  USER_NOT_FOUND = 'auth/user-not-found',
  WRONG_PASSWORD = 'auth/wrong-password',
  INVALID_CREDENTIAL = 'auth/invalid-credential',

  // Sign Up Errors
  EMAIL_ALREADY_IN_USE = 'auth/email-already-in-use',
  WEAK_PASSWORD = 'auth/weak-password',
  OPERATION_NOT_ALLOWED = 'auth/operation-not-allowed',

  // Email Verification
  EMAIL_NOT_VERIFIED = 'auth/email-not-verified',
  TOO_MANY_REQUESTS = 'auth/too-many-requests',

  // Password Reset
  EXPIRED_ACTION_CODE = 'auth/expired-action-code',
  INVALID_ACTION_CODE = 'auth/invalid-action-code',

  // Token Errors
  TOKEN_EXPIRED = 'auth/id-token-expired',
  TOKEN_REVOKED = 'auth/id-token-revoked',

  // Network Errors
  NETWORK_REQUEST_FAILED = 'auth/network-request-failed',
  TIMEOUT = 'auth/timeout',

  // Biometric Errors
  BIOMETRIC_NOT_AVAILABLE = 'auth/biometric-not-available',
  BIOMETRIC_NOT_ENROLLED = 'auth/biometric-not-enrolled',
  BIOMETRIC_FAILED = 'auth/biometric-failed',

  // General
  UNKNOWN = 'auth/unknown',
  REQUIRES_RECENT_LOGIN = 'auth/requires-recent-login',
}

/**
 * Auth Error
 */
export interface AuthError {
  code: AuthErrorCode | string;
  message: string;
  originalError?: any;
}

/**
 * Auth State
 */
export type AuthState = 'initializing' | 'authenticated' | 'unauthenticated' | 'email-not-verified';

/**
 * Auth Action Types
 */
export enum AuthActionType {
  SIGN_IN = 'SIGN_IN',
  SIGN_UP = 'SIGN_UP',
  SIGN_OUT = 'SIGN_OUT',
  PASSWORD_RESET = 'PASSWORD_RESET',
  EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
  PROFILE_UPDATE = 'PROFILE_UPDATE',
  EMAIL_UPDATE = 'EMAIL_UPDATE',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  ACCOUNT_DELETE = 'ACCOUNT_DELETE',
  BIOMETRIC_ENABLE = 'BIOMETRIC_ENABLE',
  BIOMETRIC_DISABLE = 'BIOMETRIC_DISABLE',
}

/**
 * Auth Event
 */
export interface AuthEvent {
  type: AuthActionType;
  timestamp: number;
  userId?: string;
  metadata?: Record<string, any>;
}
