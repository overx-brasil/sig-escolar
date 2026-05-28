
-- Mental Health Screenings
CREATE TABLE IF NOT EXISTS public.mental_health_screenings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  screened_by UUID REFERENCES public.profiles(id),
  screening_date DATE NOT NULL DEFAULT CURRENT_DATE,
  academic_year INT NOT NULL DEFAULT 2026,
  anxiety_signs BOOLEAN DEFAULT false,
  depression_signs BOOLEAN DEFAULT false,
  self_harm_signs BOOLEAN DEFAULT false,
  suicidal_ideation BOOLEAN DEFAULT false,
  bullying_victim BOOLEAN DEFAULT false,
  bullying_aggressor BOOLEAN DEFAULT false,
  social_isolation BOOLEAN DEFAULT false,
  sleep_issues BOOLEAN DEFAULT false,
  appetite_changes BOOLEAN DEFAULT false,
  academic_decline BOOLEAN DEFAULT false,
  family_conflict BOOLEAN DEFAULT false,
  substance_use BOOLEAN DEFAULT false,
  risk_level TEXT NOT NULL DEFAULT 'baixo',
  observations TEXT,
  referral_needed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Mental Health Referrals
CREATE TABLE IF NOT EXISTS public.mental_health_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  screening_id UUID REFERENCES public.mental_health_screenings(id),
  referral_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente',
  priority TEXT NOT NULL DEFAULT 'media',
  referred_by UUID REFERENCES public.profiles(id),
  referred_at TIMESTAMPTZ DEFAULT now(),
  external_protocol TEXT,
  external_professional TEXT,
  external_unit TEXT,
  feedback_notes TEXT,
  return_date DATE,
  follow_up_date DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Mental Health Seal Criteria
CREATE TABLE IF NOT EXISTS public.mental_health_seal_criteria (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year INT NOT NULL DEFAULT 2026,
  has_psychologist BOOLEAN DEFAULT false,
  psychologist_ratio NUMERIC DEFAULT 0,
  has_social_worker BOOLEAN DEFAULT false,
  has_pse_partnership BOOLEAN DEFAULT false,
  has_raps_protocol BOOLEAN DEFAULT false,
  screening_coverage_pct NUMERIC DEFAULT 0,
  referral_resolution_pct NUMERIC DEFAULT 0,
  anti_bullying_program BOOLEAN DEFAULT false,
  teacher_training_hours INT DEFAULT 0,
  seal_eligible BOOLEAN DEFAULT false,
  seal_score NUMERIC DEFAULT 0,
  evaluated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(school_id, academic_year)
);

-- Enable RLS
ALTER TABLE public.mental_health_screenings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mental_health_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mental_health_seal_criteria ENABLE ROW LEVEL SECURITY;

-- RLS Policies for screenings
CREATE POLICY "screenings_select" ON public.mental_health_screenings
  FOR SELECT TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico')
    AND (
      public.get_user_role(auth.uid()) = 'secretaria_educacao'
      OR school_id = public.get_user_school_id(auth.uid())
    )
  );

CREATE POLICY "screenings_insert" ON public.mental_health_screenings
  FOR INSERT TO authenticated WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico')
  );

CREATE POLICY "screenings_update" ON public.mental_health_screenings
  FOR UPDATE TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico')
  );

-- RLS Policies for referrals
CREATE POLICY "referrals_select" ON public.mental_health_referrals
  FOR SELECT TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico')
    AND (
      public.get_user_role(auth.uid()) = 'secretaria_educacao'
      OR school_id = public.get_user_school_id(auth.uid())
    )
  );

CREATE POLICY "referrals_insert" ON public.mental_health_referrals
  FOR INSERT TO authenticated WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico')
  );

CREATE POLICY "referrals_update" ON public.mental_health_referrals
  FOR UPDATE TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico')
  );

-- RLS Policies for seal criteria
CREATE POLICY "seal_select" ON public.mental_health_seal_criteria
  FOR SELECT TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico')
  );

CREATE POLICY "seal_insert" ON public.mental_health_seal_criteria
  FOR INSERT TO authenticated WITH CHECK (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );

CREATE POLICY "seal_update" ON public.mental_health_seal_criteria
  FOR UPDATE TO authenticated USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );
