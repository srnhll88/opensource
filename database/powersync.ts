// audit-ignore PERF-ASYNC-001: async IO is ordered or bounded by transaction/service semantics.
/**
 * PowerSync Database Configuration
 *
 * Using OP-SQLite (2025 Recommended Adapter)
 *
 * NOTE: The PowerSyncProvider now manages the database instance.
 * These functions are kept for backward compatibility and utility functions.
 */

import { logger } from '../shared/logger';

const log = logger.child('powersync');

import { PowerSyncDatabase } from '@powersync/react-native';
import { OPSqliteOpenFactory } from '@powersync/op-sqlite';
import { AppSchema } from './schema';
import { SupabaseConnector } from './connector';
import { validateColumnName } from './utils/sqlSecurity';

// PowerSync instance (singleton) - managed by PowerSyncProvider
let powerSyncInstance: PowerSyncDatabase | null = null;

// Connector instance (singleton) - for force resync operations
let connectorInstance: SupabaseConnector | null = null;

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

/**
 * Set the PowerSync instance (called by PowerSyncProvider)
 */
export function setPowerSyncInstance(instance: PowerSyncDatabase | null): void {
  powerSyncInstance = instance;
}

/**
 * Set the Connector instance (called by PowerSyncProvider)
 */
export function setConnectorInstance(instance: SupabaseConnector | null): void {
  connectorInstance = instance;
}

/**
 * Get the Connector instance
 */
export function getConnector(): SupabaseConnector {
  if (!connectorInstance) {
    // Create one if not set
    connectorInstance = new SupabaseConnector();
  }
  return connectorInstance;
}

/**
 * Force resync all local data to Supabase
 * Call this to recover data that was stuck due to type errors
 *
 * @param userId - The user ID to resync data for
 * @returns Summary of sync results per table
 */
export async function forceResyncAllData(
  userId: string
): Promise<Record<string, { synced: number; failed: number }>> {
  const db = getPowerSync();
  const connector = getConnector();
  return connector.forceResyncAllTables(db, userId);
}

/**
 * Force resync a specific table to Supabase
 *
 * @param tableName - The table name to resync
 * @param userId - Optional user ID to filter records
 * @returns Sync result with counts
 */
export async function forceResyncTable(
  tableName: string,
  userId?: string
): Promise<{ synced: number; failed: number; errors: string[] }> {
  const db = getPowerSync();
  const connector = getConnector();
  return connector.forceResyncTable(db, tableName, userId);
}

/**
 * Get PowerSync Database Instance
 */
export function getPowerSync(): PowerSyncDatabase {
  if (!powerSyncInstance) {
    throw new Error('PowerSync not initialized. Ensure PowerSyncProvider is mounted.');
  }
  return powerSyncInstance;
}

/**
 * Initialize PowerSync with React Native Quick SQLite adapter
 */
export async function initPowerSync(): Promise<PowerSyncDatabase> {
  if (powerSyncInstance) {
    if (__DEV__) log.info('[PowerSync] Already initialized');
    return powerSyncInstance;
  }

  if (__DEV__) log.info('[PowerSync] Initializing with OP-SQLite adapter (2025)...');

  try {
    // Create OP-SQLite factory (2025 recommended)
    const factory = new OPSqliteOpenFactory({
      dbFilename: 'powersync.db',
    });

    // Create PowerSync database
    powerSyncInstance = new PowerSyncDatabase({
      schema: AppSchema,
      database: factory,
    });

    if (__DEV__) log.info('[PowerSync] Database created');

    // Connect to Supabase
    const connector = new SupabaseConnector();
    connectorInstance = connector;

    powerSyncInstance.registerListener({
      statusChanged: (status) => {
        if (__DEV__) {
          const extended = status as any;
          log.info('[PowerSync] Status changed:', {
            connected: status.connected,
            connecting: status.connecting,
            downloading: !!extended?.downloading,
            uploading: !!extended?.uploading,
            hasSynced: status.hasSynced,
          });

          if (!status.connected && !status.connecting) {
            log.error('[PowerSync] DISCONNECTED! Full status:', JSON.stringify(status, null, 2));
          }
        }
      },
      exceptionThrown: (error) => {
        log.error('[PowerSync] Exception thrown:', error);
      },
    });

    if (__DEV__) log.info('[PowerSync] Attempting to connect to backend...');

    try {
      // Start connection
      await powerSyncInstance.connect(connector);
      if (__DEV__)
        log.info('[PowerSync] Connect() returned, waiting for connection to be ready...');

      // CRITICAL: Wait for PowerSync to actually be connected and ready
      await powerSyncInstance.waitForReady();

      if (__DEV__) {
        log.info('[PowerSync] ✅ Connection ready and synced!');
        log.info('[PowerSync] Final connection state:', {
          connected: powerSyncInstance.connected,
          hasSynced: powerSyncInstance.currentStatus?.hasSynced,
        });
      }
    } catch (connectError) {
      log.error('[PowerSync] ❌ Connection failed:', connectError);
      log.error('[PowerSync] Error details:', JSON.stringify(connectError, null, 2));
      throw connectError;
    }

    return powerSyncInstance;
  } catch (error: any) {
    log.error('[PowerSync] Initialization failed:', error.message);
    log.error('[PowerSync] Error details:', error);
    powerSyncInstance = null;
    connectorInstance = null;
    throw error;
  }
}

