/**
 * Email Verification Service
 *
 * Handles email verification functionality using Supabase Auth.
 *
 * Note: Supabase handles email verification differently than Firebase.
 * - Verification emails are sent automatically on signup (configurable in Supabase dashboard)
 * - Use supabase.auth.resend() to resend verification emails
 *
 * @version 2.0.0 - Supabase Migration
 */

import { supabase } from '../../config/supabase';
import { handleAuthError } from '../utils/errorHandler';
import { maskEmail } from '../utils/authHelpers';

import { logger as baseLogger } from '../../shared/logger';

const logger = baseLogger.child('EmailVerification');

/**
 * Email Verification Service Class
 */
class EmailVerificationServiceClass {
  /**
   * Resend verification email to current user
   */
  async sendVerificationEmail(emailOverride?: string, t?: (key: string) => string): Promise<void> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const targetEmail = emailOverride ?? user?.email;

      if (!targetEmail) {
        throw new Error(t?.('auth.errors.userNotFound') || 'No user signed in');
      }

      if (user?.email_confirmed_at) {
        logger.info('Email already verified', { uid: user.id });
        return;
      }

      logger.info('Resending email verification', { uid: user?.id, email: maskEmail(targetEmail) });

      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
      });

      if (error) throw error;

      logger.info('Email verification sent successfully', { uid: user?.id });
    } catch (error) {
      const authError = handleAuthError(error, 'Send email verification', t);
      throw authError;
    }
  }

  /**
   * Check if email is verified
   */
  async isEmailVerified(): Promise<boolean> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return false;
      }

      return !!user.email_confirmed_at;
    } catch (error) {
      logger.error('Failed to check email verification status', { error });
      return false;
    }
  }

  /**
   * Wait for email verification (polling)
   * Useful for verification screens
   */
  async waitForVerification(
    options: {
      intervalMs?: number;
      maxAttempts?: number;
      onCheck?: (verified: boolean, attempts: number) => void;
    } = {}
  ): Promise<boolean> {
    const { intervalMs = 3000, maxAttempts = 60, onCheck } = options;

    let attempts = 0;

    return new Promise((resolve) => {
      const checkInterval = setInterval(async () => {
        attempts++;

        try {
          // Refresh session to get latest user data
          await supabase.auth.refreshSession();
          const verified = await this.isEmailVerified();

          onCheck?.(verified, attempts);

          if (verified) {
            clearInterval(checkInterval);
            logger.info('Email verification detected');
            resolve(true);
          } else if (attempts >= maxAttempts) {
            clearInterval(checkInterval);
            logger.info('Email verification polling timed out');
            resolve(false);
          }
        } catch (error) {
          logger.error('Error checking verification status', { error });
        }
      }, intervalMs);
    });
  }
}

/**
 * Singleton instance
 */
export const EmailVerificationService = new EmailVerificationServiceClass();
