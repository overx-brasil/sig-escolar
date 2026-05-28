
-- Fix overly permissive RLS on lesson_progress
DROP POLICY IF EXISTS "lesson_progress_insert" ON public.lesson_progress;
DROP POLICY IF EXISTS "lesson_progress_update" ON public.lesson_progress;

CREATE POLICY "lesson_progress_insert" ON public.lesson_progress
  FOR INSERT TO authenticated WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor','diretor','coordenador_pedagogico','professor','secretario_escolar')
  );

CREATE POLICY "lesson_progress_update" ON public.lesson_progress
  FOR UPDATE TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor','diretor','coordenador_pedagogico','professor','secretario_escolar')
  );
