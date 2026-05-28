
DROP POLICY IF EXISTS "Staff can manage nps_surveys" ON public.nps_surveys;

CREATE POLICY "Staff can manage nps_surveys"
  ON public.nps_surveys
  FOR ALL
  TO authenticated
  USING (
    (get_user_role(auth.uid()) = ANY (ARRAY['secretaria_educacao'::text, 'desenvolvedor'::text]))
    OR (school_id = get_user_school_id(auth.uid()))
  )
  WITH CHECK (
    (get_user_role(auth.uid()) = ANY (ARRAY['secretaria_educacao'::text, 'desenvolvedor'::text]))
    OR (school_id = get_user_school_id(auth.uid()))
  );

-- Also fix nps_questions policy
DROP POLICY IF EXISTS "Staff can manage nps_questions" ON public.nps_questions;

CREATE POLICY "Staff can manage nps_questions"
  ON public.nps_questions
  FOR ALL
  TO authenticated
  USING (
    survey_id IN (
      SELECT id FROM public.nps_surveys
      WHERE (get_user_role(auth.uid()) = ANY (ARRAY['secretaria_educacao'::text, 'desenvolvedor'::text]))
        OR (school_id = get_user_school_id(auth.uid()))
    )
  )
  WITH CHECK (
    survey_id IN (
      SELECT id FROM public.nps_surveys
      WHERE (get_user_role(auth.uid()) = ANY (ARRAY['secretaria_educacao'::text, 'desenvolvedor'::text]))
        OR (school_id = get_user_school_id(auth.uid()))
    )
  );