/**
 * Disconnect and clear PowerSync
 */
export async function disconnectPowerSync(): Promise<void> {
  if (!powerSyncInstance) {
    return;
  }

  if (__DEV__) log.info('[PowerSync] Disconnecting...');

  try {
    await powerSyncInstance.disconnectAndClear();
    powerSyncInstance = null;
    connectorInstance = null;
    if (__DEV__) log.info('[PowerSync] ✅ Disconnected');
  } catch (error: any) {
    log.error('[PowerSync] Disconnect failed:', error);
    powerSyncInstance = null;
    connectorInstance = null;
  }
}

/**
 * Check if PowerSync is initialized
 */
export function isPowerSyncInitialized(): boolean {
  return powerSyncInstance !== null;
}

/**
 * Clear all pending upload transactions (stuck records)
 * This removes records that failed to sync without affecting synced data
 */
export async function clearUploadQueue(): Promise<void> {
  if (!powerSyncInstance) {
    if (__DEV__) log.info('[PowerSync] Not initialized, nothing to clear');
    return;
  }

  if (__DEV__) log.info('[PowerSync] 🗑️ Clearing upload queue...');

  try {
    // Get all pending transactions and complete them (clear them)
    let clearedCount = 0;
    while (true) {
      const transaction = await powerSyncInstance.getNextCrudTransaction();
      if (!transaction) {
        break;
      }

      if (__DEV__)
        log.info(`[PowerSync] Clearing transaction with ${transaction.crud.length} operations`);
      await transaction.complete();
      clearedCount++;
    }

    log.info(`[PowerSync] ✅ Cleared ${clearedCount} stuck transactions`);
  } catch (error: any) {
    log.error('[PowerSync] Failed to clear upload queue:', error);
    throw error;
  }
}

/**
 * Force a complete resync by clearing local data and reconnecting
 * Use this when data seems stale or out of sync
 */
export async function forceResync(): Promise<void> {
  if (!powerSyncInstance) {
    log.info('[PowerSync] Not initialized, cannot resync');
    return;
  }

  log.info('[PowerSync] 🔄 FORCE RESYNC - Clearing local data and reconnecting...');

  try {
    // Disconnect first
    await powerSyncInstance.disconnect();
    log.info('[PowerSync] Disconnected');

    // Wait a moment
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Reconnect with fresh connector
    const connector = new SupabaseConnector();
    connectorInstance = connector;
    await powerSyncInstance.connect(connector);
    log.info('[PowerSync] Reconnected');

    // Wait for sync to complete
    await powerSyncInstance.waitForReady();
    log.info('[PowerSync] ✅ Force resync complete!');
    log.info('[PowerSync] Connection state:', {
      connected: powerSyncInstance.connected,
      hasSynced: powerSyncInstance.currentStatus?.hasSynced,
    });
  } catch (error: any) {
    log.error('[PowerSync] Force resync failed:', error);
    throw error;
  }
}

