
-- Period locks table
CREATE TABLE public.period_locks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  evaluation_period TEXT NOT NULL,
  is_locked BOOLEAN DEFAULT true,
  locked_at TIMESTAMPTZ DEFAULT now(),
  locked_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(class_id, evaluation_period)
);

ALTER TABLE public.period_locks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view period_locks" ON public.period_locks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Diretor and Secretaria can manage period_locks" ON public.period_locks FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao','diretor']))
  WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao','diretor']));

-- Evaluation configs table
CREATE TABLE public.evaluation_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id),
  education_level TEXT NOT NULL,
  evaluation_type TEXT NOT NULL DEFAULT 'numerica',
  num_periods INTEGER DEFAULT 4,
  period_names TEXT[] DEFAULT ARRAY['1º Bimestre','2º Bimestre','3º Bimestre','4º Bimestre'],
  formula_type TEXT DEFAULT 'media_aritmetica',
  period_weights NUMERIC[] DEFAULT ARRAY[1,1,1,1],
  passing_grade NUMERIC DEFAULT 7.0,
  min_frequency_pct NUMERIC DEFAULT 75.0,
  has_recovery BOOLEAN DEFAULT true,
  recovery_replaces BOOLEAN DEFAULT true,
  max_dependencies INTEGER DEFAULT 3,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.evaluation_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view evaluation_configs" ON public.evaluation_configs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage evaluation_configs" ON public.evaluation_configs FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- Insert default configs
INSERT INTO public.evaluation_configs (education_level, evaluation_type, passing_grade, min_frequency_pct) VALUES
  ('Creche', 'descritiva', 0, 60),
  ('Pré-escola', 'conceitual', 0, 60),
  ('Fund. 1', 'numerica', 7.0, 75),
  ('Fund. 2', 'numerica', 7.0, 75),
  ('EJA', 'numerica', 5.0, 75);
