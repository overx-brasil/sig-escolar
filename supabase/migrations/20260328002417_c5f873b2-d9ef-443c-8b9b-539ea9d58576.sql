
ALTER TABLE public.pre_enrollments ADD COLUMN IF NOT EXISTS birth_certificate_url TEXT;
ALTER TABLE public.pre_enrollments ADD COLUMN IF NOT EXISTS proof_of_address_url TEXT;
ALTER TABLE public.pre_enrollments ADD COLUMN IF NOT EXISTS vaccination_card_url TEXT;
ALTER TABLE public.pre_enrollments ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE public.pre_enrollments ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMPTZ;
ALTER TABLE public.pre_enrollments ADD COLUMN IF NOT EXISTS called_at TIMESTAMPTZ;
ALTER TABLE public.pre_enrollments ADD COLUMN IF NOT EXISTS enrolled_at TIMESTAMPTZ;
