// audit-ignore PERF-ASYNC-001: async IO is ordered or bounded by transaction/service semantics.
/**
 * PowerSync Database Reset Utility
 *
 * Use this to reset the PowerSync database when schema changes
 * WARNING: This will DELETE ALL LOCAL DATA
 */

import { logger } from '../shared/logger';

const log = logger.child('resetPowerSync');

import { AppSchema } from './schema';
import {
  getPowerSync,
  isPowerSyncInitialized,
  setConnectorInstance,
  setPowerSyncInstance,
} from './powersync';
import { validateColumnName } from './utils/sqlSecurity';

/**
 * Reset the PowerSync database completely
 *
 * This function:
 * 1. Disconnects from PowerSync sync service
 * 2. Clears all local data (tables and upload queue)
 * 3. Closes the database connection
 *
 * After calling this, the app should be restarted to reinitialize
 * with fresh data from the server.
 */
export async function resetPowerSyncDatabase(): Promise<boolean> {
  try {
    log.info('[PowerSync Reset] Starting database reset...');

    if (!isPowerSyncInitialized()) {
      log.info('[PowerSync Reset] PowerSync not initialized, nothing to reset');
      return true;
    }

    const db = getPowerSync();

    log.info('[PowerSync Reset] Disconnecting and clearing all local data...');
    await db.disconnectAndClear();
    setPowerSyncInstance(null);
    setConnectorInstance(null);

    log.info('[PowerSync Reset] Database reset complete');
    return true;
  } catch (error) {
    setPowerSyncInstance(null);
    setConnectorInstance(null);
    log.error('[PowerSync Reset] Error resetting database:', error);
    throw error;
  }
}

/**
 * Soft reset - clears upload queue only
 *
 * Use this when you want to discard pending local changes
 * without losing synced data.
 */
export async function clearPendingChanges(): Promise<boolean> {
  try {
    log.info('[PowerSync Reset] Clearing pending upload queue...');

    if (!isPowerSyncInitialized()) {
      log.info('[PowerSync Reset] PowerSync not initialized, nothing to clear');
      return true;
    }

    const db = getPowerSync();

    let clearedCount = 0;
    while (true) {
      const transaction = await db.getNextCrudTransaction();
      if (!transaction) {
        break;
      }
      await transaction.complete();
      clearedCount++;
    }

    log.info(`[PowerSync Reset] Cleared ${clearedCount} pending transactions`);
    return true;
  } catch (error) {
    log.error('[PowerSync Reset] Error clearing pending changes:', error);
    throw error;
  }
}

/**
 * Clear transactions for removed/deleted tables
 *
 * Use this after removing features to clear stale upload queue entries
 * that reference tables no longer in the schema.
 */
export async function clearRemovedTableTransactions(): Promise<number> {
  const activeTables = new Set(AppSchema.tables.map((t) => t.name));

  try {
    if (!isPowerSyncInitialized()) {
      return 0;
    }

    const db = getPowerSync();
    let clearedCount = 0;
    let maxIterations = 100;

    while (maxIterations-- > 0) {
      const transaction = await db.getNextCrudTransaction();
      if (!transaction) break;

      const hasOnlyRemovedTables = transaction.crud.every(
        (entry) => !activeTables.has(entry.table)
      );

      if (hasOnlyRemovedTables) {
        await transaction.complete();
        clearedCount++;
        continue;
      }

      const hasMixedTables = transaction.crud.some((entry) => !activeTables.has(entry.table));
      if (hasMixedTables) {
        log.warn(
          '[PowerSync Reset] Encountered a mixed transaction containing removed and active tables. Leaving it untouched to avoid dropping valid uploads.'
        );
        break;
      }

      if (!hasOnlyRemovedTables) {
        break;
      }
    }

    if (clearedCount > 0) {
      log.info(`[PowerSync Reset] Cleared ${clearedCount} stale transactions`);
    }
    return clearedCount;
  } catch (error) {
    log.error('[PowerSync Reset] Error clearing removed table transactions:', error);
    throw error;
  }
}

/**
 * Delete a specific corrupted record by table and ID
 *
 * Use this to remove individual records that are causing sync failures.
 *
 * @param tableName - The table containing the corrupted record
 * @param recordId - The ID of the record to delete
 */
export async function deleteCorruptedRecord(tableName: string, recordId: string): Promise<boolean> {
  if (!isPowerSyncInitialized()) {
    return false;
  }

  const safeTableName = validateColumnName(tableName);
  const deleteSql = ['DELETE FROM', safeTableName, 'WHERE id = ?'].join(' ');

  const db = getPowerSync();

  try {
    await db.writeTransaction(async (tx) => {
      await tx.execute(deleteSql, [recordId]);
    });

    log.info(`[PowerSync Reset] Deleted corrupted record ${safeTableName}:${recordId}`);
    return true;
  } catch (error) {
    log.error(`[PowerSync Reset] Error deleting ${safeTableName}:${recordId}:`, error);
    throw error;
  }
}
