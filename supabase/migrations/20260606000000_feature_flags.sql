-- Migration: Feature Flags
-- Add global read-only feature flags table

CREATE TABLE public.feature_flags (
    id TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;

-- Allow read access to all authenticated users
CREATE POLICY "Allow read access for all authenticated users" ON public.feature_flags
    FOR SELECT TO authenticated USING (true);

-- Enable replica identity full for PowerSync
ALTER TABLE public.feature_flags REPLICA IDENTITY FULL;

-- Seed default values
INSERT INTO public.feature_flags (id, value, description) VALUES
('enableBetaFeature', 'false', 'Enables access to experimental beta features'),
('enableThemeCustomizer', 'false', 'Enables custom theme settings panel'),
('syncIntervalMs', '5000', 'Frequency of sync polling interval in milliseconds'),
('welcomeMessage', '"Welcome to the local-first starter!"', 'The banner greeting message shown on the home page')
ON CONFLICT (id) DO NOTHING;
