/**
 * Edge Function: send-batch-notifications
 *
 * Batched push notification sender - invoked by pg_cron or manually
 * Processes notification_queue and sends via Expo Push API
 *
 * Cost-optimized: 1 invocation → 1000+ notifications
 */

// @ts-nocheck
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

// Expo Push API endpoint
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

// Batch size for Expo (max 100 per request)
const EXPO_BATCH_SIZE = 100;

// Max notifications to process per invocation
const MAX_NOTIFICATIONS_PER_RUN = 1000;

interface NotificationPayload {
  id: string;
  user_id: string;
  notification_type: string;
  priority: number;
  title: string;
  body: string;
  data: Record<string, unknown>;
  deep_link: string | null;
  push_token: string;
  platform: string;
}

interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  priority?: 'default' | 'normal' | 'high';
  sound?: 'default' | null;
  badge?: number;
  channelId?: string;
  categoryId?: string;
}

interface ExpoPushTicket {
  id?: string;
  status: 'ok' | 'error';
  message?: string;
  details?: {
    error?: string;
  };
}

function getExpectedCronSecret(): string | null {
  return (
    Deno.env.get('BATCH_NOTIFICATIONS_CRON_SECRET') ||
    Deno.env.get('CRON_SECRET') ||
    Deno.env.get('EDGE_FUNCTION_SECRET') ||
    null
  );
}

function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader) {
    return null;
  }

  const [scheme, token] = authHeader.trim().split(/\s+/, 2);
  if (!/^Bearer$/i.test(scheme || '') || !token) {
    return null;
  }

  return token.trim();
}

function isAuthorizedBatchRequest(req: Request): boolean {
  const expectedSecret = getExpectedCronSecret();
  if (!expectedSecret) {
    return false;
  }

  const cronSecretHeader = req.headers.get('x-cron-secret')?.trim();
  const bearerToken = extractBearerToken(req.headers.get('Authorization'));

  return cronSecretHeader === expectedSecret || bearerToken === expectedSecret;
}

Deno.serve(async (req: Request) => {
  try {
    if (!isAuthorizedBatchRequest(req)) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Parse optional parameters
    const url = new URL(req.url);
    const notificationTypes = url.searchParams.get('types')?.split(',');
    const limit = Math.min(
      parseInt(url.searchParams.get('limit') || String(MAX_NOTIFICATIONS_PER_RUN)),
      MAX_NOTIFICATIONS_PER_RUN
    );

    // Create Supabase client with service role
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log(`[BatchNotify] Starting batch send, limit: ${limit}`);

    // Get pending notifications using the helper function
    const { data: notifications, error: fetchError } = await supabase.rpc(
      'get_pending_notifications',
      {
        p_limit: limit,
        p_types: notificationTypes || null,
      }
    );

    if (fetchError) {
      console.error('[BatchNotify] Fetch error:', fetchError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch notifications', details: fetchError }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!notifications || notifications.length === 0) {
      console.log('[BatchNotify] No pending notifications');
      return new Response(JSON.stringify({ message: 'No pending notifications', processed: 0 }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    console.log(`[BatchNotify] Found ${notifications.length} pending notifications`);

    // Lock notifications for processing
    const notificationIds = notifications.map((n: NotificationPayload) => n.id);
    await supabase.rpc('lock_notifications_for_processing', { p_ids: notificationIds });

    // Prepare Expo push messages
    const pushMessages: ExpoPushMessage[] = notifications.map((n: NotificationPayload) => ({
      to: n.push_token,
      title: n.title,
      body: n.body,
      data: {
        ...n.data,
        notificationId: n.id,
        type: n.notification_type,
        deepLink: n.deep_link,
      },
      priority: n.priority >= 8 ? 'high' : 'default',
      sound: n.priority >= 5 ? 'default' : null,
      channelId: n.priority >= 8 ? 'high-priority' : 'default',
    }));

    // Send in batches to Expo
    const results = await sendExpoBatches(pushMessages);

    // Process results
    const successIds: string[] = [];
    const failedIds: string[] = [];
    const errors: string[] = [];

    results.forEach((ticket: ExpoPushTicket, index: number) => {
      const notificationId = notificationIds[index];
      if (ticket.status === 'ok') {
        successIds.push(notificationId);
      } else {
        failedIds.push(notificationId);
        errors.push(ticket.message || ticket.details?.error || 'Unknown error');
      }
    });

    // Update notification statuses
    if (successIds.length > 0) {
      await supabase.rpc('mark_notifications_sent', { p_ids: successIds });
    }

    if (failedIds.length > 0) {
      // Combine errors into one message
      const errorMessage = [...new Set(errors)].slice(0, 5).join('; ');
      await supabase.rpc('mark_notifications_failed', {
        p_ids: failedIds,
        p_error: errorMessage.substring(0, 500),
      });
    }

    const summary = {
      processed: notifications.length,
      sent: successIds.length,
      failed: failedIds.length,
      errors: [...new Set(errors)].slice(0, 5),
    };

    console.log('[BatchNotify] Complete:', summary);

    return new Response(JSON.stringify(summary), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('[BatchNotify] Error:', error);
    return new Response(
      JSON.stringify({
        error: 'Internal error',
        details: error instanceof Error ? error.message : String(error),
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});

/**
 * Send push messages in batches to Expo API
 */
async function sendExpoBatches(messages: ExpoPushMessage[]): Promise<ExpoPushTicket[]> {
  const allTickets: ExpoPushTicket[] = [];

  // Split into batches of EXPO_BATCH_SIZE
  for (let i = 0; i < messages.length; i += EXPO_BATCH_SIZE) {
    const batch = messages.slice(i, i + EXPO_BATCH_SIZE);

    try {
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(batch),
      });

      if (!response.ok) {
        // Mark all in batch as failed
        batch.forEach(() => {
          allTickets.push({
            status: 'error',
            message: `HTTP ${response.status}: ${response.statusText}`,
          });
        });
        continue;
      }

      const result = await response.json();
      const tickets = result.data || [];

      // Map response tickets to our format
      tickets.forEach((ticket: ExpoPushTicket) => {
        allTickets.push(ticket);
      });

      // Fill any missing tickets (shouldn't happen but be safe)
      while (allTickets.length < i + batch.length) {
        allTickets.push({ status: 'error', message: 'Missing response ticket' });
      }
    } catch (error: unknown) {
      // Mark all in batch as failed
      batch.forEach(() => {
        allTickets.push({
          status: 'error',
          message: error instanceof Error ? error.message : 'Network error',
        });
      });
    }

    // Small delay between batches to avoid rate limiting
    if (i + EXPO_BATCH_SIZE < messages.length) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }

  return allTickets;
}
