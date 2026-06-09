/**
 * Social Auth Service
 *
 * Handles social authentication with Google, Apple, and Facebook using Supabase OAuth
 *
 * NOTE: This requires configuring OAuth providers in Supabase Dashboard:
 * - Project Settings > Auth > Providers
 * - Enable Google, Apple, Facebook as needed
 * - Configure OAuth credentials for each provider
 *
 * @version 2.0.0 - Supabase Migration
 */

import { supabase } from '../../config/supabase';
import { handleAuthError } from '../utils/errorHandler';
import type { SocialAuthProvider } from '../types/auth.types';

import { logger as baseLogger } from '../../shared/logger';

const logger = baseLogger.child('SocialAuth');

/**
 * Social Auth Service Class
 */
class SocialAuthServiceClass {
  /**
   * Sign in with Google
   * Uses Supabase OAuth with Google provider
   */
  async signInWithGoogle(t?: (key: string) => string): Promise<void> {
    try {
      logger.info('Signing in with Google');

      // For React Native, you'll need to use expo-auth-session or
      // @react-native-google-signin/google-signin with Supabase
      // This requires additional setup:
      //
      // 1. Using expo-auth-session:
      // const redirectUri = makeRedirectUri();
      // const { data, error } = await supabase.auth.signInWithOAuth({
      //   provider: 'google',
      //   options: {
      //     redirectTo: redirectUri,
      //   },
      // });
      //
      // 2. Using @react-native-google-signin/google-signin:
      // const { idToken } = await GoogleSignin.signIn();
      // const { data, error } = await supabase.auth.signInWithIdToken({
      //   provider: 'google',
      //   token: idToken,
      // });

      logger.warn('Google Sign-In not fully implemented. Configure OAuth in Supabase Dashboard.');
      throw new Error(
        t?.('auth.social.error') ||
          'Google Sign-In is not configured. Please enable OAuth in Supabase Dashboard.'
      );
    } catch (error) {
      const authError = handleAuthError(error, 'Sign in with Google', t);
      throw authError;
    }
  }

  /**
   * Sign in with Apple
   * Uses Supabase OAuth with Apple provider
   */
  async signInWithApple(t?: (key: string) => string): Promise<void> {
    try {
      logger.info('Signing in with Apple');

      // For React Native Apple Sign-In:
      // 1. Install expo-apple-authentication or @invertase/react-native-apple-authentication
      // 2. Get the identity token:
      //
      // import * as AppleAuthentication from 'expo-apple-authentication';
      // const credential = await AppleAuthentication.signInAsync({
      //   requestedScopes: [
      //     AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      //     AppleAuthentication.AppleAuthenticationScope.EMAIL,
      //   ],
      // });
      //
      // const { data, error } = await supabase.auth.signInWithIdToken({
      //   provider: 'apple',
      //   token: credential.identityToken!,
      // });

      logger.warn('Apple Sign-In not fully implemented. Configure OAuth in Supabase Dashboard.');
      throw new Error(
        t?.('auth.social.error') ||
          'Apple Sign-In is not configured. Please enable OAuth in Supabase Dashboard.'
      );
    } catch (error) {
      const authError = handleAuthError(error, 'Sign in with Apple', t);
      throw authError;
    }
  }

  /**
   * Sign in with Facebook
   * Uses Supabase OAuth with Facebook provider
   */
  async signInWithFacebook(t?: (key: string) => string): Promise<void> {
    try {
      logger.info('Signing in with Facebook');

      // For React Native Facebook Sign-In:
      // 1. Install react-native-fbsdk-next
      // 2. Get the access token:
      //
      // import { LoginManager, AccessToken } from 'react-native-fbsdk-next';
      // const result = await LoginManager.logInWithPermissions(['public_profile', 'email']);
      // if (!result.isCancelled) {
      //   const data = await AccessToken.getCurrentAccessToken();
      //   const { data: authData, error } = await supabase.auth.signInWithIdToken({
      //     provider: 'facebook',
      //     token: data!.accessToken,
      //   });
      // }

      logger.warn('Facebook Sign-In not fully implemented. Configure OAuth in Supabase Dashboard.');
      throw new Error(
        t?.('auth.social.error') ||
          'Facebook Sign-In is not configured. Please enable OAuth in Supabase Dashboard.'
      );
    } catch (error) {
      const authError = handleAuthError(error, 'Sign in with Facebook', t);
      throw authError;
    }
  }

  /**
   * Sign in with provider (generic)
   */
  async signInWithProvider(
    provider: SocialAuthProvider,
    t?: (key: string) => string
  ): Promise<void> {
    switch (provider) {
      case 'google':
        return this.signInWithGoogle(t);
      case 'apple':
        return this.signInWithApple(t);
      case 'facebook':
        return this.signInWithFacebook(t);
      default:
        throw new Error(`Unsupported provider: ${provider}`);
    }
  }

  /**
   * Check if a provider is available on the current platform
   */
  isProviderAvailable(provider: SocialAuthProvider): boolean {
    switch (provider) {
      case 'google':
        return true; // Available on both platforms when configured
      case 'apple':
        // Apple Sign-In is only available on iOS 13+
        // Can check Platform.OS === 'ios' && parseInt(Platform.Version, 10) >= 13
        return false; // Update when implementing
      case 'facebook':
        return true; // Available on both platforms when configured
      default:
        return false;
    }
  }
}

/**
 * Singleton instance
 */
export const SocialAuthService = new SocialAuthServiceClass();
