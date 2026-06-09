// audit-ignore PERF-ASYNC-001: async IO is ordered or bounded by transaction/service semantics.
/**
 * Supabase Connector for PowerSync
 *
 * Handles synchronization between the local SQLite database and Supabase.
 */

import {
  AbstractPowerSyncDatabase,
  CrudEntry,
  PowerSyncBackendConnector,
  UpdateType,
} from '@powersync/common';
import { supabase } from '../config/supabase';
import { safeJsonParseOrDefault } from './utils/safeJson';
import { validateColumnName } from './utils/sqlSecurity';
import { parseDateInput } from '../localization';
import { resolveConflict } from './conflict/strategies';

// ============================================================================
// CONFIGURATION & LOGGING
// ============================================================================

const POWERSYNC_URL =
  process.env.EXPO_PUBLIC_POWERSYNC_URL || 'https://your-powersync-instance.journeyapps.com';

import { logger as baseLogger } from '../shared/logger';
import { addBreadcrumb } from '../observability/sentry';

const logger = baseLogger.child('PowerSync:Connector');

export const RETRY_CONFIG = {
  maxRetries: 3,
  initialDelayMs: 1000,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
  jitterFactor: 0.1,
};

// ============================================================================
// ERRORS
// ============================================================================

class ConnectorError extends Error {
  constructor(
    message: string,
    public code: string,
    public originalError?: unknown
  ) {
    super(message);
    this.name = 'ConnectorError';
  }
}

class AuthenticationError extends ConnectorError {
  constructor(message: string, originalError?: unknown) {
    super(message, 'AUTHENTICATION_ERROR', originalError);
    this.name = 'AuthenticationError';
  }
}

class UploadError extends ConnectorError {
  constructor(
    message: string,
    public table: string,
    public operation: string,
    originalError?: unknown
  ) {
    super(message, 'UPLOAD_ERROR', originalError);
    this.name = 'UploadError';
  }
}

class ConflictError extends ConnectorError {
  constructor(
    message: string,
    public table: string,
    public localRecord: unknown,
    public serverRecord: unknown
  ) {
    super(message, 'CONFLICT_ERROR');
    this.name = 'ConflictError';
  }
}

export class PermanentUploadError extends ConnectorError {
  constructor(
    message: string,
    public table: string,
    public operation: string,
    originalError?: unknown
  ) {
    super(message, 'PERMANENT_UPLOAD_ERROR', originalError);
    this.name = 'PermanentUploadError';
  }
}

// ============================================================================
// DEPENDENCIES & SCHEMAS
// ============================================================================

// Order in which tables must be uploaded to avoid foreign key violations.
// Lower number = processed first.
export const TABLE_DEPENDENCY_ORDER: Record<string, number> = {
  user_profiles: 0,
  push_tokens: 1,
  notification_queue: 1,
  user_notification_preferences: 1,
  tasks: 1,
};

const COMPOSITE_UNIQUE_TABLES: Record<string, string> = {
  user_notification_preferences: 'user_id',
};

type UploadPayload = Record<string, unknown>;
type SupabaseWriteResult = {
  error: { message: string; code?: string | null } | null;
};
type SupabaseMutationResult = SupabaseWriteResult & {
  count: number | null;
};

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

export function getErrorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as any).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

export function isMissingSupabaseTableError(message: string | null | undefined): boolean {
  if (!message) return false;
  const normalized = message.toLowerCase();
  return (
    (normalized.includes('schema cache') && normalized.includes('could not find the table')) ||
    (normalized.includes('relation "') && normalized.includes('" does not exist')) ||
    normalized.includes('relation does not exist')
  );
}

export function isPermanentUploadFailureMessage(message: string | null | undefined): boolean {
  if (!message) return false;
  const normalized = message.toLowerCase();
  const permanentPatterns = [
    'invalid input syntax for type uuid',
    'violates not-null constraint',
    'violates check constraint',
    'violates foreign key constraint',
    'violates row-level security policy',
    'violates unique constraint',
    'duplicate key value',
    'value too long',
    'malformed array literal',
  ];
  return (
    permanentPatterns.some((pattern) => normalized.includes(pattern)) ||
    isMissingSupabaseTableError(message)
  );
}

export function computeBackoffDelay(
  attempt: number,
  config = RETRY_CONFIG,
  randomSource = Math.random
): number {
  const baseDelay = Math.min(
    config.initialDelayMs * Math.pow(config.backoffMultiplier, attempt),
    config.maxDelayMs
  );
  const jitter = baseDelay * config.jitterFactor * (randomSource() * 2 - 1);
  return Math.floor(baseDelay + jitter);
}

export function orderCrudEntries(
  entries: CrudEntry[],
  dependencyOrder = TABLE_DEPENDENCY_ORDER
): CrudEntry[] {
  return [...entries].sort((a, b) => {
    const orderA = dependencyOrder[a.table] ?? 99;
    const orderB = dependencyOrder[b.table] ?? 99;
    return orderA - orderB;
  });
}

