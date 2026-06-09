# Observability & Telemetry

This document outlines the observability architecture, telemetry collection, and privacy controls implemented in the **Expo Local-First Starter Kit**.

---

## 🔒 Privacy & Opt-In Policy

1. **Opt-In and Off by Default:** Telemetry is completely optional. If the environment variable `EXPO_PUBLIC_SENTRY_DSN` is not defined or is empty, the entire observability layer resolves to safe, zero-overhead no-ops.
2. **Local Development Isolation:** In local development (unless you explicitly configure a DSN), no telemetry or usage statistics leave your device or developer workstation.
3. **GDPR and CCPA Compliance:** All telemetry data is processed in accordance with privacy regulations. By default, **no personally identifiable information (PII)** is transmitted.

---

## 🛠️ Telemetry Architecture

We use **Sentry** (`@sentry/react-native`) for crash reporting, runtime error logging, and performance telemetry. The integration is decoupled via `observability/sentry.ts`.

### 1. Sentry Bootstrap & Lazy Loading

The SDK is imported dynamically only when a Sentry DSN is present, avoiding any overhead in environments where telemetry is disabled.

```typescript
import { initObservability } from './observability/sentry';

// Called at the entry point in App.js
initObservability();
```

### 2. Client-Side Data Scrubbing (Defense in Depth)

Before any event is sent to Sentry, the payload is parsed and scrubbed to prevent accidental leaks of authentication headers or passwords.

- **PII Filter:** `sendDefaultPii` is set to `false`.
- **Header Scrubbing:** The `beforeSend` hook automatically drops the `Authorization` header from outgoing requests if present.
- **Logger Redaction:** Our unified logging transport recursively redacts any object keys matching `/(token|key|secret|password|authorization|email)/i` with `[REDACTED]` prior to telemetry submission.

### 3. Log-to-Sentry Bridging

Our level-aware logging system (`shared/logger.ts`) is bridged to Sentry as a transport:

- `log.error` automatically triggers `Sentry.captureException`.
- `log.warn` automatically triggers `Sentry.captureMessage` as a warning.
- `log.info` and below are captured as **breadcrumbs** so that the logs preceding a crash are attached to the Sentry issue for easy diagnosis.

---

## 🚀 Setup & Configuration

### Step 1: Environment Variables

Add your Sentry DSN to your `.env` file:

```env
EXPO_PUBLIC_SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id
```

### Step 2: Configure EAS Build for Source Maps

To get readable stack traces in Sentry, configure source maps during EAS builds.

1. Ensure the `@sentry/react-native` plugin is active in `app.json`:
   ```json
   "plugins": [
     "@sentry/react-native"
   ]
   ```
2. Update your `sentry` project configurations in `app.json` under the `extra` block:
   ```json
   "extra": {
     "sentry": {
       "organization": "your-sentry-organization-slug",
       "project": "your-sentry-project-slug"
     }
   }
   ```
3. Set your Sentry authentication token in the Expo Application Services (EAS) environment secrets as `SENTRY_AUTH_TOKEN`. During compilation, the Expo build plugin will automatically generate and upload sourcemaps to Sentry.

---

## 🐳 Self-Hosting & Alternatives

If you prefer not to use Sentry's cloud platform:

- **Self-Hosted Sentry (GlitchTip / Sentry On-Premise):** The Sentry SDK is compatible with self-hosted open-source Sentry instances and [GlitchTip](https://glitchtip.com/). Simply point `EXPO_PUBLIC_SENTRY_DSN` to your self-hosted endpoint.
- **Custom Telemetry Transport:** You can replace `observability/sentry.ts` with a custom transport linked to your own log aggregation endpoint (e.g., Logstash, Grafana Loki, or Datadog) by hooking into `logger.addTransport()` in `shared/logger.ts`.
