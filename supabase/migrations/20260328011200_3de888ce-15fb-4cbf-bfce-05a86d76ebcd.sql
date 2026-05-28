
CREATE TABLE public.ideb_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_name TEXT NOT NULL,
  entity_type TEXT NOT NULL DEFAULT 'municipio',
  inep_code TEXT,
  education_level TEXT NOT NULL,
  year INTEGER NOT NULL,
  projected_goal NUMERIC(4,1),
  actual_result NUMERIC(4,1),
  previous_result NUMERIC(4,1),
  source TEXT DEFAULT 'manual',
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ideb_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view ideb_goals"
  ON public.ideb_goals FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Secretaria can manage ideb_goals"
  ON public.ideb_goals
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));