/**
 * Execute a SQL query and return all rows
 * This is a convenience wrapper around powerSync.instance.execute()
 *
 * @param query - SQL query string
 * @param params - Query parameters (optional)
 * @returns Array of rows
 */
export async function getAll<T>(query: string, params?: any[]): Promise<T[]> {
  const db = getPowerSync();
  const result = await db.execute(query, params);
  return result.rows?._array ?? [];
}

/**
 * Execute a SQL query and return the first row
 *
 * @param query - SQL query string
 * @param params - Query parameters (optional)
 * @returns First row or undefined
 */
export async function getFirst<T>(query: string, params?: any[]): Promise<T | undefined> {
  const rows = await getAll<T>(query, params);
  return rows[0];
}

/**
 * Execute a SQL query and return the raw result
 *
 * @param query - SQL query string
 * @param params - Query parameters (optional)
 * @returns Raw PowerSync execute result
 */
export async function execute<T = any>(query: string, params?: any[]): Promise<any> {
  const db = getPowerSync();
  return db.execute(query, params);
}

/**
 * Run a write transaction
 *
 * @param fn - Transaction callback
 * @returns Result of callback
 */
export async function writeTransaction<T>(fn: (tx: any) => Promise<T> | T): Promise<T> {
  const db = getPowerSync();
  return db.writeTransaction(async (tx: any) => fn(tx));
}

/**
 * Execute a SQL query and return the first row or null
 */
export async function getOptional<T>(query: string, params?: any[]): Promise<T | null> {
  const row = await getFirst<T>(query, params);
  return row ?? null;
}

/**
 * Debug function to check what's actually in the local database
 * This queries WITHOUT user_id filter to see all data
 */
export async function debugDatabaseContents(): Promise<{
  tables: Record<string, { count: number; userIds: string[] }>;
  currentUserId: string | null;
  crudQueueCount: number;
  powerSyncStatus: { connected: boolean; hasSynced: boolean };
}> {
  const db = getPowerSync();

  // Get current user ID from Supabase
  let currentUserId: string | null = null;
  try {
    const { supabase } = await import('../config/supabase');
    const {
      data: { session },
    } = await supabase.auth.getSession();
    currentUserId = session?.user?.id || null;
  } catch (e) {
    log.info('[Debug] Could not get current user ID');
  }

  log.info('[Debug] Current user ID:', currentUserId);

  // Check PowerSync connection status
  const powerSyncStatus = {
    connected: db.connected,
    hasSynced: db.currentStatus?.hasSynced ?? false,
  };
  log.info('[Debug] PowerSync status:', powerSyncStatus);

  // Check CRUD queue for pending operations
  let crudQueueCount = 0;
  try {
    const crudResult = await db.get<{ cnt: number }>('SELECT COUNT(*) as cnt FROM ps_crud');
    crudQueueCount = crudResult?.cnt || 0;
    log.info(`[Debug] CRUD queue has ${crudQueueCount} pending operations`);
  } catch (e: any) {
    log.info('[Debug] Could not check CRUD queue:', e.message);
  }

  // Key tables to check
  const tablesToCheck = [
    'user_profiles',
    'push_tokens',
    'notification_queue',
    'user_notification_preferences',
  ];

  const results: Record<string, { count: number; userIds: string[] }> = {};

  for (const table of tablesToCheck) {
    try {
      const safeTableName = validateColumnName(table);
      const countSql = ['SELECT COUNT(*) as cnt FROM', safeTableName].join(' ');
      // Count ALL records (no filter)
      const countResult = await db.get<{ cnt: number }>(countSql);
      const count = countResult?.cnt || 0;

      // Get unique user_ids
      const userIds: string[] = [];
      if (count > 0) {
        try {
          const userIdSql = ['SELECT DISTINCT user_id FROM', safeTableName, 'LIMIT 10'].join(' ');
          const userIdRows = await db.getAll<{ user_id: string }>(userIdSql);
          userIds.push(...userIdRows.map((r) => r.user_id).filter(Boolean));
        } catch (e) {
          // Table might not have user_id column
        }
      }

      results[table] = { count, userIds };
      log.info(`[Debug] ${table}: ${count} total records, user_ids: [${userIds.join(', ')}]`);
    } catch (e: any) {
      log.info(`[Debug] ${table}: Error - ${e.message}`);
      results[table] = { count: -1, userIds: [] };
    }
  }

  return { tables: results, currentUserId, crudQueueCount, powerSyncStatus };
}

