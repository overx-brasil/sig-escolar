
-- ═══════════════════════════════════════════
-- CONFIGURAÇÃO DE PROCESSO SELETIVO/SORTEIO
-- ═══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.enrollment_lottery_configs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  academic_year INTEGER NOT NULL DEFAULT 2026,
  title TEXT NOT NULL DEFAULT 'Sorteio de Vagas 2026',
  status TEXT DEFAULT 'configurando',
  inscription_start DATE,
  inscription_end DATE,
  lottery_date DATE,
  reassignment_start DATE,
  reassignment_end DATE,
  priority_criteria JSONB DEFAULT '[
    {"order":1,"code":"PCD","label":"Pessoa com Deficiência","weight":1000,"is_active":true,"is_eliminatory":true},
    {"order":2,"code":"TEA","label":"Transtorno do Espectro Autista","weight":900,"is_active":true,"is_eliminatory":true},
    {"order":3,"code":"VIOLENCIA","label":"Vítima de violência doméstica","weight":800,"is_active":true,"is_eliminatory":false},
    {"order":4,"code":"ACOLHIMENTO","label":"Aluno em acolhimento institucional","weight":700,"is_active":true,"is_eliminatory":false},
    {"order":5,"code":"ZONEAMENTO","label":"Proximidade residência-escola","weight":500,"is_active":true,"is_eliminatory":false},
    {"order":6,"code":"IRMAOS","label":"Irmãos na escola","weight":400,"is_active":true,"is_eliminatory":false},
    {"order":7,"code":"REDE_PUBLICA","label":"Já integra rede pública","weight":300,"is_active":true,"is_eliminatory":false},
    {"order":8,"code":"REPETENTE","label":"Aluno repetente","weight":200,"is_active":true,"is_eliminatory":false},
    {"order":9,"code":"BOLSA_FAMILIA","label":"Beneficiário Bolsa Família","weight":100,"is_active":true,"is_eliminatory":false},
    {"order":10,"code":"MENOR_IDADE","label":"Menor idade","weight":50,"is_active":true,"is_eliminatory":false}
  ]'::JSONB,
  school_vacancies JSONB DEFAULT '{}',
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ═══════════════════════════════════════════
-- INSCRIÇÕES NO SORTEIO
-- ═══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.enrollment_lottery_entries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lottery_config_id UUID REFERENCES public.enrollment_lottery_configs(id) NOT NULL,
  pre_enrollment_id UUID,
  student_name TEXT NOT NULL,
  birth_date DATE NOT NULL,
  cpf TEXT,
  guardian_name TEXT NOT NULL,
  guardian_cpf TEXT,
  guardian_phone TEXT,
  address_street TEXT,
  address_number TEXT,
  address_neighborhood TEXT,
  address_cep TEXT,
  address_city TEXT,
  address_latitude DECIMAL,
  address_longitude DECIMAL,
  desired_grade TEXT NOT NULL,
  desired_shift TEXT,
  school_preference_1 UUID REFERENCES public.schools(id),
  school_preference_2 UUID REFERENCES public.schools(id),
  school_preference_3 UUID REFERENCES public.schools(id),
  is_pcd BOOLEAN DEFAULT false,
  pcd_type TEXT,
  pcd_locomotor BOOLEAN DEFAULT false,
  is_tea BOOLEAN DEFAULT false,
  tea_level TEXT,
  is_repeater BOOLEAN DEFAULT false,
  repeater_school_id UUID,
  has_sibling_at_school BOOLEAN DEFAULT false,
  sibling_name TEXT,
  sibling_school_id UUID REFERENCES public.schools(id),
  is_from_public_network BOOLEAN DEFAULT false,
  current_school_id UUID,
  is_bolsa_familia BOOLEAN DEFAULT false,
  nis TEXT,
  is_violence_dependent BOOLEAN DEFAULT false,
  is_in_shelter BOOLEAN DEFAULT false,
  shelter_name TEXT,
  is_indigenous BOOLEAN DEFAULT false,
  is_quilombola BOOLEAN DEFAULT false,
  priority_score DECIMAL DEFAULT 0,
  lottery_number INTEGER,
  result_status TEXT DEFAULT 'inscrito',
  result_school_id UUID REFERENCES public.schools(id),
  result_position INTEGER,
  reassignment_school_id UUID REFERENCES public.schools(id),
  reassignment_distance_km DECIMAL,
  reassignment_accepted BOOLEAN,
  reassignment_accepted_at TIMESTAMPTZ,
  reassignment_rejected_reason TEXT,
  elimination_reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ═══════════════════════════════════════════
-- LOG DO SORTEIO
-- ═══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.enrollment_lottery_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lottery_config_id UUID REFERENCES public.enrollment_lottery_configs(id),
  action TEXT NOT NULL,
  entry_id UUID REFERENCES public.enrollment_lottery_entries(id),
  details JSONB,
  performed_by UUID,
  performed_at TIMESTAMPTZ DEFAULT now()
);

-- ═══════════════════════════════════════════
-- ADD COLUMNS TO SCHOOLS
-- ═══════════════════════════════════════════
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS latitude DECIMAL;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS longitude DECIMAL;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS max_students_per_class INTEGER DEFAULT 30;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS available_vacancies JSONB DEFAULT '{}';

-- ═══════════════════════════════════════════
-- RLS
-- ═══════════════════════════════════════════
ALTER TABLE public.enrollment_lottery_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollment_lottery_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollment_lottery_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria e diretor podem gerenciar configs" ON public.enrollment_lottery_configs
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('secretaria_educacao','diretor'))
  WITH CHECK (get_user_role(auth.uid()) IN ('secretaria_educacao','diretor'));

CREATE POLICY "Secretaria e diretor podem gerenciar entries" ON public.enrollment_lottery_entries
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('secretaria_educacao','diretor'))
  WITH CHECK (get_user_role(auth.uid()) IN ('secretaria_educacao','diretor'));

CREATE POLICY "Secretaria e diretor podem gerenciar log" ON public.enrollment_lottery_log
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('secretaria_educacao','diretor'))
  WITH CHECK (get_user_role(auth.uid()) IN ('secretaria_educacao','diretor'));

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.enrollment_lottery_entries;
