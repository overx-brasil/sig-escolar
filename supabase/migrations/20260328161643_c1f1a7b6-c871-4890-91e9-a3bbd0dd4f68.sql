
-- Enrich question_bank
ALTER TABLE public.question_bank ADD COLUMN IF NOT EXISTS media_url TEXT;
ALTER TABLE public.question_bank ADD COLUMN IF NOT EXISTS media_type TEXT;
ALTER TABLE public.question_bank ADD COLUMN IF NOT EXISTS reference_url TEXT;
ALTER TABLE public.question_bank ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE public.question_bank ADD COLUMN IF NOT EXISTS tags JSONB DEFAULT '[]';

-- Enrich assessments
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS instructions TEXT;
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS external_link TEXT;
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS allow_external_submission BOOLEAN DEFAULT false;
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS passing_score NUMERIC(5,2);

-- NPS Surveys
CREATE TABLE IF NOT EXISTS public.nps_surveys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  survey_type TEXT NOT NULL DEFAULT 'internal',
  target_audience TEXT NOT NULL DEFAULT 'alunos',
  created_by UUID REFERENCES auth.users(id),
  is_active BOOLEAN DEFAULT true,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  is_anonymous BOOLEAN DEFAULT true,
  public_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- NPS Questions
CREATE TABLE IF NOT EXISTS public.nps_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id UUID REFERENCES public.nps_surveys(id) ON DELETE CASCADE NOT NULL,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'nps_score',
  options JSONB,
  sort_order INT DEFAULT 0,
  is_required BOOLEAN DEFAULT true
);

-- NPS Responses
CREATE TABLE IF NOT EXISTS public.nps_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id UUID REFERENCES public.nps_surveys(id) ON DELETE CASCADE NOT NULL,
  respondent_id UUID REFERENCES auth.users(id),
  respondent_name TEXT,
  respondent_type TEXT NOT NULL DEFAULT 'comunidade',
  answers JSONB DEFAULT '[]',
  nps_score INT,
  comment TEXT,
  submitted_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE public.nps_surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nps_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nps_responses ENABLE ROW LEVEL SECURITY;

-- nps_surveys: staff can manage, public can select by token
CREATE POLICY "Staff can manage nps_surveys" ON public.nps_surveys
  FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor')
    OR school_id = public.get_user_school_id(auth.uid())
  );

CREATE POLICY "Public can view active surveys by token" ON public.nps_surveys
  FOR SELECT TO anon
  USING (is_active = true AND public_token IS NOT NULL);

-- nps_questions: same as surveys
CREATE POLICY "Staff can manage nps_questions" ON public.nps_questions
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.nps_surveys s WHERE s.id = survey_id
      AND (
        public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor')
        OR s.school_id = public.get_user_school_id(auth.uid())
      )
    )
  );

CREATE POLICY "Public can view questions of active surveys" ON public.nps_questions
  FOR SELECT TO anon
  USING (
    EXISTS (SELECT 1 FROM public.nps_surveys s WHERE s.id = survey_id AND s.is_active = true AND s.public_token IS NOT NULL)
  );

-- nps_responses: anyone can insert, staff can select
CREATE POLICY "Anyone can submit nps_responses" ON public.nps_responses
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Staff can view nps_responses" ON public.nps_responses
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.nps_surveys s WHERE s.id = survey_id
      AND (
        public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor')
        OR s.school_id = public.get_user_school_id(auth.uid())
      )
    )
  );