export function classifyUploadError(error: unknown): 'retryable' | 'permanent' | 'auth' {
  if (error instanceof AuthenticationError) {
    return 'auth';
  }
  if (error instanceof PermanentUploadError) {
    return 'permanent';
  }
  const errorMessage = getErrorMessage(error);
  if (isPermanentUploadFailureMessage(errorMessage)) {
    return 'permanent';
  }
  return 'retryable';
}

// ============================================================================
// RETRY UTILITY
// ============================================================================

async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  context: string,
  attempt: number = 0
): Promise<T> {
  try {
    return await fn();
  } catch (error: unknown) {
    const errorMessage = getErrorMessage(error);
    const classification = classifyUploadError(error);
    if (classification === 'auth' || classification === 'permanent') {
      throw error;
    }
    if (attempt >= RETRY_CONFIG.maxRetries) {
      logger.error(`Max retries reached for ${context}: ${errorMessage}`);
      throw error;
    }
    const delay = computeBackoffDelay(attempt);

    logger.warn(
      `Retry ${attempt + 1}/${RETRY_CONFIG.maxRetries} for ${context} after ${delay}ms: ${errorMessage}`
    );
    await new Promise((resolve) => setTimeout(resolve, delay));
    return retryWithBackoff(fn, context, attempt + 1);
  }
}

// ============================================================================
// SUPABASE CONNECTOR CLASS
// ============================================================================

export class SupabaseConnector implements PowerSyncBackendConnector {
  private uploadStats = {
    totalUploads: 0,
    successfulUploads: 0,
    failedUploads: 0,
    totalRetries: 0,
  };

