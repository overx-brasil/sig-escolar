-- DIA 1: Índices para teacher_schools (Lei IV - Sequential Scan fix)
CREATE INDEX IF NOT EXISTS idx_teacher_schools_teacher_id ON public.teacher_schools(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_schools_school_id ON public.teacher_schools(school_id);

-- DIA 1: Tabela data_residency_map (Lei V - Soberania de dados)
CREATE TABLE IF NOT EXISTS public.data_residency_map (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  data_category text NOT NULL,
  storage_provider text NOT NULL,
  country text NOT NULL,
  legal_basis text NOT NULL,
  dpa_contract_url text,
  last_reviewed_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.data_residency_map ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria e dev podem ver data_residency_map"
  ON public.data_residency_map FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor')
  );

CREATE POLICY "Secretaria e dev podem inserir data_residency_map"
  ON public.data_residency_map FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor')
  );

CREATE POLICY "Secretaria e dev podem atualizar data_residency_map"
  ON public.data_residency_map FOR UPDATE TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor')
  );