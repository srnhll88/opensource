-- Baseline Migration — Expo Local-First Starter Kit
-- Defines only core system tables: user_profiles, push_tokens, notification_queue, and user_notification_preferences

-- ────────────────────────────────────────────────────────────────────────────
-- 1. USER PROFILES
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    display_name TEXT,
    photo_url TEXT,
    ui_language TEXT DEFAULT 'en',
    onboarding_completed INTEGER DEFAULT 0,
    onboarding_completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    last_login_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own profiles" ON public.user_profiles
    FOR ALL USING (auth.uid() = id);

-- ────────────────────────────────────────────────────────────────────────────
-- 2. PUSH TOKENS
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.push_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    device_id TEXT NOT NULL,
    token TEXT NOT NULL,
    platform TEXT NOT NULL,
    device_name TEXT,
    app_version TEXT,
    is_active INTEGER DEFAULT 1 NOT NULL,
    last_used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.push_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own push tokens" ON public.push_tokens
    FOR ALL USING (auth.uid() = user_id);

-- ────────────────────────────────────────────────────────────────────────────
-- 3. NOTIFICATION QUEUE
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.notification_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    notification_type TEXT NOT NULL,
    priority INTEGER DEFAULT 1 NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    data TEXT DEFAULT '{}' NOT NULL,
    scheduled_for TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ,
    status TEXT DEFAULT 'pending' NOT NULL,
    processed_at TIMESTAMPTZ,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0 NOT NULL,
    max_retries INTEGER DEFAULT 3 NOT NULL,
    group_key TEXT,
    deep_link TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.notification_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own notification queue" ON public.notification_queue
    FOR ALL USING (auth.uid() = user_id);

-- ────────────────────────────────────────────────────────────────────────────
-- 4. USER NOTIFICATION PREFERENCES
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.user_notification_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    notifications_enabled INTEGER DEFAULT 1 NOT NULL,
    push_enabled INTEGER DEFAULT 1 NOT NULL,
    in_app_enabled INTEGER DEFAULT 1 NOT NULL,
    email_enabled INTEGER DEFAULT 1 NOT NULL,
    quiet_hours_enabled INTEGER DEFAULT 0 NOT NULL,
    quiet_hours_start TEXT,
    quiet_hours_end TEXT,
    quiet_hours_timezone TEXT DEFAULT 'UTC',
    quiet_hours_override_urgent INTEGER DEFAULT 0 NOT NULL,
    category_preferences TEXT DEFAULT '{}' NOT NULL,
    daily_digest_enabled INTEGER DEFAULT 0 NOT NULL,
    daily_digest_time TEXT,
    weekly_digest_enabled INTEGER DEFAULT 0 NOT NULL,
    weekly_digest_day INTEGER DEFAULT 0 NOT NULL,
    weekly_digest_time TEXT,
    default_sound TEXT DEFAULT 'default' NOT NULL,
    custom_sounds TEXT DEFAULT '{}' NOT NULL,
    vibration_enabled INTEGER DEFAULT 1 NOT NULL,
    vibration_pattern TEXT,
    default_snooze_duration INTEGER DEFAULT 15 NOT NULL,
    max_snoozes_per_notification INTEGER DEFAULT 3 NOT NULL,
    max_notifications_per_hour INTEGER DEFAULT 5 NOT NULL,
    max_notifications_per_day INTEGER DEFAULT 20 NOT NULL,
    smart_scheduling_enabled INTEGER DEFAULT 0 NOT NULL,
    preferred_notification_times TEXT DEFAULT '{}' NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.user_notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own preferences" ON public.user_notification_preferences
    FOR ALL USING (auth.uid() = user_id);

-- ────────────────────────────────────────────────────────────────────────────
-- 5. TASKS (Showcase Feature)
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    due_date TIMESTAMPTZ,
    priority TEXT DEFAULT 'medium' NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
    status TEXT DEFAULT 'pending' NOT NULL CHECK (status IN ('pending', 'completed')),
    image_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own tasks" ON public.tasks
    FOR ALL USING (auth.uid() = user_id);

-- Enable replica identities for PowerSync deletion tracking
ALTER TABLE public.user_profiles REPLICA IDENTITY FULL;
ALTER TABLE public.push_tokens REPLICA IDENTITY FULL;
ALTER TABLE public.notification_queue REPLICA IDENTITY FULL;
ALTER TABLE public.user_notification_preferences REPLICA IDENTITY FULL;
ALTER TABLE public.tasks REPLICA IDENTITY FULL;

-- ────────────────────────────────────────────────────────────────────────────
-- 6. STORAGE (Task Attachments Bucket)
-- ────────────────────────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('task-attachments', 'task-attachments', true)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for task-attachments bucket
CREATE POLICY "Allow authenticated users to upload attachments"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'task-attachments');

CREATE POLICY "Allow authenticated users to read attachments"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'task-attachments');

CREATE POLICY "Allow authenticated users to delete their own attachments"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'task-attachments' AND owner = auth.uid());
