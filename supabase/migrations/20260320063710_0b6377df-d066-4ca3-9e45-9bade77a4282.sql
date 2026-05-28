
CREATE TABLE public.school_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  indicator text NOT NULL,
  target_value numeric NOT NULL DEFAULT 0,
  current_value numeric NOT NULL DEFAULT 0,
  academic_year integer NOT NULL DEFAULT 2026,
  unit text NOT NULL DEFAULT '%',
  notes text,
  created_by uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(school_id, indicator, academic_year)
);

ALTER TABLE public.school_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view school_goals"
  ON public.school_goals FOR SELECT TO authenticated
  USING (
    school_id = get_user_school_id(auth.uid())
    OR get_user_role(auth.uid()) = 'secretaria_educacao'
  );

CREATE POLICY "Secretaria can manage all school_goals"
  ON public.school_goals FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage own school_goals"
  ON public.school_goals FOR ALL TO authenticated
  USING (
    get_user_role(auth.uid()) = 'diretor'
    AND school_id = get_user_school_id(auth.uid())
  )
  WITH CHECK (
    get_user_role(auth.uid()) = 'diretor'
    AND school_id = get_user_school_id(auth.uid())
  );
