ALTER TABLE public.vaar_conditionalities
  ADD COLUMN IF NOT EXISTS ai_progress_percent INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ai_justification TEXT,
  ADD COLUMN IF NOT EXISTS ai_analyzed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS manual_progress_percent INTEGER;