/**
 * Observability bootstrap. Telemetry is OPT-IN and OFF by default:
 * if EXPO_PUBLIC_SENTRY_DSN is empty, every function here is a safe no-op.
 *
 * Wire-up (see Task 03):
 *   - Call initObservability() at the very top of App.js.
 *   - It registers a transport on the shared logger so log.warn/log.error are reported.
 *   - ErrorBoundary + the PowerSync connector add exceptions/breadcrumbs.
 *
 * Install: npx expo install @sentry/react-native
 * Add the Sentry Expo plugin to app.json and configure source maps in eas.json.
 */

import Constants from 'expo-constants';
import { logger, type LogRecord } from '../shared/logger';

// Lazy import keeps the SDK out of the bundle path when telemetry is disabled.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let Sentry: any = null;

const DSN = process.env.EXPO_PUBLIC_SENTRY_DSN || '';
export const isObservabilityEnabled = (): boolean => DSN.length > 0;

export function initObservability(): void {
  if (!isObservabilityEnabled()) {
    logger.child('Observability').info('Telemetry disabled (no DSN set)');
    return;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
    Sentry = require('@sentry/react-native');

    Sentry.init({
      dsn: DSN,
      // Conservative defaults; tune per environment.
      tracesSampleRate: process.env.EXPO_PUBLIC_APP_VARIANT === 'production' ? 0.1 : 1.0,
      enableAutoSessionTracking: true,
      // Scrub PII before anything leaves the device.
      sendDefaultPii: false,
      release: Constants.expoConfig?.version ?? 'unknown',
      dist: String(
        Constants.expoConfig?.ios?.buildNumber ?? Constants.expoConfig?.android?.versionCode ?? '0'
      ),
      beforeSend(event: Record<string, unknown>) {
        // Defense in depth: drop obvious auth headers if present.
        try {
          const req = (event as any).request;
          if (req?.headers) delete req.headers.Authorization;
        } catch {
          /* noop */
        }
        return event;
      },
    });

    // Bridge the logger -> Sentry (Task 02 + 03).
    logger.addTransport((record: LogRecord) => {
      if (!Sentry) return;
      Sentry.setTag('namespace', record.namespace);
      if (record.level === 'error') {
        Sentry.captureException(new Error(record.message), { extra: record.context });
      } else if (record.level === 'warn') {
        Sentry.captureMessage(record.message, 'warning');
      } else {
        Sentry.addBreadcrumb({
          category: record.namespace,
          message: record.message,
          level: record.level,
          data: record.context,
        });
      }
    });

    logger.child('Observability').info('Telemetry enabled');
  } catch (err) {
    logger.child('Observability').warn('Failed to initialize telemetry', { err: String(err) });
  }
}

export function captureException(error: unknown, context?: Record<string, unknown>): void {
  if (Sentry) Sentry.captureException(error, context ? { extra: context } : undefined);
}

export function addBreadcrumb(
  category: string,
  message: string,
  data?: Record<string, unknown>
): void {
  if (Sentry) Sentry.addBreadcrumb({ category, message, data });
}
