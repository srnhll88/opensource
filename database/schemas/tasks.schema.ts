/**
 * Tasks Schema - PowerSync
 *
 * User tasks synced from Supabase/PostgreSQL
 */

import { column, Table } from '@powersync/common';

/**
 * Tasks Table
 */
export const tasks = new Table(
  {
    user_id: column.text,
    name: column.text,
    description: column.text,
    due_date: column.text,
    priority: column.text, // 'low' | 'medium' | 'high'
    status: column.text, // 'pending' | 'completed'
    image_url: column.text, // local file:// URI (when offline) or Supabase Storage CDN URL (when online)
    created_at: column.text,
    updated_at: column.text,
  },
  {
    indexes: {
      user_id: ['user_id'],
      status: ['status'],
      due_date: ['due_date'],
    },
  }
);

/**
 * TypeScript type for task rows
 */
export type TaskRow = {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  due_date?: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'completed';
  image_url?: string;
  created_at: string;
  updated_at: string;
};
