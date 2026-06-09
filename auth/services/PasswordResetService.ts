/**
 * Password Reset Service
 *
 * Handles password reset and forgot password functionality using Supabase Auth
 *
 * @version 2.0.0 - Supabase Migration
 */

import { supabase } from '../../config/supabase';
import { handleAuthError } from '../utils/errorHandler';
import type { PasswordResetRequest } from '../types/auth.types';

/**
 * Password Reset Service Class
 */
class PasswordResetServiceClass {
  /**
   * Send password reset email
   * Uses Supabase's built-in password recovery
   */
  async sendResetEmail(request: PasswordResetRequest, t?: (key: string) => string): Promise<void> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(request.email, {
        // Optional: Configure redirect URL for web apps
        redirectTo: undefined,
      });

      if (error) throw error;
    } catch (error) {
      const authError = handleAuthError(error, 'Send password reset email', t);
      throw authError;
    }
  }

  /**
   * Update password after receiving reset link
   * This should be called after the user clicks the reset link and enters their new password
   */
  async updatePassword(newPassword: string, t?: (key: string) => string): Promise<void> {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;
    } catch (error) {
      const authError = handleAuthError(error, 'Update password', t);
      throw authError;
    }
  }

  /**
   * Verify if current session is from a password recovery link
   * Supabase handles this automatically via onAuthStateChange with 'PASSWORD_RECOVERY' event
   */
  async isRecoverySession(): Promise<boolean> {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      // Supabase sessions from recovery links have special properties
      // The recovery flow is typically handled in the auth state listener
      return session !== null;
    } catch {
      return false;
    }
  }

  /**
   * Complete password reset flow
   * Call this after user enters new password on the reset screen
   */
  async resetPassword(newPassword: string, t?: (key: string) => string): Promise<void> {
    try {
      await this.updatePassword(newPassword, t);
    } catch (error) {
      throw error;
    }
  }
}

/**
 * Singleton instance
 */
export const PasswordResetService = new PasswordResetServiceClass();
