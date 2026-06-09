/**
 * Profile Service
 *
 * Handles user profile operations using Supabase Auth and Database.
 *
 * @version 2.0.0 - Supabase Migration
 */

import { supabase } from '../../config/supabase';
import { handleAuthError } from '../utils/errorHandler';
import { nowUTC } from '../../localization';
import type {
  UpdateProfileRequest,
  EmailUpdateRequest,
  ChangePasswordRequest,
} from '../types/auth.types';

import { logger as baseLogger } from '../../shared/logger';

const logger = baseLogger.child('ProfileService');

/**
 * Profile Service Class
 */
class ProfileServiceClass {
  /**
   * Update user profile (display name, photo URL)
   */
  async updateProfile(request: UpdateProfileRequest, t?: (key: string) => string): Promise<void> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error(t?.('auth.errors.userNotFound') || 'No user signed in');
      }

      logger.info('Updating user profile', { uid: user.id });

      // Update Supabase Auth metadata
      const { error: authError } = await supabase.auth.updateUser({
        data: {
          display_name: request.displayName,
          photo_url: request.photoURL,
        },
      });

      if (authError) throw authError;

      // Update user_profiles table
      const updateData: Record<string, any> = {
        updated_at: nowUTC(),
      };

      if (request.displayName !== undefined) {
        updateData.display_name = request.displayName;
      }

      if (request.photoURL !== undefined) {
        updateData.photo_url = request.photoURL;
      }

      if (request.phoneNumber !== undefined) {
        updateData.phone_number = request.phoneNumber;
      }

      const { error: dbError } = await supabase
        .from('user_profiles')
        .update(updateData)
        .eq('id', user.id);

      if (dbError) throw dbError;

      logger.info('User profile updated successfully', { uid: user.id });
    } catch (error) {
      const authError = handleAuthError(error, 'Update profile', t);
      throw authError;
    }
  }

  /**
   * Update user email
   */
  async updateEmail(request: EmailUpdateRequest, t?: (key: string) => string): Promise<void> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error(t?.('auth.errors.userNotFound') || 'No user signed in');
      }

      logger.info('Updating user email', { uid: user.id });

      // Supabase requires verification for email changes
      const { error } = await supabase.auth.updateUser({
        email: request.newEmail,
      });

      if (error) throw error;

      // Update email in user_profiles table
      const { error: dbError } = await supabase
        .from('user_profiles')
        .update({
          email: request.newEmail,
          updated_at: nowUTC(),
        })
        .eq('id', user.id);

      if (dbError) throw dbError;

      logger.info('User email update initiated (verification required)', { uid: user.id });
    } catch (error) {
      const authError = handleAuthError(error, 'Update email', t);
      throw authError;
    }
  }

  /**
   * Change user password
   */
  async changePassword(request: ChangePasswordRequest, t?: (key: string) => string): Promise<void> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error(t?.('auth.errors.userNotFound') || 'No user signed in');
      }

      logger.info('Changing user password', { uid: user.id });

      // Supabase updateUser handles password changes
      const { error } = await supabase.auth.updateUser({
        password: request.newPassword,
      });

      if (error) throw error;

      logger.info('User password changed successfully', { uid: user.id });
    } catch (error) {
      const authError = handleAuthError(error, 'Change password', t);
      throw authError;
    }
  }

  /**
   * Delete user account
   */
  async deleteAccount(currentPassword: string, t?: (key: string) => string): Promise<void> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error(t?.('auth.errors.userNotFound') || 'No user signed in');
      }

      logger.info('Deleting user account', { uid: user.id });

      // Delete user_profiles record first
      const { error: dbError } = await supabase.from('user_profiles').delete().eq('id', user.id);

      if (dbError) {
        logger.error('Failed to delete user profile', { error: dbError });
      }

      // Note: Supabase requires admin/server-side deletion for the auth user
      // For client-side, we can only sign out after deleting profile data
      await supabase.auth.signOut();

      logger.info('User data deleted and signed out');
    } catch (error) {
      const authError = handleAuthError(error, 'Delete account', t);
      throw authError;
    }
  }

  /**
   * Get current user
   */
  async getCurrentUser() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user;
  }
}

/**
 * Singleton instance
 */
export const ProfileService = new ProfileServiceClass();
