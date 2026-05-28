
-- Migration 2: PcD fields on pre_enrollments
ALTER TABLE public.pre_enrollments
  ADD COLUMN IF NOT EXISTS has_special_needs BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS special_needs_type TEXT[],
  ADD COLUMN IF NOT EXISTS disability_description TEXT,
  ADD COLUMN IF NOT EXISTS has_medical_report BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS medical_report_url TEXT,
  ADD COLUMN IF NOT EXISTS needs_mediator BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS needs_aee BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS current_therapies TEXT,
  ADD COLUMN IF NOT EXISTS accessibility_needs TEXT[],
  ADD COLUMN IF NOT EXISTS special_needs_observations TEXT,
  ADD COLUMN IF NOT EXISTS previous_school_support_description TEXT;
