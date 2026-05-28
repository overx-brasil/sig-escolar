
-- 1. Create municipal_institution_config table (singleton)
CREATE TABLE IF NOT EXISTS public.municipal_institution_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  municipality_name TEXT NOT NULL DEFAULT '',
  state TEXT DEFAULT 'CE',
  cnpj TEXT,
  address TEXT,
  city TEXT,
  zip_code TEXT,
  secretary_name TEXT,
  secretary_title TEXT DEFAULT 'Secretário(a) de Educação',
  mayor_name TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  coat_of_arms_url TEXT,
  logo_url TEXT,
  watermark_url TEXT,
  confidentiality_seal_url TEXT,
  digital_certificate_info JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE public.municipal_institution_config ENABLE ROW LEVEL SECURITY;

-- Everyone can read
CREATE POLICY "Anyone can read institution config"
  ON public.municipal_institution_config FOR SELECT
  TO authenticated USING (true);

-- Only secretaria can modify
CREATE POLICY "Secretaria can insert institution config"
  ON public.municipal_institution_config FOR INSERT
  TO authenticated WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Secretaria can update institution config"
  ON public.municipal_institution_config FOR UPDATE
  TO authenticated USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- 2. ALTER schools
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS logo_url TEXT;

-- 3. ALTER document_generation_log
ALTER TABLE public.document_generation_log ADD COLUMN IF NOT EXISTS integrity_hash TEXT;
ALTER TABLE public.document_generation_log ADD COLUMN IF NOT EXISTS verification_code TEXT;
ALTER TABLE public.document_generation_log ADD COLUMN IF NOT EXISTS signer_name TEXT;
ALTER TABLE public.document_generation_log ADD COLUMN IF NOT EXISTS signer_role TEXT;

-- Unique index on verification_code
CREATE UNIQUE INDEX IF NOT EXISTS idx_doc_log_verification_code 
  ON public.document_generation_log(verification_code) WHERE verification_code IS NOT NULL;

-- Public can read by verification_code (for public verification page)
CREATE POLICY "Public can verify documents by code"
  ON public.document_generation_log FOR SELECT
  TO anon USING (verification_code IS NOT NULL);

-- 4. Storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('institutional-assets', 'institutional-assets', true)
  ON CONFLICT (id) DO NOTHING;

-- Storage RLS: anyone can read
CREATE POLICY "Public read institutional assets"
  ON storage.objects FOR SELECT
  TO public USING (bucket_id = 'institutional-assets');

-- Only secretaria can upload
CREATE POLICY "Secretaria can upload institutional assets"
  ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (
    bucket_id = 'institutional-assets' 
    AND public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );

CREATE POLICY "Secretaria can update institutional assets"
  ON storage.objects FOR UPDATE
  TO authenticated USING (
    bucket_id = 'institutional-assets'
    AND public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );

CREATE POLICY "Secretaria can delete institutional assets"
  ON storage.objects FOR DELETE
  TO authenticated USING (
    bucket_id = 'institutional-assets'
    AND public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );

-- Trigger for updated_at
CREATE OR REPLACE TRIGGER update_institution_config_updated_at
  BEFORE UPDATE ON public.municipal_institution_config
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
