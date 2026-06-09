/**
 * Auth Helper Functions
 *
 * Utility functions for authentication operations
 *
 * @version 1.0.0
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants/authConstants';

import { logger as baseLogger } from '../../shared/logger';

const logger = baseLogger.child('AuthHelper');

/**
 * Save last used email
 */
export async function saveLastEmail(email: string): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.LAST_EMAIL, email);
  } catch (error) {
    logger.error('Failed to save last email', { error });
  }
}

/**
 * Get last used email
 */
export async function getLastEmail(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(STORAGE_KEYS.LAST_EMAIL);
  } catch (error) {
    logger.error('Failed to get last email', { error });
    return null;
  }
}

/**
 * Clear last used email
 */
export async function clearLastEmail(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.LAST_EMAIL);
  } catch (error) {
    logger.error('Failed to clear last email', { error });
  }
}

/**
 * Save remember me preference
 */
export async function saveRememberMe(remember: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.REMEMBER_ME, remember.toString());
  } catch (error) {
    logger.error('Failed to save remember me', { error });
  }
}

/**
 * Get remember me preference
 */
export async function getRememberMe(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(STORAGE_KEYS.REMEMBER_ME);
    return value === 'true';
  } catch (error) {
    logger.error('Failed to get remember me', { error });
    return false;
  }
}

/**
 * Format display name from email
 */
export function getDisplayNameFromEmail(email: string): string {
  const username = email.split('@')[0] ?? '';
  // Capitalize first letter and replace dots/underscores with spaces
  return username
    .replace(/[._]/g, ' ')
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Mask email for display (privacy)
 */
export function maskEmail(email: string): string {
  const [username, domain] = email.split('@');
  if (!username || !domain) return email;

  const visibleChars = Math.min(3, Math.floor(username.length / 2));
  const maskedUsername =
    username.substring(0, visibleChars) + '*'.repeat(username.length - visibleChars);

  return `${maskedUsername}@${domain}`;
}

/**
 * Generate initials from display name
 */
export function getInitials(displayName: string): string {
  if (!displayName) return '?';

  const parts = displayName.trim().split(/\s+/);
  if (parts.length === 1) {
    return (parts[0] ?? '').charAt(0).toUpperCase();
  }

  const first = parts[0] ?? '';
  const last = parts[parts.length - 1] ?? '';
  return (first.charAt(0) + last.charAt(0)).toUpperCase();
}

/**
 * Validate email format (basic)
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Generate a secure random session ID
 */
export function generateSessionId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  return `${timestamp}-${randomPart}`;
}

/**
 * Calculate session expiry time
 */
export function calculateSessionExpiry(timeoutMinutes: number): number {
  return Date.now() + timeoutMinutes * 60 * 1000;
}

/**
 * Check if session is expired
 */
export function isSessionExpired(expiryTimestamp: number): boolean {
  return Date.now() >= expiryTimestamp;
}

/**
 * Format time remaining until session expiry
 */
export function getSessionTimeRemaining(expiryTimestamp: number): {
  minutes: number;
  seconds: number;
  total: number;
} {
  const total = Math.max(0, expiryTimestamp - Date.now());
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);

  return { minutes, seconds, total };
}

/**
 * Sanitize user input to prevent XSS
 */
export function sanitizeInput(input: string): string {
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove < and >
    .substring(0, 1000); // Limit length
}

/**
 * Generate a default avatar URL based on user initials
 */
export function getDefaultAvatarUrl(displayName: string): string {
  const initials = getInitials(displayName);
  // Using a free avatar service
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&size=200&background=random`;
}

/**
 * Check if user is using a disposable email domain
 */
export function isDisposableEmail(email: string): boolean {
  const disposableDomains = [
    'tempmail.com',
    'throwaway.email',
    '10minutemail.com',
    'guerrillamail.com',
    'mailinator.com',
  ];

  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain) return false;
  return disposableDomains.includes(domain);
}

/**
 * Delay helper for retry logic
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Debounce function for input validation
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };

    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(later, wait);
  };
}
