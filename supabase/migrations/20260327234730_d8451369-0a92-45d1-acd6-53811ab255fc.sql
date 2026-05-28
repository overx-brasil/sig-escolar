
-- Banco de Questões
CREATE TABLE IF NOT EXISTS public.question_bank (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'multiple_choice',
  options JSONB DEFAULT '[]'::jsonb,
  correct_answer TEXT,
  difficulty TEXT DEFAULT 'media',
  bncc_skill_code TEXT,
  explanation TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.question_bank ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers manage own school questions"
  ON public.question_bank FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','coordenador_pedagogico','professor')
    AND (school_id IS NULL OR school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','coordenador_pedagogico','professor')
  );

-- Avaliações
CREATE TABLE IF NOT EXISTS public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assessment_type TEXT NOT NULL DEFAULT 'prova',
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  duration_minutes INT DEFAULT 60,
  max_attempts INT DEFAULT 1,
  is_published BOOLEAN DEFAULT false,
  shuffle_questions BOOLEAN DEFAULT false,
  show_results_after TEXT DEFAULT 'submission',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff manage assessments"
  ON public.assessments FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','coordenador_pedagogico','professor')
    AND (school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','coordenador_pedagogico','professor')
  );

-- Questões da Avaliação
CREATE TABLE IF NOT EXISTS public.assessment_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID REFERENCES public.assessments(id) ON DELETE CASCADE NOT NULL,
  question_id UUID REFERENCES public.question_bank(id) ON DELETE CASCADE NOT NULL,
  sort_order INT DEFAULT 0,
  points NUMERIC(5,2) DEFAULT 1.0
);

ALTER TABLE public.assessment_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Inherit assessment access for questions"
  ON public.assessment_questions FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.assessments a WHERE a.id = assessment_id
      AND (a.school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.assessments a WHERE a.id = assessment_id
      AND (a.school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao'))
  );

-- Submissões
CREATE TABLE IF NOT EXISTS public.assessment_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID REFERENCES public.assessments(id) ON DELETE CASCADE NOT NULL,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  started_at TIMESTAMPTZ DEFAULT now(),
  submitted_at TIMESTAMPTZ,
  score NUMERIC(6,2),
  max_score NUMERIC(6,2),
  status TEXT DEFAULT 'em_andamento',
  attempt_number INT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.assessment_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff view submissions"
  ON public.assessment_submissions FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.assessments a WHERE a.id = assessment_id
      AND (a.school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.assessments a WHERE a.id = assessment_id
      AND (a.school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao'))
  );

-- Respostas Individuais
CREATE TABLE IF NOT EXISTS public.assessment_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID REFERENCES public.assessment_submissions(id) ON DELETE CASCADE NOT NULL,
  question_id UUID REFERENCES public.question_bank(id) ON DELETE CASCADE NOT NULL,
  student_answer TEXT,
  is_correct BOOLEAN,
  points_earned NUMERIC(5,2) DEFAULT 0,
  teacher_feedback TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.assessment_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Inherit submission access for answers"
  ON public.assessment_answers FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.assessment_submissions s
      JOIN public.assessments a ON a.id = s.assessment_id
      WHERE s.id = submission_id
      AND (a.school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.assessment_submissions s
      JOIN public.assessments a ON a.id = s.assessment_id
      WHERE s.id = submission_id
      AND (a.school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao')
    )
  );
