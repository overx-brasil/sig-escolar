-- Fix transport_students: restrict SELECT to school-scoped access
DROP POLICY IF EXISTS "Authenticated can view transport students" ON public.transport_students;
CREATE POLICY "School users can view transport students"
  ON public.transport_students FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
    OR public.get_user_role(auth.uid()) = 'coordenador_transporte'
    OR EXISTS (
      SELECT 1 FROM public.transport_routes r
      WHERE r.id = transport_students.route_id
        AND r.school_id = public.get_user_school_id(auth.uid())
    )
  );

-- Fix library_reservations: restrict SELECT to same school
DROP POLICY IF EXISTS "Authenticated users can view reservations" ON public.library_reservations;
CREATE POLICY "School users can view library reservations"
  ON public.library_reservations FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
    OR school_id = public.get_user_school_id(auth.uid())
  );

-- Fix login_history: restrict anon INSERT to service_role pattern
DROP POLICY IF EXISTS "Anon can insert login_history" ON public.login_history;
-- Keep authenticated INSERT but scope to own user_id
DROP POLICY IF EXISTS "Users can insert login_history" ON public.login_history;
CREATE POLICY "Users can insert own login_history"
  ON public.login_history FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());