  /**
   * Get credentials for PowerSync (authenticated JWT)
   */
  async fetchCredentials() {
    try {
      logger.debug('Fetching PowerSync credentials...');
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error) {
        throw new AuthenticationError(`Failed to get session: ${error.message}`, error);
      }
      if (!session) {
        throw new AuthenticationError('No active session. User must be authenticated.');
      }

      const expiresAt = session.expires_at;
      if (expiresAt && expiresAt * 1000 < Date.now()) {
        logger.warn('Session token expired, refreshing...');
        const { data, error: refreshError } = await supabase.auth.refreshSession();

        if (refreshError || !data.session) {
          throw new AuthenticationError('Session expired and refresh failed.', refreshError);
        }

        return {
          endpoint: POWERSYNC_URL,
          token: data.session.access_token,
          expiresAt: data.session.expires_at
            ? parseDateInput(data.session.expires_at * 1000)
            : undefined,
        };
      }

      return {
        endpoint: POWERSYNC_URL,
        token: session.access_token,
        expiresAt: session.expires_at ? parseDateInput(session.expires_at * 1000) : undefined,
      };
    } catch (error: unknown) {
      addBreadcrumb('auth', 'Credential fetch failed', { error: getErrorMessage(error) });
      if (error instanceof AuthenticationError) {
        throw error;
      }
      throw new AuthenticationError(`Credential fetch failed: ${getErrorMessage(error)}`, error);
    }
  }

  /**
   * Upload local SQLite modifications to Supabase.
   */
  async uploadData(database: AbstractPowerSyncDatabase): Promise<void> {
    const startTime = Date.now();
    try {
      const transaction = await database.getNextCrudTransaction();
      if (!transaction) return;

      logger.info(`📤 Uploading transaction with ${transaction.crud.length} operations...`);

      // Sort operations by table dependency order
      const sortedEntries = orderCrudEntries(transaction.crud);

      const errors: string[] = [];
      const permanentFailures: string[] = [];
      let successful = 0;
      let failed = 0;

      for (const entry of sortedEntries) {
        try {
          await retryWithBackoff(
            () => this.processCrudEntry(entry),
            `${entry.op} on ${entry.table}:${entry.id}`
          );
          successful++;
        } catch (error: unknown) {
          failed++;
          const errorMsg = getErrorMessage(error);
          errors.push(errorMsg);
          addBreadcrumb('sync', 'Upload operation failed', {
            op: entry.op,
            table: entry.table,
            id: entry.id,
            error: errorMsg,
          });
          if (error instanceof PermanentUploadError || isPermanentUploadFailureMessage(errorMsg)) {
            permanentFailures.push(errorMsg);
          }
          logger.error(
            `❌ Operation failed: ${entry.op} on ${entry.table}:${entry.id} - ${errorMsg}`
          );
        }
      }

      this.uploadStats.totalUploads += sortedEntries.length;
      this.uploadStats.successfulUploads += successful;
      this.uploadStats.failedUploads += failed;

      if (failed > 0) {
        if (permanentFailures.length === failed) {
          logger.warn('🗑️ All failures are permanent - completing transaction to avoid blockage');
          await transaction.complete();
          return;
        }
        throw new UploadError(
          `Upload partially failed: ${failed} errors`,
          'multiple',
          'batch',
          errors
        );
      }

      await transaction.complete();
      logger.info(`✅ Upload completed successfully in ${Date.now() - startTime}ms`);
    } catch (error: unknown) {
      logger.error(`Upload transaction failed: ${getErrorMessage(error)}`);
      throw error;
    }
  }

  /**
   * Process a single CRUD operation entry
   */
  private async processCrudEntry(entry: CrudEntry): Promise<void> {
    const table = entry.table;
    const op = entry.op;
    const rawData = entry.opData || {};

    let processedData = this.filterGeneratedColumns(table, rawData);
    processedData = this.transformDataForSupabase(table, processedData);
    const validatedPayload = this.validateUploadPayload(processedData);

    // Apply strict ownership assertions
    this.assertUploadPayloadOwnership(table, validatedPayload, op === 'PUT' ? 'PUT' : 'PATCH');

    // Conflict Resolution pre-check (Task 10)
    if (op === UpdateType.PUT || op === UpdateType.PATCH) {
      let serverRecord: any = null;
      try {
        const safeTableName = validateColumnName(table);
        const { data } = await supabase
          .from(safeTableName)
          .select('*')
          .eq('id', entry.id)
          .maybeSingle();
        serverRecord = data;
      } catch (e) {
        logger.warn(`Failed to fetch server record for conflict check: ${getErrorMessage(e)}`);
      }

      if (serverRecord) {
        const resolution = resolveConflict(table, validatedPayload, serverRecord);

        if (resolution.action === 'skip') {
          logger.info(
            `[Sync] Conflict resolved by SKIPPING local changes for ${table}:${entry.id}`
          );
          return;
        } else if (resolution.action === 'upsert' && resolution.resolvedData) {
          logger.info(`[Sync] Conflict resolved by UPSERTING merged data for ${table}:${entry.id}`);
          const resolvedPayload = { ...resolution.resolvedData, id: entry.id };
          const onConflict = COMPOSITE_UNIQUE_TABLES[table] || 'id';
          const { error } = await this.upsertRow(table, resolvedPayload, onConflict);
          if (error) {
            if (isPermanentUploadFailureMessage(error.message)) {
              throw new PermanentUploadError(
                `Upsert permanent failure after conflict resolution: ${error.message}`,
                table,
                'PUT',
                error
              );
            }
            throw new UploadError(
              `Conflict resolution upsert failed: ${error.message}`,
              table,
              'PUT',
              error
            );
          }
          return;
        } else if (resolution.action === 'throw') {
          throw new ConflictError(
            `Conflict resolution strategy requested throw for ${table}:${entry.id}`,
            table,
            validatedPayload,
            serverRecord
          );
        }
      }
    }

    switch (op) {
      case UpdateType.PUT: {
        const onConflict = COMPOSITE_UNIQUE_TABLES[table] || 'id';
        const { error } = await this.upsertRow(table, validatedPayload, onConflict);
        if (error) {
          if (isPermanentUploadFailureMessage(error.message)) {
            throw new PermanentUploadError(
              `Upsert permanent failure: ${error.message}`,
              table,
              'PUT',
              error
            );
          }
          throw new UploadError(`Upsert failed: ${error.message}`, table, 'PUT', error);
        }
        break;
      }

      case UpdateType.PATCH: {
        const { error, count } = await this.updateRowById(
          table,
          entry.id,
          validatedPayload,
          'PATCH'
        );
        if (error) {
          if (isPermanentUploadFailureMessage(error.message)) {
            throw new PermanentUploadError(
              `Update permanent failure: ${error.message}`,
              table,
              'PATCH',
              error
            );
          }
          throw new UploadError(`Update failed: ${error.message}`, table, 'PATCH', error);
        }
        if (count === 0) {
          logger.warn(
            `Record not found for PATCH: ${table}:${entry.id}. Attempting upsert instead.`
          );
          const fullPayload = { ...validatedPayload, id: entry.id };
          const onConflict = COMPOSITE_UNIQUE_TABLES[table] || 'id';
          const { error: upsertError } = await this.upsertRow(table, fullPayload, onConflict);
          if (upsertError) {
            throw new UploadError(
              `Fallback upsert failed: ${upsertError.message}`,
              table,
              'PUT',
              upsertError
            );
          }
        }
        break;
      }

      case UpdateType.DELETE: {
        const { error } = await this.deleteRowById(table, entry.id);
        if (error) {
          if (isMissingSupabaseTableError(error.message)) {
            throw new PermanentUploadError(
              `Delete permanent failure: ${error.message}`,
              table,
              'DELETE',
              error
            );
          }
          throw new UploadError(`Delete failed: ${error.message}`, table, 'DELETE', error);
        }
        break;
      }

      default:
        throw new UploadError(`Unsupported operation: ${op}`, table, op);
    }
  }

  private isUuid(value: unknown): value is string {
    return (
      typeof value === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
    );
  }

  private validateUploadPayload(data: UploadPayload): UploadPayload {
    const validatedPayload: UploadPayload = {};
    Object.entries(data).forEach(([key, value]) => {
      if (
        typeof value !== 'undefined' &&
        typeof value !== 'function' &&
        typeof value !== 'symbol'
      ) {
        validatedPayload[key] = value;
      }
    });
    return validatedPayload;
  }

  private assertUploadPayloadOwnership(
    table: string,
    validatedPayload: UploadPayload,
    operation: 'PUT' | 'PATCH'
  ): void {
    if (table === 'user_profiles') {
      if (!this.isUuid(validatedPayload.id)) {
        throw new PermanentUploadError(
          'Refusing profile upload without valid auth UUID id',
          table,
          operation
        );
      }
      return;
    }
    if (!this.isUuid(validatedPayload.user_id)) {
      throw new PermanentUploadError(
        `Refusing upload of ${table} without valid user_id ownership`,
        table,
        operation
      );
    }
  }

  private async upsertRow(
    table: string,
    validatedPayload: UploadPayload,
    onConflict: string
  ): Promise<SupabaseWriteResult> {
    const safeTableName = validateColumnName(table);
    try {
      return await supabase
        .from(safeTableName)
        .upsert(validatedPayload, { onConflict, ignoreDuplicates: false });
    } catch (error: unknown) {
      throw new UploadError(
        `Upsert request failed: ${getErrorMessage(error)}`,
        table,
        'PUT',
        error
      );
    }
  }

  private async updateRowById(
    table: string,
    id: string,
    validatedPayload: UploadPayload,
    operation: 'PATCH'
  ): Promise<SupabaseMutationResult> {
    const safeTableName = validateColumnName(table);
    try {
      return await supabase
        .from(safeTableName)
        .update(validatedPayload, { count: 'exact' })
        .eq('id', id);
    } catch (error: unknown) {
      throw new UploadError(
        `Update request failed: ${getErrorMessage(error)}`,
        table,
        operation,
        error
      );
    }
  }

  private async deleteRowById(table: string, id: string): Promise<SupabaseMutationResult> {
    const safeTableName = validateColumnName(table);
    try {
      return await supabase.from(safeTableName).delete({ count: 'exact' }).eq('id', id);
    } catch (error: unknown) {
      throw new UploadError(
        `Delete request failed: ${getErrorMessage(error)}`,
        table,
        'DELETE',
        error
      );
    }
  }

  private filterGeneratedColumns(table: string, data: UploadPayload): UploadPayload {
    const globalExcludeColumns = ['_synced', 'version'];
    const filtered = { ...data };
    globalExcludeColumns.forEach((col) => {
      delete filtered[col];
    });
    return filtered;
  }

  private transformDataForSupabase(table: string, data: UploadPayload): UploadPayload {
    const transformed = { ...data };

    // Convert SQLite 0/1 integers to Postgres booleans for boolean fields
    const booleanColumns: Record<string, string[]> = {
      user_notification_preferences: ['email_enabled', 'push_enabled', 'quiet_hours_enabled'],
    };

    const cols = booleanColumns[table];
    if (cols) {
      cols.forEach((col) => {
        if (transformed[col] !== undefined && transformed[col] !== null) {
          transformed[col] =
            transformed[col] === 1 || transformed[col] === true || transformed[col] === 'true';
        }
      });
    }

    return transformed;
  }

  getStats() {
    return {
      ...this.uploadStats,
      successRate:
        this.uploadStats.totalUploads > 0
          ? (this.uploadStats.successfulUploads / this.uploadStats.totalUploads) * 100
          : 0,
    };
  }

  resetStats() {
    this.uploadStats = {
      totalUploads: 0,
      successfulUploads: 0,
      failedUploads: 0,
      totalRetries: 0,
    };
    logger.info('Upload statistics reset');
  }

  // Developer extensibility stubs:
  async forceResyncTable(
    db: AbstractPowerSyncDatabase,
    tableName: string,
    userId?: string
  ): Promise<{ synced: number; failed: number; errors: string[] }> {
    logger.info(`🔄 Force resyncing table: ${tableName}`);
    return { synced: 0, failed: 0, errors: [] };
  }

  async forceResyncAllTables(
    db: AbstractPowerSyncDatabase,
    userId: string
  ): Promise<Record<string, { synced: number; failed: number }>> {
    logger.info(`🔄 Force resyncing all tables for ${userId}`);
    return {};
  }
}

export { ConnectorError, AuthenticationError, UploadError, ConflictError };
