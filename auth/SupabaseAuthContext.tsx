// audit-ignore PERF-IMPORT-001: heavy dependency is owned by the isolated integration surface.
/**
 * Supabase Authentication Context
 * Simplified version to fix black screen issue
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { supabase } from '../config/supabase';
import type { User, Session } from '@supabase/supabase-js';
import PushTokenManager from '../notifications/push/PushTokenManager';
import { nowUTC } from '../localization';
import type { SignUpResult } from './types/authContext.types';
import { logger } from '../shared/logger';

const log = logger.child('SupabaseAuth');

log.debug('Module loading...');

// Simple types inline to avoid import issues
interface LocalePreferences {
  language?: 'en' | 'tr' | null;
  currency?: 'TRY' | 'USD' | 'EUR' | 'GBP' | null;
  gameLanguage?: 'en' | 'tr' | null;
}

export interface UserProfile {
  id: string;
  email: string;
  display_name?: string;
  photo_url?: string;
  created_at: string;
  last_login_at: string;
  locale_preferences?: LocalePreferences | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    options?: { displayName?: string }
  ) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  localePreferences: LocalePreferences | null;
  updateLocalePreferences: (preferences: Partial<LocalePreferences>) => Promise<void>;
}

const SupabaseAuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function SupabaseAuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  log.debug('Provider rendering...');

  // Fetch user profile
  const fetchUserProfile = useCallback(
    async (userId: string, email?: string) => {
      try {
        const { data, error } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', userId)
          .single();

        if (error) {
          if (error.code === 'PGRST116') {
            // Profile doesn't exist, create it
            const userEmail = email || user?.email || '';
            log.info('Profile not found, creating...');
            const { error: insertError } = await supabase.from('user_profiles').insert({
              id: userId,
              email: userEmail,
              created_at: nowUTC(),
              last_login_at: nowUTC(),
            });
            if (insertError) {
              log.error('Create profile error', { error: insertError.message });
            } else {
              // Fetch the newly created profile (single retry)
              const { data: newProfile } = await supabase
                .from('user_profiles')
                .select('*')
                .eq('id', userId)
                .single();
              if (newProfile) {
                setProfile(newProfile as UserProfile);
              }
            }
          } else {
            log.error('Profile fetch error', { error: error.message });
          }
        } else {
          setProfile(data as UserProfile);
          log.debug('Profile fetched');
        }
      } catch (e: any) {
        log.error('fetchUserProfile error', { error: e.message });
      }
    },
    [user?.email]
  );

  // Set up push notifications for authenticated user
  const setupPushNotifications = useCallback(async (userId: string) => {
    try {
      log.info('Setting up push notifications');

      // Configure PushTokenManager with Supabase client
      PushTokenManager.setSupabaseClient(supabase, userId);

      // Check if token needs refresh and register if needed
      const needsRefresh = await PushTokenManager.needsTokenRefresh();
      if (needsRefresh) {
        const result = await PushTokenManager.registerForPushNotifications();
        if (!result.success) {
          log.warn('Push notification registration skipped');
        }
      }
    } catch (e: any) {
      // Non-critical error - don't block auth flow
      log.warn('Push notification setup warning', { error: e.message });
    }
  }, []);

  // Initialize auth
  useEffect(() => {
    log.debug('useEffect starting...');
    let mounted = true;

    const initAuth = async () => {
      try {
        log.debug('Getting session...');
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (mounted) {
          log.debug('Session exists', { exists: !!session });
          setSession(session);
          setUser(session?.user ?? null);

          if (session?.user) {
            fetchUserProfile(session.user.id);
            // Set up push notifications for existing session
            setupPushNotifications(session.user.id);
          }

          setIsLoading(false);
        }
      } catch (e: any) {
        log.error('Init error', { error: e.message });
        if (mounted) setIsLoading(false);
      }
    };

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      log.debug('Auth changed', { event: _event });
      if (mounted) {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          fetchUserProfile(session.user.id);
          // Set up push notifications on sign in
          if (_event === 'SIGNED_IN') {
            setupPushNotifications(session.user.id);
          }
        } else {
          setProfile(null);
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchUserProfile, setupPushNotifications]);

  // Sign in
  const signIn = useCallback(async (email: string, password: string) => {
    try {
      setIsLoading(true);
      log.debug('Attempting sign in');
      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        log.error('SignIn error', { error: error.message, status: error.status });
        // Provide more specific error messages
        if (error.message?.includes('Email not confirmed')) {
          throw new Error(
            'Please confirm your email before signing in. Check your inbox for the confirmation link.'
          );
        }
        if (error.message?.includes('Invalid login credentials')) {
          throw new Error(
            'Invalid email or password. Please check your credentials and try again.'
          );
        }
        throw error;
      }

      log.debug('SignIn successful');
    } catch (e: any) {
      log.error('SignIn exception', { error: e.message });
      throw new Error(e.message || 'Sign in failed');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Sign up
  const signUp = useCallback(
    async (
      email: string,
      password: string,
      options?: { displayName?: string }
    ): Promise<SignUpResult> => {
      try {
        setIsLoading(true);
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: options?.displayName,
            },
            // For development: auto-confirm email
            emailRedirectTo: undefined,
          },
        });

        if (error) throw error;

        if (data.user) {
          // Create user profile (fetchUserProfile handles creation if not found)
          await fetchUserProfile(data.user.id, email);

          if (options?.displayName?.trim()) {
            const trimmedDisplayName = options.displayName.trim();
            await supabase
              .from('user_profiles')
              .update({
                display_name: trimmedDisplayName,
                updated_at: nowUTC(),
              })
              .eq('id', data.user.id);
          }

          // Check if email confirmation is required
          if (!data.session) {
            log.info('Email confirmation may be required');
          } else {
            log.info('User signed up and auto-signed in');
          }
        }

        return {
          email,
          emailConfirmationRequired: !data.session,
        };
      } catch (e: any) {
        log.error('SignUp error', { error: e.message });
        throw new Error(e.message || 'Sign up failed');
      } finally {
        setIsLoading(false);
      }
    },
    [fetchUserProfile]
  );

  // Sign out
  const signOut = useCallback(async () => {
    try {
      setIsLoading(true);

      // Unregister push token before signing out
      try {
        await PushTokenManager.unregisterToken();
      } catch {
        // Non-critical - continue with sign out
        log.warn('Push notification cleanup warning');
      }

      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (e: any) {
      throw new Error(e.message || 'Sign out failed');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Reset password
  const resetPassword = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw new Error(error.message);
  }, []);

  // Update locale preferences
  const updateLocalePreferences = useCallback(
    async (preferences: Partial<LocalePreferences>) => {
      if (!user?.id) return;
      try {
        const newPrefs = { ...(profile?.locale_preferences || {}), ...preferences };
        const { error } = await supabase
          .from('user_profiles')
          .update({ locale_preferences: newPrefs })
          .eq('id', user.id);
        if (error) throw error;
        setProfile((prev) => (prev ? { ...prev, locale_preferences: newPrefs } : null));
      } catch (e: any) {
        throw new Error(e.message || 'Failed to update preferences');
      }
    },
    [user?.id, profile?.locale_preferences]
  );

  const value: AuthContextType = {
    user,
    session,
    profile,
    isLoading,
    signIn,
    signUp,
    signOut,
    resetPassword,
    localePreferences: profile?.locale_preferences || null,
    updateLocalePreferences,
  };

  log.debug('Returning provider, isLoading:', { isLoading });

  return <SupabaseAuthContext.Provider value={value}>{children}</SupabaseAuthContext.Provider>;
}

export function useSupabaseAuth(): AuthContextType {
  const context = useContext(SupabaseAuthContext);
  if (!context) {
    throw new Error('useSupabaseAuth must be used within SupabaseAuthProvider');
  }
  return context;
}

export { SupabaseAuthContext };
