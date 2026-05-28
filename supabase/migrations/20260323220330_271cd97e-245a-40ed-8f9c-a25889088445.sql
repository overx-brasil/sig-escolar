
-- ═══════════════════════════════════════════════════════════
-- MÓDULO DE INCLUSÃO E EDUCAÇÃO ESPECIAL
-- Conforme Decreto 12.773/2025 e Lei 13.146/2015
-- ═══════════════════════════════════════════════════════════

-- 1. Perfil detalhado de necessidades especiais
CREATE TABLE IF NOT EXISTS public.student_inclusion_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL UNIQUE,
  primary_diagnosis TEXT NOT NULL,
  diagnosis_cid TEXT,
  diagnosis_date DATE,
  diagnosing_professional TEXT,
  diagnosis_report_url TEXT,
  secondary_diagnoses TEXT[],
  tea_support_level TEXT CHECK (tea_support_level IN ('Nível 1 - Leve','Nível 2 - Moderado','Nível 3 - Severo')),
  disability_categories TEXT[] DEFAULT '{}',
  needs_mediator BOOLEAN DEFAULT false,
  mediator_name TEXT,
  mediator_type TEXT CHECK (mediator_type IN ('Profissional de Apoio','Mediador Escolar','Cuidador','Intérprete LIBRAS','Guia-Intérprete')),
  needs_adapted_material BOOLEAN DEFAULT false,
  adapted_material_types TEXT[],
  needs_assistive_technology BOOLEAN DEFAULT false,
  assistive_technologies TEXT[],
  sensory_sensitivities TEXT[],
  sensory_preferences TEXT,
  calming_strategies TEXT,
  communication_level TEXT CHECK (communication_level IN ('Verbal fluente','Verbal limitado','Não-verbal com CAA','Não-verbal','LIBRAS','Leitura labial')),
  communication_notes TEXT,
  mobility_level TEXT CHECK (mobility_level IN ('Independente','Parcialmente dependente','Cadeirante','Dependente total')),
  autonomy_notes TEXT,
  takes_medication_at_school BOOLEAN DEFAULT false,
  medications_at_school JSONB DEFAULT '[]',
  emergency_procedures TEXT,
  hospital_reference TEXT,
  therapy_schedule TEXT,
  external_professionals JSONB DEFAULT '[]',
  previous_school_support TEXT,
  age_at_diagnosis INTEGER,
  years_in_aee INTEGER DEFAULT 0,
  last_updated_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Plano Educacional Individualizado (PEI)
CREATE TABLE IF NOT EXISTS public.pei_plans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  school_id UUID REFERENCES public.schools(id) NOT NULL,
  academic_year INTEGER NOT NULL DEFAULT 2026,
  semester INTEGER CHECK (semester IN (1, 2)),
  teacher_id UUID,
  aee_teacher_id UUID,
  coordinator_id UUID,
  mediator_name TEXT,
  initial_assessment TEXT NOT NULL,
  strengths TEXT NOT NULL,
  barriers TEXT NOT NULL,
  learning_style TEXT CHECK (learning_style IN ('Visual','Auditivo','Cinestésico','Misto')),
  learning_style_notes TEXT,
  curriculum_adaptations JSONB DEFAULT '[]',
  pedagogical_strategies TEXT[],
  family_observations TEXT,
  family_commitments TEXT,
  family_meeting_date DATE,
  family_signature_url TEXT,
  status TEXT DEFAULT 'rascunho' CHECK (status IN ('rascunho','em_revisao','ativo','encerrado','revisado')),
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  revision_number INTEGER DEFAULT 1,
  previous_pei_id UUID REFERENCES public.pei_plans(id),
  revision_notes TEXT,
  next_review_date DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_pei UNIQUE(student_id, academic_year, semester, revision_number)
);

