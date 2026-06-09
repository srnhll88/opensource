/**
 * Database query helpers following Postgres AI agent best practices
 */

import { logger } from '../../shared/logger';

const log = logger.child('queryHelpers');

import { safeJsonParseOrDefault } from './safeJson';
import { validateColumnName } from './sqlSecurity';

export interface PaginationOptions {
  limit?: number;
  offset?: number;
  cursor?: string; // ID-based cursor for better performance
}

export interface PaginatedResult<T> {
  data: T[];
  hasMore: boolean;
  nextCursor?: string;
  total?: number;
}

/**
 * Build pagination clause for SQL queries
 * Prefer cursor-based over offset for large datasets
 */
export function buildPaginationClause(options: PaginationOptions = {}): {
  clause: string;
  params: unknown[];
} {
  const limit = Math.min(options.limit || 50, 1000); // Max 1000 items

  if (options.cursor) {
    // Cursor-based pagination (more efficient for large datasets)
    return {
      clause: 'AND id > ? ORDER BY id ASC LIMIT ?',
      params: [options.cursor, limit + 1], // +1 to check hasMore
    };
  }

  // Offset-based pagination (simpler but slower)
  const offset = options.offset || 0;
  return {
    clause: 'ORDER BY created_at DESC LIMIT ? OFFSET ?',
    params: [limit + 1, offset],
  };
}

/**
 * Process paginated query results
 */
export function processPaginatedResults<T extends { id: string }>(
  rows: T[],
  limit: number = 50
): PaginatedResult<T> {
  const hasMore = rows.length > limit;
  const data = hasMore ? rows.slice(0, limit) : rows;
  const lastItem = data.length > 0 ? data[data.length - 1] : undefined;
  const nextCursor = hasMore && lastItem ? lastItem.id : undefined;

  return {
    data,
    hasMore,
    nextCursor,
  };
}

/**
 * Build safe ORDER BY clause from user input
 * Prevents SQL injection in dynamic sorting
 */
export function buildOrderByClause(
  sortColumn: string,
  sortDirection: 'ASC' | 'DESC' = 'DESC',
  allowedColumns: string[]
): string {
  // Whitelist validation
  if (!allowedColumns.includes(sortColumn)) {
    throw new Error(`Invalid sort column: ${sortColumn}`);
  }

  // Sanitize column name (alphanumeric + underscore only)
  if (!/^[a-zA-Z0-9_]+$/.test(sortColumn)) {
    throw new Error(`Invalid column name format: ${sortColumn}`);
  }

  return `ORDER BY ${sortColumn} ${sortDirection}`;
}

/**
 * Build date range filter for efficient queries
 * Uses indexes on date columns
 */
export function buildDateRangeFilter(
  dateColumn: string,
  startDate?: string,
  endDate?: string
): { clause: string; params: unknown[] } {
  const safeDateColumn = validateColumnName(dateColumn);
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (startDate) {
    clauses.push(`${safeDateColumn} >= ?`);
    params.push(startDate);
  }

  if (endDate) {
    clauses.push(`${safeDateColumn} <= ?`);
    params.push(endDate);
  }

  return {
    clause: clauses.length > 0 ? `AND ${clauses.join(' AND ')}` : '',
    params,
  };
}

/**
 * Batch operations helper
 * Limits batch size to prevent memory issues
 */
export const BATCH_SIZE = 500;

export function chunkArray<T>(array: T[], size: number = BATCH_SIZE): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * Build bulk insert query with placeholders
 * @example
 * const { query, params } = buildBulkInsert('tasks', ['id', 'name'], items);
 * await tx.execute(query, params);
 */
export function buildBulkInsert(
  tableName: string,
  columns: string[],
  items: unknown[][]
): { query: string; params: unknown[] } {
  if (items.length === 0) {
    throw new Error('Cannot bulk insert empty array');
  }

  if (items.length > BATCH_SIZE) {
    log.warn(`Bulk insert exceeds recommended batch size (${BATCH_SIZE}). Consider chunking.`);
  }

  if (columns.length === 0) {
    throw new Error('Cannot bulk insert without columns');
  }

  const safeTableName = validateColumnName(tableName);
  const safeColumns = columns.map((column) => validateColumnName(column));

  for (const row of items) {
    if (row.length !== safeColumns.length) {
      throw new Error('Bulk insert row length must match column length');
    }
  }

  const rowPlaceholders = ['(', safeColumns.map(() => '?').join(', '), ')'].join('');
  const placeholders = items.map(() => rowPlaceholders).join(', ');
  const columnList = ['(', safeColumns.join(', '), ')'].join('');
  const query = ['INSERT INTO', safeTableName, columnList, 'VALUES', placeholders].join(' ');
  const params = items.flat();

  return { query, params };
}

/**
 * Safely parse JSON columns
 * Handles malformed JSON gracefully
 */
export function safeJsonParse<T>(value: string | null, fallback: T): T {
  return safeJsonParseOrDefault(value, fallback);
}

/**
 * Build full-text search clause
 * Uses SQLite-compatible LIKE for text search (works offline with PowerSync)
 */
export function buildFullTextSearch(
  searchTerm: string,
  columns: string[]
): { clause: string; params: unknown[] } {
  if (!searchTerm.trim()) {
    return { clause: '', params: [] };
  }

  const terms = searchTerm.trim().split(/\s+/).filter(Boolean);

  if (terms.length === 0 || columns.length === 0) {
    return { clause: '', params: [] };
  }

  const safeColumns = columns.map((column) => validateColumnName(column));

  // Each term must match at least one column (AND between terms, OR between columns)
  const termClauses: string[] = [];
  const params: unknown[] = [];

  for (const term of terms) {
    const colConditions = safeColumns.map((col) => `${col} LIKE ?`).join(' OR ');
    termClauses.push(`(${colConditions})`);
    for (const _ of safeColumns) {
      params.push(`%${term}%`);
    }
  }

  return {
    clause: `AND (${termClauses.join(' AND ')})`,
    params,
  };
}
