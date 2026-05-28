
-- Table to track processed Spot chat messages (avoid duplicates)
CREATE TABLE IF NOT EXISTS public.spot_edu_processed_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  spot_message_id TEXT UNIQUE NOT NULL,
  thread_id TEXT,
  question TEXT,
  answer TEXT,
  processed_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.spot_edu_processed_messages ENABLE ROW LEVEL SECURITY;

-- No public RLS policies — only service role accesses this table

-- Add spot_thread_id column to spot_entities for chat thread configuration
ALTER TABLE public.spot_entities ADD COLUMN IF NOT EXISTS spot_thread_id TEXT;
