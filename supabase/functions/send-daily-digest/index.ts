/**
 * Edge Function: send-daily-digest
 *
 * Sends daily summary notifications to users who have opted in
 * Compiles activity from the previous day into a digest notification
 *
 * Scheduled via pg_cron: 0 9 * * * (daily at 9 AM)
 */

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const BATCH_SIZE = 100;

interface UserDigestData {
  userId: string;
  pushToken: string;
  platform: string;
  language: string;
  timezone: string;
  stats: {
    tasksCompleted: number;
    tasksCreated: number;
    streaksActive: number;
    achievementsUnlocked: number;
  };
}

interface DigestContent {
  title: string;
  body: string;
  highlights: string[];
}

function getExpectedCronSecret(): string | null {
  return (
    Deno.env.get('DAILY_DIGEST_CRON_SECRET') ||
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

function isAuthorizedDigestRequest(req: Request): boolean {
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
    if (!isAuthorizedDigestRequest(req)) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('[DailyDigest] Starting daily digest generation');

    // Get users who have daily digest enabled
    // security-audit-ignore: supabase-missing-scope
    // Scheduled service-role batch scans only opted-in notification preferences.
    const { data: eligibleUsers, error: usersError } = await supabase
      .from('user_notification_preferences')
      .select(
        `
        user_id,
        daily_digest_time,
        quiet_hours_timezone
      `
      )
      .eq('daily_digest_enabled', true)
      .eq('notifications_enabled', true);

    if (usersError) {
      console.error('[DailyDigest] Users query error:', usersError);
      return new Response(JSON.stringify({ error: 'Failed to fetch users' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!eligibleUsers || eligibleUsers.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No users with daily digest enabled', sent: 0 }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[DailyDigest] Found ${eligibleUsers.length} eligible users`);

    // Get push tokens for these users
    const userIds = eligibleUsers.map((u) => u.user_id);
    const { data: pushTokens, error: tokensError } = await supabase
      .from('push_tokens')
      .select('user_id, token, platform')
      .in('user_id', userIds)
      .eq('is_active', true);

    if (tokensError) {
      console.error('[DailyDigest] Push credential lookup failed');
    }

    // Create token lookup
    const tokenMap = new Map<string, { token: string; platform: string }>();
    for (const pt of pushTokens || []) {
      if (!tokenMap.has(pt.user_id)) {
        tokenMap.set(pt.user_id, { token: pt.token, platform: pt.platform });
      }
    }

    // Get yesterday's date range
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);
    const yesterdayEnd = new Date(yesterday);
    yesterdayEnd.setHours(23, 59, 59, 999);

    // Compile digests for each user
    const digestsToSend: { token: string; content: DigestContent }[] = [];

    for (const user of eligibleUsers) {
      const tokenInfo = tokenMap.get(user.user_id);
      if (!tokenInfo) continue;

      // Gather user stats for yesterday
      const stats = await getUserDailyStats(
        supabase,
        user.user_id,
        yesterday.toISOString(),
        yesterdayEnd.toISOString()
      );

      // Skip if no activity
      if (!hasSignificantActivity(stats)) {
        continue;
      }

      // Generate digest content
      const content = generateDigestContent(stats, 'en'); // TODO: Use user's language

      digestsToSend.push({
        token: tokenInfo.token,
        content,
      });
    }

    console.log(`[DailyDigest] Sending ${digestsToSend.length} digests`);

    // Send in batches
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < digestsToSend.length; i += BATCH_SIZE) {
      const batch = digestsToSend.slice(i, i + BATCH_SIZE);

      const messages = batch.map((d) => ({
        to: d.token,
        title: d.content.title,
        body: d.content.body,
        data: {
          type: 'daily_digest',
          highlights: d.content.highlights,
        },
        sound: 'default',
        channelId: 'default',
      }));

      try {
        const response = await fetch(EXPO_PUSH_URL, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(messages),
        });

        if (response.ok) {
          const result = await response.json();
          successCount +=
            result.data?.filter((t: { status: string }) => t.status === 'ok').length || 0;
          failCount +=
            result.data?.filter((t: { status: string }) => t.status === 'error').length || 0;
        } else {
          failCount += batch.length;
        }
      } catch (error) {
        console.error('[DailyDigest] Send error:', error);
        failCount += batch.length;
      }

      // Small delay between batches
      if (i + BATCH_SIZE < digestsToSend.length) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    const summary = {
      eligibleUsers: eligibleUsers.length,
      digestsGenerated: digestsToSend.length,
      sent: successCount,
      failed: failCount,
    };

    console.log('[DailyDigest] Complete:', summary);

    return new Response(JSON.stringify(summary), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('[DailyDigest] Error:', error);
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
 * Get user's daily stats
 */
async function getUserDailyStats(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  startDate: string,
  endDate: string
): Promise<UserDigestData['stats']> {
  const stats = {
    tasksCompleted: 0,
    tasksCreated: 0,
    streaksActive: 0,
    achievementsUnlocked: 0,
  };

  try {
    // Tasks completed
    const { count: tasksCount } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'completed')
      .gte('updated_at', startDate)
      .lte('updated_at', endDate);
    stats.tasksCompleted = tasksCount || 0;

    // Tasks created
    const { count: createdCount } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', startDate)
      .lte('created_at', endDate);
    stats.tasksCreated = createdCount || 0;
  } catch (error) {
    console.error('[DailyDigest] Stats error for user:', userId, error);
  }

  return stats;
}

/**
 * Check if user has significant activity worth a digest
 */
function hasSignificantActivity(stats: UserDigestData['stats']): boolean {
  return stats.tasksCompleted > 0 || stats.tasksCreated > 0;
}

/**
 * Generate digest content based on stats
 */
function generateDigestContent(stats: UserDigestData['stats'], language: string): DigestContent {
  const highlights: string[] = [];

  if (stats.tasksCompleted > 0) {
    highlights.push(`${stats.tasksCompleted} task${stats.tasksCompleted > 1 ? 's' : ''} completed`);
  }
  if (stats.tasksCreated > 0) {
    highlights.push(`${stats.tasksCreated} task${stats.tasksCreated > 1 ? 's' : ''} created`);
  }

  const totalActivities = stats.tasksCompleted + stats.tasksCreated;

  return {
    title: 'Your Daily Summary',
    body:
      totalActivities > 5
        ? `Great day! You completed ${totalActivities} activities yesterday.`
        : `You completed ${totalActivities} activities yesterday. Keep it up!`,
    highlights,
  };
}
