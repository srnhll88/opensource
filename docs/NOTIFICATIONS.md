# Enterprise Notification System v4.0

> High-performance, offline-capable notification system featuring smart scheduling, AB testing, geofencing, sound management, and comprehensive templating.

---

## 1. Overview & Architecture

The template features a unified notification manager that bridges native device alerts (via `expo-notifications`) with serverless push triggers. Writes to the notification queue are local-first, allowing the application to schedule reminders even without internet connectivity.

```
┌─────────────────────────────────────────────────────────┐
│                      App Interface                      │
└────────────────────────────┬────────────────────────────┘
                             │ dispatch
                             ▼
┌─────────────────────────────────────────────────────────┐
│                  Notification Context                   │
└────────────────────────────┬────────────────────────────┘
                             │
     ┌───────────────────────┼───────────────────────┐
     ▼                       ▼                       ▼
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│ Push Token   │      │ Sound        │      │ Geofencing   │
│ Service      │      │ Manager      │      │ Service      │
└──────────────┘      └──────────────┘      └──────────────┘
```

---

## 2. The 16 Notification Services

The system is powered by 16 cohesive TypeScript services located in `notifications/services/`:

1. **`NotificationQueueService.ts`**: The local FIFO queue that buffers outgoing logs and alerts prior to sync.
2. **`SoundManager.ts`**: Handles audio playbacks, custom notification sound mappings, and system volume settings.
3. **`DeepLinkService.ts`**: Directs app opening routing parameters to open specific screens (e.g. user profiles or settings stacks).
4. **`ABTestingService.ts`**: Implements experiment variants on title and description copies to measure response CTR.
5. **`GeofenceService.ts`**: Interfaces with location services to trigger local reminders upon arriving or departing from specific coordinates.
6. **`AccessibilityService.ts`**: Optimizes alert dispatching for screen reader vocalizations, ensuring high usability.
7. **`SnoozeService.ts`**: Allows quick postponements of active alerts by 15-minute, 1-hour, or tomorrow offsets.
8. **`PreferencesGateService.ts`**: Filters alerts based on individual user preference toggles.
9. **`DigestService.ts`**: Aggregates similar events into single daily/weekly digests instead of spamming individual pushes.
10. **`RateLimitService.ts`**: Enforces strict cooling-off periods to ensure no system module triggers more than 3 notifications per hour.
11. **`SmartSchedulingService.ts`**: Analyzes historical user activity patterns to predict the best hour of day to send pushes.
12. **`SmartBatchingService.ts`**: Bundles micro-updates together for network efficiency when battery levels are low.
13. **`SyncService.ts`**: Syncs read/unread statuses and tokens to the cloud backend.
14. **`NotificationActionsService.ts`**: Maps interactive action buttons to deep linking behaviors.
15. **`GroupingService.ts`**: Manages visual stacking/collapsing of notifications on iOS and Android notification drawers.
16. **`SoundManager.ts`**: Stub for sound files registration and device system defaults check.

---

## 3. Template Catalog & Localization

Notification templates are defined statically in `notifications/templates/NotificationTemplates.ts`.

Templates support localization keys matching our translations namespace:

- **System Update Template**:
  - **Key**: `notifications.system_update`
  - **EN**: `"Version {{version}} of {{appName}} is now available."`
  - **TR**: `"{{appName}} uygulamasının {{version}} sürümü şu anda yayında."`

---

## 4. Push Token Management & RLS

When a user enables push notifications:

1. `PushTokenService` prompts for native OS permissions.
2. If granted, the device token is recorded in the local database.
3. The token is synced via PowerSync to the `push_tokens` table in Supabase.
4. Supabase Row Level Security (RLS) ensures that push tokens are only readable/writable by the owner:
   ```sql
   CREATE POLICY "Users can only manage their own tokens" ON public.push_tokens
       FOR ALL USING (auth.uid() = user_id);
   ```
