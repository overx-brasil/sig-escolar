
-- lesson_plans: add coordenador_pedagogico to write policy
DROP POLICY IF EXISTS "Teachers can manage own lesson plans" ON public.lesson_plans;
CREATE POLICY "Teachers can manage own lesson plans" ON public.lesson_plans
FOR ALL TO authenticated
USING (
  (get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico']))
  AND (school_id = get_user_school_id(auth.uid()))
)
WITH CHECK (
  (get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico']))
  AND (school_id = get_user_school_id(auth.uid()))
);

-- attendance: add coordenador_pedagogico to write policy
DROP POLICY IF EXISTS "Teachers can manage attendance" ON public.attendance;
CREATE POLICY "Teachers can manage attendance" ON public.attendance
FOR ALL TO authenticated
USING (
  (get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico']))
  AND (EXISTS (SELECT 1 FROM classes c WHERE c.id = attendance.class_id AND c.school_id = get_user_school_id(auth.uid())))
)
WITH CHECK (
  (get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico']))
  AND (EXISTS (SELECT 1 FROM classes c WHERE c.id = attendance.class_id AND c.school_id = get_user_school_id(auth.uid())))
);

-- grades: add coordenador_pedagogico to write policy
DROP POLICY IF EXISTS "Teachers can manage grades" ON public.grades;
CREATE POLICY "Teachers can manage grades" ON public.grades
FOR ALL TO authenticated
USING (
  (get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico']))
  AND (EXISTS (SELECT 1 FROM classes c WHERE c.id = grades.class_id AND c.school_id = get_user_school_id(auth.uid())))
)
WITH CHECK (
  (get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico']))
  AND (EXISTS (SELECT 1 FROM classes c WHERE c.id = grades.class_id AND c.school_id = get_user_school_id(auth.uid())))
);

-- communications: add coordenador_pedagogico to write policy
DROP POLICY IF EXISTS "Diretor can manage school communications" ON public.communications;
CREATE POLICY "Staff can manage school communications" ON public.communications
FOR ALL TO authenticated
USING (
  (get_user_role(auth.uid()) = ANY (ARRAY['diretor','secretario_escolar','coordenador_pedagogico']))
  AND ((school_id = get_user_school_id(auth.uid())) OR (school_id IS NULL))
)
WITH CHECK (
  (get_user_role(auth.uid()) = ANY (ARRAY['diretor','secretario_escolar','coordenador_pedagogico']))
  AND (school_id = get_user_school_id(auth.uid()))
);
