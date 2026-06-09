/**
 * Conflict Resolution Strategies for PowerSync Offline Sync
 */

export type ConflictResolution = {
  action: 'upsert' | 'skip' | 'throw';
  resolvedData?: any;
};

export type ConflictStrategy = (local: any, server: any) => ConflictResolution;

/**
 * Server Wins: Local changes are discarded.
 */
export const serverWins: ConflictStrategy = (_local, _server) => {
  return { action: 'skip' };
};

/**
 * Client Wins: Server changes are overwritten with local data.
 */
export const clientWins: ConflictStrategy = (local, _server) => {
  return { action: 'upsert', resolvedData: local };
};

/**
 * Last Write Wins (LWW): Compares updated_at (or created_at) timestamps.
 * If local timestamp is equal or newer, client wins. Otherwise, server wins.
 */
export const lastWriteWins: ConflictStrategy = (local, server) => {
  const localTime = new Date(local?.updated_at || local?.created_at || 0).getTime();
  const serverTime = new Date(server?.updated_at || server?.created_at || 0).getTime();

  if (localTime >= serverTime) {
    return { action: 'upsert', resolvedData: local };
  }
  return { action: 'skip' };
};

/**
 * Field Level Merge: Merges individual fields. Local fields take precedence.
 * If local updated_at is newer, it is preserved.
 */
export const fieldLevelMerge: ConflictStrategy = (local, server) => {
  const merged = { ...server, ...local };

  const localTime = new Date(local?.updated_at || 0).getTime();
  const serverTime = new Date(server?.updated_at || 0).getTime();

  if (localTime > serverTime) {
    merged.updated_at = local.updated_at;
  } else if (serverTime > 0) {
    merged.updated_at = server.updated_at;
  }

  return { action: 'upsert', resolvedData: merged };
};

/**
 * Pluggable conflict strategy map by table name
 */
export const TABLE_CONFLICT_STRATEGIES: Record<string, ConflictStrategy> = {
  user_profiles: lastWriteWins,
  push_tokens: clientWins,
  notification_queue: serverWins,
  user_notification_preferences: fieldLevelMerge,
  tasks: lastWriteWins,
};

/**
 * Resolve a conflict based on table configuration
 */
export function resolveConflict(table: string, local: any, server: any): ConflictResolution {
  const strategy = TABLE_CONFLICT_STRATEGIES[table] || lastWriteWins;
  return strategy(local, server);
}
