
CREATE TABLE IF NOT EXISTS public.education_indicators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL CHECK (source IN ('ibge', 'qedu', 'inep', 'manual')),
  indicator_name TEXT NOT NULL,
  indicator_code TEXT,
  municipality_code TEXT,
  municipality_name TEXT,
  state_code TEXT,
  school_inep_code TEXT,
  education_level TEXT,
  period TEXT NOT NULL,
  value NUMERIC,
  unit TEXT,
  metadata JSONB DEFAULT '{}',
  fetched_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_education_indicators_source ON public.education_indicators(source);
CREATE INDEX IF NOT EXISTS idx_education_indicators_municipality ON public.education_indicators(municipality_code);
CREATE INDEX IF NOT EXISTS idx_education_indicators_period ON public.education_indicators(period);

ALTER TABLE public.education_indicators ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view indicators"
  ON public.education_indicators FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Secretaria can manage indicators"
  ON public.education_indicators FOR ALL
  TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));

CREATE TABLE IF NOT EXISTS public.microdados_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name TEXT NOT NULL,
  import_type TEXT NOT NULL CHECK (import_type IN ('escolas', 'alunos', 'docentes', 'turmas')),
  total_rows INTEGER DEFAULT 0,
  imported_rows INTEGER DEFAULT 0,
  error_rows INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'processando', 'concluido', 'erro')),
  errors JSONB DEFAULT '[]',
  imported_by UUID REFERENCES auth.users(id),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.microdados_imports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria can manage imports"
  ON public.microdados_imports FOR ALL
  TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));
