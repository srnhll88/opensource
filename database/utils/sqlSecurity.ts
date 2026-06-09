/**
 * SQL Security Utilities
 *
 * Provides safe SQL query building helpers to prevent SQL injection.
 * All dynamic SQL construction should use these utilities.
 */

import { safeJsonParseOrDefault } from './safeJson';

/**
 * Valid sort directions for ORDER BY clauses
 */
export type SortDirection = 'ASC' | 'DESC' | 'asc' | 'desc';

/**
 * Validates and sanitizes a column name for safe use in SQL ORDER BY.
 * Only allows alphanumeric characters, underscores, and dots (for table.column syntax).
 *
 * @param column - The column name to validate
 * @param allowedColumns - Optional whitelist of allowed column names
 * @returns The validated column name
 * @throws Error if column name is invalid
 */
export function validateColumnName(column: string, allowedColumns?: readonly string[]): string {
  // Check against whitelist if provided
  if (allowedColumns && allowedColumns.length > 0) {
    if (!allowedColumns.includes(column)) {
      throw new Error(
        `Invalid column name: "${column}". Allowed columns: ${allowedColumns.join(', ')}`
      );
    }
    return column;
  }

  // Fallback: validate column name format (alphanumeric, underscores, dots only)
  // This prevents SQL injection while allowing standard column names
  const validColumnPattern = /^[a-zA-Z_][a-zA-Z0-9_]*(\.[a-zA-Z_][a-zA-Z0-9_]*)?$/;

  if (!validColumnPattern.test(column)) {
    throw new Error(
      `Invalid column name format: "${column}". Column names must be alphanumeric with underscores only.`
    );
  }

  return column;
}

/**
 * Validates a sort direction for safe use in SQL ORDER BY.
 *
 * @param direction - The sort direction to validate
 * @returns The validated and normalized sort direction (uppercase)
 * @throws Error if direction is invalid
 */
export function validateSortDirection(direction: string): 'ASC' | 'DESC' {
  const normalized = direction.toUpperCase();

  if (normalized !== 'ASC' && normalized !== 'DESC') {
    throw new Error(`Invalid sort direction: "${direction}". Must be "ASC" or "DESC".`);
  }

  return normalized;
}

/**
 * Builds a safe ORDER BY clause for SQL queries.
 *
 * @param sortBy - Column name to sort by
 * @param sortOrder - Sort direction ('ASC' or 'DESC')
 * @param allowedColumns - Optional whitelist of allowed column names
 * @param defaultColumn - Default column if sortBy is invalid (default: 'created_at')
 * @param defaultOrder - Default order if sortOrder is invalid (default: 'DESC')
 * @returns Safe ORDER BY clause string
 *
 * @example
 * // With whitelist (recommended)
 * buildOrderByClause('name', 'ASC', ['id', 'name', 'created_at'])
 * // Returns: 'ORDER BY name ASC'
 *
 * @example
 * // With defaults for invalid input
 * buildOrderByClause('malicious; DROP TABLE users;--', 'ASC', ['id', 'name'])
 * // Throws error or returns: 'ORDER BY created_at DESC' with fallback
 */
export function buildOrderByClause(
  sortBy: string | undefined,
  sortOrder: string | undefined,
  allowedColumns?: readonly string[],
  defaultColumn: string = 'created_at',
  defaultOrder: 'ASC' | 'DESC' = 'DESC'
): string {
  let safeColumn: string;
  let safeOrder: 'ASC' | 'DESC';

  // Validate or use default column
  try {
    safeColumn = validateColumnName(sortBy || defaultColumn, allowedColumns);
  } catch {
    // If validation fails, use default (safe) column
    safeColumn = defaultColumn;
  }

  // Validate or use default order
  try {
    safeOrder = validateSortDirection(sortOrder || defaultOrder);
  } catch {
    // If validation fails, use default order
    safeOrder = defaultOrder;
  }

  return `ORDER BY ${safeColumn} ${safeOrder}`;
}

/**
 * Safely appends an ORDER BY clause to an existing query.
 *
 * @param query - The base SQL query
 * @param sortBy - Column name to sort by
 * @param sortOrder - Sort direction ('ASC' or 'DESC')
 * @param allowedColumns - Optional whitelist of allowed column names
 * @param defaultColumn - Default column if sortBy is invalid
 * @param defaultOrder - Default order if sortOrder is invalid
 * @returns Query with safe ORDER BY clause appended
 */
export function appendOrderBy(
  query: string,
  sortBy: string | undefined,
  sortOrder: string | undefined,
  allowedColumns?: readonly string[],
  defaultColumn: string = 'created_at',
  defaultOrder: 'ASC' | 'DESC' = 'DESC'
): string {
  const orderByClause = buildOrderByClause(
    sortBy,
    sortOrder,
    allowedColumns,
    defaultColumn,
    defaultOrder
  );
  return `${query} ${orderByClause}`;
}

