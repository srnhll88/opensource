/**
 * Auth Schema - PowerSync
 *
 * User profiles synced from Supabase
 */

import { column, Table } from '@powersync/common';

/**
 * User Profiles Table
 * Synced from Supabase auth.users and user_profiles tables
 */
export const user_profiles = new Table(
  {
    // User info
    email: column.text,
    display_name: column.text,
    photo_url: column.text,

    // Language preferences
    ui_language: column.text, // App interface language ('en', 'tr', etc.)

    // Onboarding
    onboarding_completed: column.integer, // 0 or 1
    onboarding_completed_at: column.text,

    // Timestamps (stored as ISO strings in SQLite)
    created_at: column.text,
    last_login_at: column.text,
    updated_at: column.text,
  },
  {
    indexes: {
      email: ['email'],
    },
  }
);

/**
 * TypeScript type for user profile rows
 */
export type UserProfileRow = {
  id: string;
  email: string;
  display_name?: string;
  photo_url?: string;

  // Language preferences
  ui_language?: string;

  // Onboarding
  onboarding_completed?: number;
  onboarding_completed_at?: string;

  // Timestamps
  created_at: string;
  last_login_at: string;
  updated_at: string;
};
