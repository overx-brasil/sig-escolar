-- Fix council_members: drop the old permissive SELECT policy
DROP POLICY IF EXISTS "Authenticated users view council members" ON public.council_members;

-- Fix profiles UPDATE: prevent role escalation
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()));

-- Fix teacher_absences: restrict via teacher_schools join
DROP POLICY IF EXISTS "Authenticated can view absences" ON public.teacher_absences;
CREATE POLICY "Users can view school teacher absences"
  ON public.teacher_absences FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
    OR EXISTS (
      SELECT 1 FROM public.teacher_schools ts
      WHERE ts.teacher_id = teacher_absences.teacher_id
        AND ts.school_id = public.get_user_school_id(auth.uid())
    )
  );

-- Fix remote_lessons: restrict via class's school
DROP POLICY IF EXISTS "Authenticated can view published lessons" ON public.remote_lessons;
CREATE POLICY "Users can view school remote lessons"
  ON public.remote_lessons FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
    OR EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = remote_lessons.class_id
        AND c.school_id = public.get_user_school_id(auth.uid())
    )
  );