DROP POLICY IF EXISTS "Teachers can manage own lessons" ON public.remote_lessons;

CREATE POLICY "Teachers can manage own school lessons" ON public.remote_lessons
  FOR ALL TO authenticated
  USING (
    get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico'])
    AND EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = remote_lessons.class_id
        AND c.school_id = get_user_school_id(auth.uid())
    )
  )
  WITH CHECK (
    get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico'])
    AND EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = remote_lessons.class_id
        AND c.school_id = get_user_school_id(auth.uid())
    )
  );