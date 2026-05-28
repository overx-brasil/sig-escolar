ALTER TABLE public.enrollments 
  ADD COLUMN IF NOT EXISTS dependency_subjects UUID[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS exempted_subjects UUID[] DEFAULT '{}';