-- 3. Metas do PEI
CREATE TABLE IF NOT EXISTS public.pei_goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  pei_id UUID REFERENCES public.pei_plans(id) NOT NULL,
  area TEXT NOT NULL,
  goal_description TEXT NOT NULL,
  baseline TEXT NOT NULL,
  target TEXT NOT NULL,
  timeframe TEXT CHECK (timeframe IN ('Curto prazo (1-2 meses)','Médio prazo (3-4 meses)','Longo prazo (semestre/ano)')),
  target_date DATE,
  strategies TEXT[],
  resources_needed TEXT,
  responsible_professional TEXT,
  progress_pct INTEGER DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  progress_status TEXT DEFAULT 'não_iniciada' CHECK (progress_status IN ('não_iniciada','em_andamento','avançando','estagnada','alcançada','reformulada')),
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Registro de progresso das metas
CREATE TABLE IF NOT EXISTS public.pei_progress_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id UUID REFERENCES public.pei_goals(id) NOT NULL,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  recorded_by UUID,
  recorded_by_role TEXT,
  progress_pct INTEGER CHECK (progress_pct BETWEEN 0 AND 100),
  observation TEXT NOT NULL,
  evidence_type TEXT CHECK (evidence_type IN ('observação','atividade','avaliação','vídeo','foto','relatório')),
  evidence_url TEXT,
  student_mood TEXT CHECK (student_mood IN ('Muito bem','Bem','Neutro','Agitado','Desregulado')),
  supports_used TEXT[],
  environment_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Sessões AEE
CREATE TABLE IF NOT EXISTS public.aee_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  school_id UUID REFERENCES public.schools(id) NOT NULL,
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  start_time TIME,
  end_time TIME,
  shift TEXT CHECK (shift IN ('Contraturno Matutino','Contraturno Vespertino')),
  aee_teacher_name TEXT NOT NULL,
  aee_teacher_id UUID,
  room TEXT DEFAULT 'Sala de Recursos Multifuncionais',
  session_type TEXT CHECK (session_type IN ('Atendimento individual','Atendimento em grupo','Orientação ao professor','Orientação à família','Elaboração de material','Avaliação pedagógica')),
  objectives TEXT NOT NULL,
  activities_description TEXT NOT NULL,
  resources_used TEXT[],
  student_response TEXT,
  observations TEXT,
  next_session_plan TEXT,
  attendance_status TEXT DEFAULT 'Presente' CHECK (attendance_status IN ('Presente','Falta','Falta Justificada','Cancelado')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Plano PAEE
CREATE TABLE IF NOT EXISTS public.paee_plans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  school_id UUID REFERENCES public.schools(id) NOT NULL,
  academic_year INTEGER DEFAULT 2026,
  aee_teacher_id UUID,
  aee_teacher_name TEXT NOT NULL,
  aee_type TEXT[] DEFAULT '{}',
  sessions_per_week INTEGER DEFAULT 2,
  session_duration_minutes INTEGER DEFAULT 50,
  schedule_description TEXT,
  aee_objectives TEXT[] NOT NULL,
  room_resources TEXT[],
  collaboration_with_teacher TEXT,
  family_guidance TEXT,
  status TEXT DEFAULT 'ativo' CHECK (status IN ('rascunho','ativo','encerrado')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Indicadores de inclusão
CREATE TABLE IF NOT EXISTS public.inclusion_metrics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  month INTEGER,
  year INTEGER DEFAULT 2026,
  total_students_pcd INTEGER DEFAULT 0,
  total_students_tea INTEGER DEFAULT 0,
  total_students_aee INTEGER DEFAULT 0,
  pcd_with_pei INTEGER DEFAULT 0,
  pcd_without_pei INTEGER DEFAULT 0,
  tea_with_mediator INTEGER DEFAULT 0,
  tea_without_mediator INTEGER DEFAULT 0,
  avg_attendance_pcd DECIMAL DEFAULT 0,
  avg_attendance_non_pcd DECIMAL DEFAULT 0,
  pei_goals_achieved INTEGER DEFAULT 0,
  pei_goals_total INTEGER DEFAULT 0,
  aee_sessions_month INTEGER DEFAULT 0,
  aee_attendance_rate DECIMAL DEFAULT 0,
  inclusion_score DECIMAL DEFAULT 0,
  calculated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_inc_metrics UNIQUE(school_id, month, year)
);

-- RLS
ALTER TABLE public.student_inclusion_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pei_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pei_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pei_progress_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aee_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.paee_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inclusion_metrics ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "auth_inclusion_profiles" ON public.student_inclusion_profiles FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_pei_plans" ON public.pei_plans FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_pei_goals" ON public.pei_goals FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_pei_progress_logs" ON public.pei_progress_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_aee_sessions" ON public.aee_sessions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_paee_plans" ON public.paee_plans FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_inclusion_metrics" ON public.inclusion_metrics FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Triggers updated_at
CREATE TRIGGER update_student_inclusion_profiles_updated_at BEFORE UPDATE ON public.student_inclusion_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_pei_plans_updated_at BEFORE UPDATE ON public.pei_plans FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_pei_goals_updated_at BEFORE UPDATE ON public.pei_goals FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_paee_plans_updated_at BEFORE UPDATE ON public.paee_plans FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