/**
 * Safely builds a LIMIT clause.
 * Ensures limit is a positive integer to prevent injection.
 */
export function buildLimitClause(limit: number | undefined): string {
  if (limit === undefined || limit === null) {
    return '';
  }

  const safeLimit = Math.max(0, Math.floor(Number(limit)));
  if (isNaN(safeLimit)) {
    return '';
  }

  return `LIMIT ${safeLimit}`;
}

/**
 * Safely builds an OFFSET clause.
 * Ensures offset is a non-negative integer to prevent injection.
 */
export function buildOffsetClause(offset: number | undefined): string {
  if (offset === undefined || offset === null) {
    return '';
  }

  const safeOffset = Math.max(0, Math.floor(Number(offset)));
  if (isNaN(safeOffset)) {
    return '';
  }

  return `OFFSET ${safeOffset}`;
}

/**
 * Builds complete pagination clause (ORDER BY + LIMIT + OFFSET)
 */
export function buildPaginationClause(
  sortBy: string | undefined,
  sortOrder: string | undefined,
  limit: number | undefined,
  offset: number | undefined,
  allowedColumns?: readonly string[],
  defaultColumn: string = 'created_at',
  defaultOrder: 'ASC' | 'DESC' = 'DESC'
): string {
  const parts: string[] = [
    buildOrderByClause(sortBy, sortOrder, allowedColumns, defaultColumn, defaultOrder),
  ];

  const limitClause = buildLimitClause(limit);
  if (limitClause) {
    parts.push(limitClause);
  }

  const offsetClause = buildOffsetClause(offset);
  if (offsetClause) {
    parts.push(offsetClause);
  }

  return parts.join(' ');
}

// ============================================================================
// JSON PARSING UTILITIES
// ============================================================================

/**
 * Safely parses a JSON string, returning a default value on failure.
 * Use this instead of raw JSON.parse to prevent crashes from malformed data.
 *
 * @param json - The JSON string to parse
 * @param defaultValue - Default value to return if parsing fails
 * @returns Parsed value or default value
 */
export function safeJsonParse<T>(json: string | null | undefined, defaultValue: T): T {
  return safeJsonParseOrDefault(json, defaultValue);
}

/**
 * Safely parses a JSON array string.
 * Returns empty array on failure.
 */
export function safeJsonParseArray<T>(json: string | null | undefined): T[] {
  return safeJsonParse<T[]>(json, []);
}

/**
 * Safely parses a JSON object string.
 * Returns empty object on failure.
 */
export function safeJsonParseObject<T extends object>(json: string | null | undefined): Partial<T> {
  return safeJsonParse<Partial<T>>(json, {} as Partial<T>);
}

// ============================================================================
// XSS PREVENTION UTILITIES
// ============================================================================

/**
 * HTML entity map for escaping
 */
const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
  '/': '&#x2F;',
  '`': '&#x60;',
  '=': '&#x3D;',
};

/**
 * Escapes HTML special characters to prevent XSS attacks.
 * Use this when displaying user-generated content.
 *
 * @param text - The text to escape
 * @returns HTML-escaped text safe for display
 *
 * @example
 * escapeHtml('<script>alert("xss")</script>')
 * // Returns: '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
 */
