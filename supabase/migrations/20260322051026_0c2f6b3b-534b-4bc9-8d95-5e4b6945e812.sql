
CREATE TABLE public.educacenso_exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exported_by UUID REFERENCES public.profiles(id),
  exported_at TIMESTAMPTZ DEFAULT now(),
  total_schools INTEGER DEFAULT 0,
  total_students INTEGER DEFAULT 0,
  total_teachers INTEGER DEFAULT 0,
  errors_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'Concluído'
);

ALTER TABLE public.educacenso_exports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view educacenso_exports"
  ON public.educacenso_exports FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Secretaria can manage educacenso_exports"
  ON public.educacenso_exports FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
