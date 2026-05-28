
-- PRODUCTION RLS HARDENING

-- 1. student_inclusion_profiles (no school_id, join via students)
DROP POLICY IF EXISTS "auth_inclusion_profiles" ON public.student_inclusion_profiles;
CREATE POLICY "inclusion_profiles_select" ON public.student_inclusion_profiles FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM students s WHERE s.id = student_inclusion_profiles.student_id AND (s.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "inclusion_profiles_insert" ON public.student_inclusion_profiles FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM students s WHERE s.id = student_inclusion_profiles.student_id AND (s.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "inclusion_profiles_update" ON public.student_inclusion_profiles FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM students s WHERE s.id = student_inclusion_profiles.student_id AND (s.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "inclusion_profiles_delete" ON public.student_inclusion_profiles FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM students s WHERE s.id = student_inclusion_profiles.student_id AND get_user_role(auth.uid()) = 'secretaria_educacao'));

-- 2. aee_sessions
DROP POLICY IF EXISTS "auth_aee_sessions" ON public.aee_sessions;
CREATE POLICY "aee_sessions_select" ON public.aee_sessions FOR SELECT TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "aee_sessions_insert" ON public.aee_sessions FOR INSERT TO authenticated
WITH CHECK (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "aee_sessions_update" ON public.aee_sessions FOR UPDATE TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "aee_sessions_delete" ON public.aee_sessions FOR DELETE TO authenticated
USING (get_user_role(auth.uid()) = 'secretaria_educacao');

-- 3. pei_plans
DROP POLICY IF EXISTS "auth_pei_plans" ON public.pei_plans;
CREATE POLICY "pei_plans_select" ON public.pei_plans FOR SELECT TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "pei_plans_insert" ON public.pei_plans FOR INSERT TO authenticated
WITH CHECK (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "pei_plans_update" ON public.pei_plans FOR UPDATE TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "pei_plans_delete" ON public.pei_plans FOR DELETE TO authenticated
USING (get_user_role(auth.uid()) = 'secretaria_educacao');

-- 4. pei_goals (FK = pei_id)
DROP POLICY IF EXISTS "auth_pei_goals" ON public.pei_goals;
CREATE POLICY "pei_goals_select" ON public.pei_goals FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM pei_plans p WHERE p.id = pei_goals.pei_id AND (p.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "pei_goals_insert" ON public.pei_goals FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM pei_plans p WHERE p.id = pei_goals.pei_id AND (p.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "pei_goals_update" ON public.pei_goals FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM pei_plans p WHERE p.id = pei_goals.pei_id AND (p.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "pei_goals_delete" ON public.pei_goals FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM pei_plans p WHERE p.id = pei_goals.pei_id AND get_user_role(auth.uid()) = 'secretaria_educacao'));

-- 5. pei_progress_logs
DROP POLICY IF EXISTS "auth_pei_progress_logs" ON public.pei_progress_logs;
CREATE POLICY "pei_progress_logs_select" ON public.pei_progress_logs FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM pei_goals g JOIN pei_plans p ON p.id = g.pei_id WHERE g.id = pei_progress_logs.goal_id AND (p.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "pei_progress_logs_insert" ON public.pei_progress_logs FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM pei_goals g JOIN pei_plans p ON p.id = g.pei_id WHERE g.id = pei_progress_logs.goal_id AND (p.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "pei_progress_logs_update" ON public.pei_progress_logs FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM pei_goals g JOIN pei_plans p ON p.id = g.pei_id WHERE g.id = pei_progress_logs.goal_id AND (p.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "pei_progress_logs_delete" ON public.pei_progress_logs FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM pei_goals g JOIN pei_plans p ON p.id = g.pei_id WHERE g.id = pei_progress_logs.goal_id AND get_user_role(auth.uid()) = 'secretaria_educacao'));

-- 6. paee_plans
DROP POLICY IF EXISTS "auth_paee_plans" ON public.paee_plans;
CREATE POLICY "paee_plans_select" ON public.paee_plans FOR SELECT TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "paee_plans_insert" ON public.paee_plans FOR INSERT TO authenticated
WITH CHECK (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "paee_plans_update" ON public.paee_plans FOR UPDATE TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "paee_plans_delete" ON public.paee_plans FOR DELETE TO authenticated
USING (get_user_role(auth.uid()) = 'secretaria_educacao');

-- 7. inclusion_metrics
DROP POLICY IF EXISTS "auth_inclusion_metrics" ON public.inclusion_metrics;
CREATE POLICY "inclusion_metrics_select" ON public.inclusion_metrics FOR SELECT TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "inclusion_metrics_insert" ON public.inclusion_metrics FOR INSERT TO authenticated
WITH CHECK (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "inclusion_metrics_update" ON public.inclusion_metrics FOR UPDATE TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "inclusion_metrics_delete" ON public.inclusion_metrics FOR DELETE TO authenticated
USING (get_user_role(auth.uid()) = 'secretaria_educacao');

-- 8. transport_attendance (no school_id, join via trip->route)
DROP POLICY IF EXISTS "Users can delete transport attendance" ON public.transport_attendance;
DROP POLICY IF EXISTS "Users can manage transport attendance" ON public.transport_attendance;
DROP POLICY IF EXISTS "Users can update transport attendance" ON public.transport_attendance;
DROP POLICY IF EXISTS "Authenticated users can view transport attendance" ON public.transport_attendance;
CREATE POLICY "transport_attendance_select" ON public.transport_attendance FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM transport_trips t JOIN transport_routes r ON r.id = t.route_id WHERE t.id = transport_attendance.trip_id AND (r.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "transport_attendance_write" ON public.transport_attendance FOR ALL TO authenticated
USING (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_transporte']))
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_transporte']));

-- 9. transport_trips (no school_id, join via route)
DROP POLICY IF EXISTS "Users with transport permission can delete trips" ON public.transport_trips;
DROP POLICY IF EXISTS "Users with transport permission can insert trips" ON public.transport_trips;
DROP POLICY IF EXISTS "Users with transport permission can update trips" ON public.transport_trips;
DROP POLICY IF EXISTS "Authenticated users can view transport trips" ON public.transport_trips;
CREATE POLICY "transport_trips_select" ON public.transport_trips FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM transport_routes r WHERE r.id = transport_trips.route_id AND (r.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "transport_trips_write" ON public.transport_trips FOR ALL TO authenticated
USING (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_transporte']))
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_transporte']));

-- 10. uniform_exchanges (has school_id)
DROP POLICY IF EXISTS "Authenticated users can insert exchanges" ON public.uniform_exchanges;
DROP POLICY IF EXISTS "Authenticated users can update exchanges" ON public.uniform_exchanges;
DROP POLICY IF EXISTS "Authenticated users can view exchanges" ON public.uniform_exchanges;
CREATE POLICY "uniform_exchanges_select" ON public.uniform_exchanges FOR SELECT TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "uniform_exchanges_write" ON public.uniform_exchanges FOR INSERT TO authenticated
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'secretario_escolar']));
CREATE POLICY "uniform_exchanges_update" ON public.uniform_exchanges FOR UPDATE TO authenticated
USING (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'secretario_escolar']));

-- 11. kitchen_meal_deliveries (has school_id)
DROP POLICY IF EXISTS "Authenticated can insert kitchen_meal_deliveries" ON public.kitchen_meal_deliveries;
DROP POLICY IF EXISTS "Authenticated can update kitchen_meal_deliveries" ON public.kitchen_meal_deliveries;
DROP POLICY IF EXISTS "Authenticated can read kitchen_meal_deliveries" ON public.kitchen_meal_deliveries;
CREATE POLICY "kitchen_meal_deliveries_select" ON public.kitchen_meal_deliveries FOR SELECT TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "kitchen_meal_deliveries_write" ON public.kitchen_meal_deliveries FOR INSERT TO authenticated
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'nutricionista']));
CREATE POLICY "kitchen_meal_deliveries_update" ON public.kitchen_meal_deliveries FOR UPDATE TO authenticated
USING (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'nutricionista']));

-- 12. ai_generated_reports (has school_id)
DROP POLICY IF EXISTS "Authenticated can insert ai_generated_reports" ON public.ai_generated_reports;
DROP POLICY IF EXISTS "Authenticated can update ai_generated_reports" ON public.ai_generated_reports;
DROP POLICY IF EXISTS "Authenticated can read ai_generated_reports" ON public.ai_generated_reports;
CREATE POLICY "ai_reports_select" ON public.ai_generated_reports FOR SELECT TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "ai_reports_insert" ON public.ai_generated_reports FOR INSERT TO authenticated
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_pedagogico']));
CREATE POLICY "ai_reports_update" ON public.ai_generated_reports FOR UPDATE TO authenticated
USING (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_pedagogico']));

-- 13. login_history: remove anon SELECT all
DROP POLICY IF EXISTS "Anon can check login_history" ON public.login_history;

-- 14. pre_enrollments: restrict anon SELECT
DROP POLICY IF EXISTS "Public can view by protocol" ON public.pre_enrollments;
CREATE POLICY "Public can view by protocol" ON public.pre_enrollments FOR SELECT TO anon
USING (protocol IS NOT NULL);

-- 15. teachers (NO school_id, uses teacher_schools junction)
DROP POLICY IF EXISTS "Authenticated can view teachers" ON public.teachers;
DROP POLICY IF EXISTS "Diretor can manage school teachers" ON public.teachers;
CREATE POLICY "School staff can view their teachers" ON public.teachers FOR SELECT TO authenticated
USING (
  EXISTS (SELECT 1 FROM teacher_schools ts WHERE ts.teacher_id = teachers.id AND ts.school_id = get_user_school_id(auth.uid()))
  OR get_user_role(auth.uid()) = 'secretaria_educacao'
);
CREATE POLICY "Diretor can manage school teachers" ON public.teachers FOR ALL TO authenticated
USING (
  get_user_role(auth.uid()) = ANY(ARRAY['diretor', 'secretario_escolar'])
  AND EXISTS (SELECT 1 FROM teacher_schools ts WHERE ts.teacher_id = teachers.id AND ts.school_id = get_user_school_id(auth.uid()))
)
WITH CHECK (
  get_user_role(auth.uid()) = ANY(ARRAY['diretor', 'secretario_escolar'])
);
