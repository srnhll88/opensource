import { logger } from './logger';

const log = logger.child('offlineStorageService');

import * as FileSystem from 'expo-file-system';
import NetInfo from '@react-native-community/netinfo';
import { supabase } from '../config/supabase';
import { getPowerSync } from '../database/powersync';

const ATTACHMENTS_DIR = `${FileSystem.documentDirectory}attachments/`;

/**
 * Ensures that the local attachments directory exists.
 */
async function ensureDirectoryExists(): Promise<void> {
  const dirInfo = await FileSystem.getInfoAsync(ATTACHMENTS_DIR);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(ATTACHMENTS_DIR, { intermediates: true });
  }
}

export const offlineStorageService = {
  /**
   * Saves a file from a temporary URI (e.g., from Image Picker) to a permanent local path.
   * Returns the permanent local file:// URI.
   */
  saveFileLocally: async (tempUri: string): Promise<string> => {
    try {
      await ensureDirectoryExists();
      const filename = `${Date.now()}-${tempUri.split('/').pop()}`;
      const destinationUri = `${ATTACHMENTS_DIR}${filename}`;
      await FileSystem.copyAsync({
        from: tempUri,
        to: destinationUri,
      });
      return destinationUri;
    } catch (error) {
      log.error('[OfflineStorage] Error saving file locally:', error);
      throw error;
    }
  },

  /**
   * Scans local SQLite tasks for image_url pointing to file:// and uploads them to Supabase.
   */
  uploadPendingAttachments: async (): Promise<void> => {
    let db;
    try {
      db = getPowerSync();
    } catch (e) {
      // PowerSync not initialized yet
      return;
    }

    try {
      // Fetch all tasks where the image_url starts with file://
      const pendingTasks = await db.getAll<{ id: string; image_url: string; user_id: string }>(
        "SELECT id, image_url, user_id FROM tasks WHERE image_url LIKE 'file://%'"
      );

      if (pendingTasks.length === 0) {
        return;
      }

      log.info(`[OfflineStorage] Found ${pendingTasks.length} pending file upload(s)`);

      for (const task of pendingTasks) {
        const localUri = task.image_url;
        const fileInfo = await FileSystem.getInfoAsync(localUri);

        if (!fileInfo.exists) {
          log.warn(
            `[OfflineStorage] Local file not found: ${localUri}. Cleaning record image_url.`
          );
          await db.execute('UPDATE tasks SET image_url = NULL, updated_at = ? WHERE id = ?', [
            new Date().toISOString(),
            task.id,
          ]);
          continue;
        }

        const filename = localUri.split('/').pop() || `upload-${task.id}.jpg`;
        const storagePath = `${task.user_id}/${filename}`;

        log.info(`[OfflineStorage] Uploading ${filename} to Supabase...`);

        // Read the file as binary blob (React Native FileSystem polyfill style)
        const fileBase64 = await FileSystem.readAsStringAsync(localUri, {
          encoding: FileSystem.EncodingType.Base64,
        });

        // Convert base64 to binary buffer
        const arrayBuffer = Uint8Array.from(atob(fileBase64), (c) => c.charCodeAt(0));

        // Upload to Supabase Storage bucket 'task-attachments'
        const { error: uploadError } = await supabase.storage
          .from('task-attachments')
          .upload(storagePath, arrayBuffer, {
            contentType: 'image/jpeg',
            upsert: true,
          });

        if (uploadError) {
          log.error(
            `[OfflineStorage] Supabase upload failed for task ${task.id}:`,
            uploadError.message
          );
          continue;
        }

        // Get Public URL
        const { data } = supabase.storage.from('task-attachments').getPublicUrl(storagePath);
        const publicUrl = data.publicUrl;

        log.info(`[OfflineStorage] Upload succeeded. URL: ${publicUrl}`);

        // Update local SQLite — PowerSync will automatically sync this to Postgres
        await db.execute('UPDATE tasks SET image_url = ?, updated_at = ? WHERE id = ?', [
          publicUrl,
          new Date().toISOString(),
          task.id,
        ]);

        // Optional: Clean up local file to save device space
        try {
          await FileSystem.deleteAsync(localUri, { idempotent: true });
        } catch (deleteError) {
          log.warn(`[OfflineStorage] Could not delete local temp file ${localUri}:`, deleteError);
        }
      }
    } catch (error) {
      log.error('[OfflineStorage] Error in uploadPendingAttachments:', error);
    }
  },

  /**
   * Initializes network change listener to auto-upload when network is restored.
   */
  startSyncListener: (): (() => void) => {
    log.info('[OfflineStorage] Starting network listener for pending uploads');

    // Check immediately on startup
    offlineStorageService.uploadPendingAttachments();

    // Subscribe to network changes
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        log.info('[OfflineStorage] Device is online, triggering file upload sync');
        offlineStorageService.uploadPendingAttachments();
      }
    });

    return unsubscribe;
  },
};
