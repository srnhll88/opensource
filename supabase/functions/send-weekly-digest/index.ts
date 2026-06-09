/**
 * Edge Function: send-weekly-digest
 *
 * Sends weekly summary notifications to users who have opted in
 * Compiles task activity from the previous week into a digest notification
 *
 * Scheduled via pg_cron: 0 9 * * 1 (every Monday at 9 AM)
 */

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const BATCH_SIZE = 100;

interface WeeklyStats {
  tasksCompleted: number;
  tasksCreated: number;
}

interface WeeklyDigestContent {
  title: string;
  body: string;
  highlights: string[];
  comparison?: {
    metric: string;
    change: number;
    direction: 'up' | 'down' | 'same';
  }[];
}

function getExpectedCronSecret(): string | null {
  return (
    Deno.env.get('WEEKLY_DIGEST_CRON_SECRET') ||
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

    console.log('[WeeklyDigest] Starting weekly digest generation');

    // Get users who have weekly digest enabled
    const { data: eligibleUsers, error: usersError } = await supabase
      .from('user_notification_preferences')
      .select(
        `
        user_id,
        weekly_digest_day,
        weekly_digest_time,
        quiet_hours_timezone
      `
      )
      .eq('weekly_digest_enabled', true)
      .eq('notifications_enabled', true);

    if (usersError) {
      console.error('[WeeklyDigest] Users query error:', usersError);
      return new Response(JSON.stringify({ error: 'Failed to fetch users' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!eligibleUsers || eligibleUsers.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No users with weekly digest enabled', sent: 0 }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[WeeklyDigest] Found ${eligibleUsers.length} eligible users`);

    // Get push tokens
    const userIds = eligibleUsers.map((u) => u.user_id);
    const { data: pushTokens } = await supabase
      .from('push_tokens')
      .select('user_id, token, platform')
      .in('user_id', userIds)
      .eq('is_active', true);

    const tokenMap = new Map<string, { token: string; platform: string }>();
    for (const pt of pushTokens || []) {
      if (!tokenMap.has(pt.user_id)) {
        tokenMap.set(pt.user_id, { token: pt.token, platform: pt.platform });
      }
    }

    // Get date ranges for this week and previous week
    const now = new Date();
    const thisWeekStart = new Date(now);
    thisWeekStart.setDate(now.getDate() - 7);
    thisWeekStart.setHours(0, 0, 0, 0);

    const lastWeekStart = new Date(thisWeekStart);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);

    // Compile digests
    const digestsToSend: { token: string; content: WeeklyDigestContent }[] = [];

    for (const user of eligibleUsers) {
      const tokenInfo = tokenMap.get(user.user_id);
      if (!tokenInfo) continue;

      // Get this week's stats
      const thisWeekStats = await getUserWeeklyStats(
        supabase,
        user.user_id,
        thisWeekStart.toISOString(),
        now.toISOString()
      );

      // Get last week's stats for comparison
      const lastWeekStats = await getUserWeeklyStats(
        supabase,
        user.user_id,
        lastWeekStart.toISOString(),
        thisWeekStart.toISOString()
      );

      // Skip if no activity
      if (!hasWeeklyActivity(thisWeekStats)) {
        continue;
      }

      // Generate content with comparisons
      const content = generateWeeklyContent(thisWeekStats, lastWeekStats, 'en');

      digestsToSend.push({
        token: tokenInfo.token,
        content,
      });
    }

    console.log(`[WeeklyDigest] Sending ${digestsToSend.length} digests`);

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
          type: 'weekly_digest',
          highlights: d.content.highlights,
          comparison: d.content.comparison,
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
        console.error('[WeeklyDigest] Send error:', error);
        failCount += batch.length;
      }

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

    console.log('[WeeklyDigest] Complete:', summary);

    return new Response(JSON.stringify(summary), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('[WeeklyDigest] Error:', error);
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
 * Get user's weekly stats
 */
async function getUserWeeklyStats(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  startDate: string,
  endDate: string
): Promise<WeeklyStats> {
  const stats: WeeklyStats = {
    tasksCompleted: 0,
    tasksCreated: 0,
  };

  try {
    // Tasks Completed
    const { count: completedCount } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'completed')
      .gte('updated_at', startDate)
      .lte('updated_at', endDate);
    stats.tasksCompleted = completedCount || 0;

    // Tasks Created
    const { count: createdCount } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', startDate)
      .lte('created_at', endDate);
    stats.tasksCreated = createdCount || 0;
  } catch (error) {
    console.error('[WeeklyDigest] Stats error for user:', userId, error);
  }

  return stats;
}

/**
 * Check if user has weekly activity
 */
function hasWeeklyActivity(stats: WeeklyStats): boolean {
  return stats.tasksCreated > 0 || stats.tasksCompleted > 0;
}

/**
 * Generate weekly content with comparisons
 */
function generateWeeklyContent(
  thisWeek: WeeklyStats,
  lastWeek: WeeklyStats,
  language: string
): WeeklyDigestContent {
  const highlights: string[] = [];
  const comparison: WeeklyDigestContent['comparison'] = [];

  // Highlights
  if (thisWeek.tasksCompleted > 0) {
    highlights.push(`${thisWeek.tasksCompleted} tasks completed`);
    comparison.push({
      metric: 'Tasks Completed',
      change: thisWeek.tasksCompleted - lastWeek.tasksCompleted,
      direction: getDirection(thisWeek.tasksCompleted, lastWeek.tasksCompleted),
    });
  }

  if (thisWeek.tasksCreated > 0) {
    highlights.push(`${thisWeek.tasksCreated} new tasks created`);
    comparison.push({
      metric: 'New Tasks',
      change: thisWeek.tasksCreated - lastWeek.tasksCreated,
      direction: getDirection(thisWeek.tasksCreated, lastWeek.tasksCreated),
    });
  }

  // Calculate total and percentage change
  const thisWeekTotal = thisWeek.tasksCompleted + thisWeek.tasksCreated;
  const lastWeekTotal = lastWeek.tasksCompleted + lastWeek.tasksCreated;

  const percentChange =
    lastWeekTotal > 0 ? Math.round(((thisWeekTotal - lastWeekTotal) / lastWeekTotal) * 100) : 0;

  let body: string;
  if (percentChange > 20) {
    body = `Amazing week! You're ${percentChange}% more active than last week.`;
  } else if (percentChange > 0) {
    body = `Good progress! You're ${percentChange}% more active than last week.`;
  } else if (percentChange < -20) {
    body = `You were less active this week. Let's get back on track!`;
  } else if (percentChange < 0) {
    body = `Slight dip from last week, but you're still doing great!`;
  } else {
    body = `Consistent week! You maintained your activity level.`;
  }

  return {
    title: 'Your Weekly Report',
    body,
    highlights,
    comparison,
  };
}

/**
 * Get direction for comparison
 */
function getDirection(current: number, previous: number): 'up' | 'down' | 'same' {
  if (current > previous) return 'up';
  if (current < previous) return 'down';
  return 'same';
}