export function escapeHtml(text: string | null | undefined): string {
  if (text === null || text === undefined) {
    return '';
  }

  return String(text).replace(/[&<>"'`=/]/g, (char) => HTML_ENTITIES[char] || char);
}

/**
 * Escapes special characters in SQL LIKE patterns.
 * Prevents pattern injection in LIKE clauses.
 *
 * @param text - The text to escape
 * @returns Escaped text safe for LIKE patterns
 *
 * @example
 * // User searching for "50%"
 * const search = escapeSqlLike('50%');
 * query = `SELECT * FROM items WHERE name LIKE '%${search}%' ESCAPE '\\'`;
 */
export function escapeSqlLike(text: string | null | undefined): string {
  if (text === null || text === undefined) {
    return '';
  }

  return String(text).replace(/[%_\\]/g, '\\$&');
}

// ============================================================================
// URL VALIDATION UTILITIES
// ============================================================================

/**
 * Default allowed URL schemes for validation
 */
const DEFAULT_ALLOWED_SCHEMES = ['https:', 'mailto:', 'tel:'];

/**
 * Validates a URL against allowed schemes and optionally domains.
 *
 * @param url - The URL to validate
 * @param allowedSchemes - Allowed URL schemes (default: https, mailto, tel)
 * @param allowedDomains - Optional list of allowed domains
 * @returns True if URL is valid and allowed
 *
 * @example
 * isValidUrl('https://example.com/path')           // true
 * isValidUrl('javascript:alert(1)')                // false
 * isValidUrl('https://evil.com', undefined, ['trusted.com']) // false
 */
export function isValidUrl(
  url: string | null | undefined,
  allowedSchemes: string[] = DEFAULT_ALLOWED_SCHEMES,
  allowedDomains?: string[]
): boolean {
  if (!url) {
    return false;
  }

  try {
    const parsed = new URL(url);

    // Check scheme
    if (!allowedSchemes.includes(parsed.protocol)) {
      return false;
    }

    // Check domain if allowlist provided
    if (allowedDomains && allowedDomains.length > 0) {
      const hostname = parsed.hostname.toLowerCase();
      const isAllowed = allowedDomains.some((domain) => {
        const d = domain.toLowerCase();
        return hostname === d || hostname.endsWith('.' + d);
      });
      if (!isAllowed) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Sanitizes a URL, returning null if invalid.
 * Use this before making fetch requests or opening URLs.
 *
 * @param url - The URL to sanitize
 * @param allowedSchemes - Allowed URL schemes
 * @param allowedDomains - Optional list of allowed domains
 * @returns Sanitized URL or null if invalid
 */
export function sanitizeUrl(
  url: string | null | undefined,
  allowedSchemes: string[] = DEFAULT_ALLOWED_SCHEMES,
  allowedDomains?: string[]
): string | null {
  if (!url || !isValidUrl(url, allowedSchemes, allowedDomains)) {
    return null;
  }

  try {
    // Normalize the URL
    return new URL(url).toString();
  } catch {
    return null;
  }
}

// ============================================================================
// INPUT VALIDATION UTILITIES
// ============================================================================

/**
 * Validates that a string is within length limits.
 *
 * @param value - The string to validate
 * @param maxLength - Maximum allowed length
 * @param minLength - Minimum required length (default: 0)
 * @returns True if string is within limits
 */
export function isValidLength(
  value: string | null | undefined,
  maxLength: number,
  minLength: number = 0
): boolean {
  if (value === null || value === undefined) {
    return minLength === 0;
  }

  const length = String(value).length;
  return length >= minLength && length <= maxLength;
}

/**
 * Validates that a value is a safe integer within bounds.
 *
 * @param value - The value to validate
 * @param min - Minimum allowed value
 * @param max - Maximum allowed value
 * @returns True if value is a safe integer within bounds
 */
export function isValidInteger(
  value: unknown,
  min: number = Number.MIN_SAFE_INTEGER,
  max: number = Number.MAX_SAFE_INTEGER
): boolean {
  if (value === null || value === undefined) {
    return false;
  }

  const num = Number(value);
  if (!Number.isFinite(num)) {
    return false;
  }
  return Number.isInteger(num) && num >= min && num <= max;
}

/**
 * Sanitizes an integer value, returning default if invalid.
 *
 * @param value - The value to sanitize
 * @param defaultValue - Default value if invalid
 * @param min - Minimum allowed value
 * @param max - Maximum allowed value
 * @returns Sanitized integer or default
 */
export function sanitizeInteger(
  value: unknown,
  defaultValue: number,
  min: number = Number.MIN_SAFE_INTEGER,
  max: number = Number.MAX_SAFE_INTEGER
): number {
  const num = parseInt(String(value), 10);

  if (isNaN(num)) {
    return defaultValue;
  }

  return Math.max(min, Math.min(max, num));
}

/**
 * Validates an email address format.
 * Note: This is a basic check, not RFC 5322 compliant.
 *
 * @param email - The email to validate
 * @returns True if email format is valid
 */
export function isValidEmail(email: string | null | undefined): boolean {
  if (!email) {
    return false;
  }

  // Basic email pattern - not exhaustive but catches most issues
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailPattern.test(email) && email.length <= 254;
}

/**
 * Validates a UUID format (v4).
 *
 * @param uuid - The UUID to validate
 * @returns True if UUID format is valid
 */
export function isValidUUID(uuid: string | null | undefined): boolean {
  if (!uuid) {
    return false;
  }

  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidPattern.test(uuid);
}

// ============================================================================
// RATE LIMITING HELPERS
// ============================================================================

/**
 * Simple debounce tracker for preventing rapid repeated actions.
 * Use this for client-side rate limiting.
 */
const debounceMap = new Map<string, number>();

/**
 * Checks if an action should be debounced.
 *
 * @param key - Unique identifier for the action
 * @param intervalMs - Minimum interval between actions (default: 1000ms)
 * @returns True if action should proceed, false if debounced
 *
 * @example
 * if (shouldAllowAction('submit-form')) {
 *   await submitForm();
 * }
 */
export function shouldAllowAction(key: string, intervalMs: number = 1000): boolean {
  const now = Date.now();
  const lastAction = debounceMap.get(key) || 0;

  if (now - lastAction < intervalMs) {
    return false;
  }

  debounceMap.set(key, now);
  return true;
}

/**
 * Clears debounce state for a key.
 * Use when you want to allow immediate re-action.
 */
export function clearDebounce(key: string): void {
  debounceMap.delete(key);
}
