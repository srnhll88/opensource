/**
 * Auth Module Barrel Export
 *
 * Central export point for all auth-related functionality.
 */

// Context & Hooks - Primary exports
export {
  SupabaseAuthProvider,
  useSupabaseAuth,
  type UserProfile as SupabaseUserProfile,
} from './SupabaseAuthContext';

// Backward compatibility aliases
export { SupabaseAuthProvider as AuthProvider } from './SupabaseAuthContext';
export { useSupabaseAuth as useAuth } from './SupabaseAuthContext';

// Services
export { PasswordResetService } from './services/PasswordResetService';
export { EmailVerificationService } from './services/EmailVerificationService';
export { ProfileService } from './services/ProfileService';
export { SocialAuthService } from './services/SocialAuthService';

// Validators
export {
  validateEmail,
  validatePassword,
  validateStrongPassword,
  validateConfirmPassword,
  validateDisplayName,
  validatePhoneNumber,
  validateVerificationCode,
  validateCurrentPassword,
  validateNewPassword,
  checkPasswordStrength,
  getPasswordStrengthLabel,
  signInValidationSchema,
  signUpValidationSchema,
  forgotPasswordValidationSchema,
  changePasswordValidationSchema,
  updateProfileValidationSchema,
  createSignInSchema,
  createSignUpSchema,
  createForgotPasswordSchema,
  createResetPasswordSchema,
  createChangePasswordSchema,
  createUpdateProfileSchema,
} from './validators/authValidators';

// Error Handling
export {
  parseAuthError,
  getLocalizedErrorMessage,
  handleAuthError,
  isNetworkError,
  shouldRetry,
} from './utils/errorHandler';

// Helper Functions
export {
  maskEmail,
  getInitials,
  isValidEmail,
  getDisplayNameFromEmail,
  generateSessionId,
  isSessionExpired,
  debounce,
  delay,
  sanitizeInput,
  isDisposableEmail,
  saveLastEmail,
  getLastEmail,
  clearLastEmail,
  saveRememberMe,
  getRememberMe,
  calculateSessionExpiry,
  getSessionTimeRemaining,
  getDefaultAvatarUrl,
} from './utils/authHelpers';

// Types
export type {
  UserProfile,
  AuthUser,
  SignInCredentials,
  SignUpData,
  AuthError,
  AuthState,
  AuthSession,
  PasswordResetRequest,
  PasswordResetConfirmation,
  ChangePasswordRequest,
  UpdateProfileRequest,
  EmailUpdateRequest,
  BiometricAuthConfig,
  AuthEvent,
  SocialAuthProvider,
} from './types/auth.types';

export { AuthErrorCode, AuthActionType } from './types/auth.types';

export type {
  LocalePreferences,
  UserPreferences,
  UserSettings,
  UserStatistics,
  UserStatus,
  UserRole,
  UserActivity,
  CompleteUserData,
} from './types/user.types';

// Constants
export {
  STORAGE_KEYS,
  COLLECTIONS,
  SESSION_CONFIG,
  PASSWORD_REQUIREMENTS,
  EMAIL_CONFIG,
  RETRY_CONFIG,
  BIOMETRIC_CONFIG,
  AUTH_EVENTS,
  SOCIAL_PROVIDERS,
  AUTH_ROUTES,
  AUTH_TIMEOUTS,
} from './constants/authConstants';
