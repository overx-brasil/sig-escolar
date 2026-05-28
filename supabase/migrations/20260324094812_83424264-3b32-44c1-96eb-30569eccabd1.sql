
ALTER TABLE public.mec_education_stages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mec_stages_public_read" ON public.mec_education_stages FOR SELECT TO authenticated USING (true);