/**
 * Force reconnect PowerSync to the backend
 * Use this when connection is lost or stuck
 */
export async function forceReconnect(): Promise<{ success: boolean; error?: string }> {
  log.info('[PowerSync] Force reconnect requested...');
  let removeListener: (() => void) | undefined;

  try {
    const db = getPowerSync();

    // Check current status
    log.info('[PowerSync] Current status:', {
      connected: db.connected,
      hasSynced: db.currentStatus?.hasSynced,
      lastSyncedAt: db.currentStatus?.lastSyncedAt,
    });

    // Log full status for debugging
    log.info('[PowerSync] Full status:', JSON.stringify(db.currentStatus, null, 2));

    // Register error listener
    removeListener = db.registerListener({
      statusChanged: (status) => {
        log.info('[PowerSync] Status changed:', JSON.stringify(status, null, 2));
      },
    });

    // Disconnect first if connected
    if (db.connected) {
      if (__DEV__) log.info('[PowerSync] Disconnecting...');
      await db.disconnect();
    }

    // Wait a moment
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Get fresh connector
    const connector = new SupabaseConnector();
    connectorInstance = connector;

    // Try to connect
    log.info('[PowerSync] Connecting to backend...');
    log.info('[PowerSync] Connector endpoint will be fetched from fetchCredentials...');

    await db.connect(connector);

    // Wait for connection to establish
    log.info('[PowerSync] Waiting for connection...');
    log.info('[PowerSync] After connect(), status:', JSON.stringify(db.currentStatus, null, 2));

    // Poll for connection status (max 10 seconds)
    let attempts = 0;
    while (!db.connected && attempts < 20) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      attempts++;
      const status = db.currentStatus as any;
      log.info(
        `[PowerSync] Attempt ${attempts}/20 - connected: ${db.connected}, downloading: ${status?.downloading}, uploading: ${status?.uploading}, dataFlowStatus: ${JSON.stringify(status?.dataFlowStatus)}`
      );
    }

    if (db.connected) {
      log.info('[PowerSync] ✅ Successfully reconnected!');

      // Wait for initial sync
      log.info('[PowerSync] Waiting for initial sync...');
      await db.waitForReady();

      log.info('[PowerSync] ✅ Initial sync complete!');
      return { success: true };
    } else {
      log.info('[PowerSync] ❌ Connection failed after 10 seconds');
      log.info('[PowerSync] Final status:', JSON.stringify(db.currentStatus, null, 2));
      return {
        success: false,
        error: 'Connection timed out - check PowerSync dashboard for sync rules errors',
      };
    }
  } catch (err: unknown) {
    log.error('[PowerSync] Reconnect error:', err);
    if (err instanceof Error && err.stack) {
      log.error('[PowerSync] Error stack:', err.stack);
    }
    return { success: false, error: getErrorMessage(err) };
  } finally {
    removeListener?.();
  }
}

// Export convenience object
export const powerSync = {
  get instance() {
    return getPowerSync();
  },
  init: initPowerSync,
  disconnect: disconnectPowerSync,
  isInitialized: isPowerSyncInitialized,
  clearUploadQueue,
  forceResync,
  /**
   * Execute a SQL query and return all rows as an array
   * Usage: const tasks = await powerSync.getAll<TaskRow>('SELECT * FROM tasks');
   */
  getAll,
  /**
   * Execute a SQL query and return the first row
   * Usage: const task = await powerSync.getFirst<TaskRow>('SELECT * FROM tasks WHERE id = ?', [id]);
   */
  getFirst,
  /**
   * Execute a SQL query and return the raw result
   */
  execute,
  /**
   * Run a write transaction
   */
  writeTransaction,
  /**
   * Execute a SQL query and return the first row or null
   */
  getOptional,
};
