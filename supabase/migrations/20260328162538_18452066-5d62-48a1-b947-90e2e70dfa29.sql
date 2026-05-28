
CREATE TABLE IF NOT EXISTS public.nps_access_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id UUID REFERENCES public.nps_surveys(id) ON DELETE CASCADE NOT NULL,
  accessed_at TIMESTAMPTZ DEFAULT now(),
  ip_hash TEXT,
  user_agent TEXT
);

ALTER TABLE public.nps_access_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public insert on nps_access_log"
  ON public.nps_access_log FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Staff can view access logs"
  ON public.nps_access_log FOR SELECT
  TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico', 'desenvolvedor')
  );
