
-- Add parent_id column to spot_user_mappings for parent-to-Spot mapping
ALTER TABLE public.spot_user_mappings ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Create spot_parent_meeting_log to avoid duplicate summaries per meeting
CREATE TABLE IF NOT EXISTS public.spot_parent_meeting_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  world_id TEXT NOT NULL,
  meeting_date DATE NOT NULL DEFAULT CURRENT_DATE,
  summary_text TEXT,
  sent_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(parent_id, student_id, world_id, meeting_date)
);

ALTER TABLE public.spot_parent_meeting_log ENABLE ROW LEVEL SECURITY;

-- Service role only — no public access
CREATE POLICY "Service role full access on spot_parent_meeting_log"
  ON public.spot_parent_meeting_log
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
