/**
 * Structured, level-aware logger with secret redaction and pluggable transports.
 *
 * Goal: replace the ~672 raw `console.*` calls scattered across the app with a single
 * chokepoint that supports log levels, namespaces, PII/secret redaction, and a transport
 * hook that observability (Sentry, Task 03) can attach to.
 *
 * Usage:
 *   import { logger } from '@/shared/logger';
 *   const log = logger.child('PowerSync:Connector');
 *   log.info('Upload complete', { table: 'tasks', rows: 3 });
 *
 * Configure the minimum level with EXPO_PUBLIC_LOG_LEVEL (debug|info|warn|error).
 * Defaults: 'debug' in __DEV__, 'warn' in production.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogRecord {
  level: LogLevel;
  namespace: string;
  message: string;
  context?: Record<string, unknown>;
  timestamp: number;
}

export type LogTransport = (record: LogRecord) => void;

const LEVEL_WEIGHT: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

// Keys whose values must never be logged in clear text.
const REDACT_KEY =
  /(token|key|secret|password|passwd|authorization|auth|email|apikey|access_token|refresh_token|dsn)/i;
const REDACTED = '[REDACTED]';

function resolveDefaultLevel(): LogLevel {
  const env = (process.env.EXPO_PUBLIC_LOG_LEVEL || '').toLowerCase() as LogLevel;
  if (env in LEVEL_WEIGHT) return env;
  // eslint-disable-next-line no-undef
  return typeof __DEV__ !== 'undefined' && __DEV__ ? 'debug' : 'warn';
}

/** Recursively redact secret-like fields. Cycle-safe and depth-limited. */
export function redact(value: unknown, depth = 0, seen = new WeakSet<object>()): unknown {
  if (depth > 6 || value === null || typeof value !== 'object') return value;
  if (seen.has(value as object)) return '[Circular]';
  seen.add(value as object);

  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1, seen));

  if (value instanceof Error) {
    const errObj: Record<string, unknown> = {
      name: value.name,
      message: value.message,
      stack: value.stack,
    };
    for (const [k, v] of Object.entries(value)) {
      errObj[k] = REDACT_KEY.test(k) ? REDACTED : redact(v, depth + 1, seen);
    }
    return errObj;
  }

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = REDACT_KEY.test(k) ? REDACTED : redact(v, depth + 1, seen);
  }
  return out;
}

class Logger {
  private minLevel: LogLevel;
  private readonly transports: LogTransport[] = [];

  constructor(
    private readonly namespace: string = 'app',
    minLevel: LogLevel = resolveDefaultLevel()
  ) {
    this.minLevel = minLevel;
  }

  /** Create a namespaced child logger that shares this logger's transports. */
  child(namespace: string): Logger {
    const ns = this.namespace === 'app' ? namespace : `${this.namespace}:${namespace}`;
    const child = new Logger(ns, this.minLevel);
    // Share transports by reference so a single addTransport() reaches all children.
    (child as unknown as { transports: LogTransport[] }).transports.push(...this.transports);
    return child;
  }

  setLevel(level: LogLevel): void {
    this.minLevel = level;
  }

  /** Register a transport (e.g. Sentry). Called by observability bootstrap. */
  addTransport(transport: LogTransport): void {
    this.transports.push(transport);
  }

  private emit(level: LogLevel, message: string, context?: any): void {
    if (LEVEL_WEIGHT[level] < LEVEL_WEIGHT[this.minLevel]) return;

    let parsedContext: Record<string, unknown> | undefined = undefined;
    if (context !== undefined) {
      if (typeof context === 'object' && context !== null) {
        parsedContext = redact(context) as Record<string, unknown>;
      } else {
        parsedContext = { value: context };
      }
    }

    const record: LogRecord = {
      level,
      namespace: this.namespace,
      message,
      context: parsedContext,
      timestamp: Date.now(),
    };

    // Console output (kept for local DX). This is the ONLY sanctioned console usage.
    const prefix = `[${this.namespace}]`;
    // eslint-disable-next-line no-console
    const sink = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
    sink(prefix, message, record.context ?? '');

    for (const transport of this.transports) {
      try {
        transport(record);
      } catch {
        // Never let a transport failure crash the app.
      }
    }
  }

  debug(message: string, context?: any): void {
    this.emit('debug', message, context);
  }
  info(message: string, context?: any): void {
    this.emit('info', message, context);
  }
  warn(message: string, context?: any): void {
    this.emit('warn', message, context);
  }
  error(message: string, context?: any): void {
    this.emit('error', message, context);
  }
}

export const logger = new Logger();
export type { Logger };
