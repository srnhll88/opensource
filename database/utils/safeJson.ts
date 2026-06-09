/**
 * Safe JSON Parsing Utilities
 *
 * Provides safe alternatives to JSON.parse that handle errors gracefully
 * instead of throwing exceptions.
 */

/**
 * Safely parse a JSON string with a fallback value.
 * Returns the fallback if the input is null, undefined, or invalid JSON.
 *
 * @param jsonString - The JSON string to parse
 * @param fallback - Value to return if parsing fails (default: null)
 * @returns Parsed value or fallback
 *
 * @example
 * // Returns parsed array or empty array if invalid
 * const tags = safeJsonParse<string[]>(row.tags, []);
 *
 * @example
 * // Returns parsed object or null if invalid
 * const config = safeJsonParse<Config>(row.config);
 */
export function safeJsonParse<T>(
  jsonString: string | null | undefined,
  fallback: T | null = null
): T | null {
  if (jsonString === null || jsonString === undefined || jsonString === '') {
    return fallback;
  }

  try {
    return JSON.parse(jsonString) as T;
  } catch {
    return fallback;
  }
}

/**
 * Safely parse a JSON string, returning a default value of the specified type.
 * This is a stricter version that always returns the fallback type.
 *
 * @param jsonString - The JSON string to parse
 * @param fallback - Value to return if parsing fails (required)
 * @returns Parsed value or fallback (never null)
 *
 * @example
 * // Always returns a string array
 * const tags = safeJsonParseOrDefault<string[]>(row.tags, []);
 */
export function safeJsonParseOrDefault<T>(jsonString: string | null | undefined, fallback: T): T {
  const parsed = safeJsonParse<T>(jsonString, fallback);
  return parsed === null ? fallback : parsed;
}

/**
 * Safely stringify an object to JSON.
 * Returns null if stringification fails.
 *
 * @param value - The value to stringify
 * @returns JSON string or null if failed
 */
export function safeJsonStringify(value: unknown): string | null {
  try {
    return JSON.stringify(value);
  } catch {
    return null;
  }
}
