/**
 * PowerSync Database Exports
 *
 * Central export point for all database-related functionality
 */

import { randomUUID } from 'expo-crypto';

// Core PowerSync exports
export {
  powerSync,
  initPowerSync,
  disconnectPowerSync,
  getPowerSync,
  isPowerSyncInitialized,
  clearUploadQueue,
  forceResyncAllData,
  forceResyncTable,
  getConnector,
  debugDatabaseContents,
  forceReconnect,
} from './powersync';

// Schema exports
export { AppSchema } from './schema';

// Connector exports
export {
  SupabaseConnector,
  ConnectorError,
  AuthenticationError,
  UploadError,
  ConflictError,
} from './connector';

// Provider export
export { PowerSyncProvider } from './PowerSyncProvider';

// Reset utilities
export {
  resetPowerSyncDatabase,
  clearPendingChanges,
  deleteCorruptedRecord,
} from './resetPowerSync';

// Type exports from schemas
export type { UserProfileRow } from './schemas/auth.schema';
export type {
  PushTokenRow,
  NotificationQueueRow,
  UserNotificationPreferencesRow,
} from './schemas/notifications.schema';

// SQL Security utilities - USE THESE FOR ALL DYNAMIC SQL
export {
  validateColumnName,
  validateSortDirection,
  buildOrderByClause,
  appendOrderBy,
  buildLimitClause,
  buildOffsetClause,
  buildPaginationClause,
} from './utils/sqlSecurity';
export type { SortDirection } from './utils/sqlSecurity';

// Shared UUID helper for services
export const uuid = (): string => randomUUID();
