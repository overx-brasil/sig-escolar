ALTER TABLE public.enrollment_lottery_entries 
  ADD COLUMN IF NOT EXISTS income_bracket TEXT,
  ADD COLUMN IF NOT EXISTS income_per_capita DECIMAL,
  ADD COLUMN IF NOT EXISTS income_verified_at TIMESTAMPTZ;