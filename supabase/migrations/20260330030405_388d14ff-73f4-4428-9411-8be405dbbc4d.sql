
-- =============================================
-- 1. Council Members: scope SELECT by board
-- =============================================
DROP POLICY IF EXISTS "Council roles can view council_members" ON public.council_members;

CREATE POLICY "Council roles scoped view council_members"
  ON public.council_members FOR SELECT TO authenticated
  USING (
    (public.get_user_role(auth.uid()) = 'presidente_cme' 
     AND board_id IN (SELECT id FROM public.council_boards WHERE acronym = 'CME'))
    OR
    (public.get_user_role(auth.uid()) = 'presidente_cae'
     AND board_id IN (SELECT id FROM public.council_boards WHERE acronym = 'CAE'))
    OR
    (public.get_user_role(auth.uid()) = 'conselheiro_fundeb'
     AND board_id IN (SELECT id FROM public.council_boards WHERE acronym = 'FUNDEB'))
  );

-- =============================================
-- 2. Assessments: add school_id scoping
-- =============================================
DROP POLICY IF EXISTS "School staff manage assessments" ON public.assessments;

CREATE POLICY "School staff manage assessments"
  ON public.assessments FOR ALL TO authenticated
  USING (
    get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','coordenador_pedagogico','professor')
    AND (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')
  )
  WITH CHECK (
    get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','coordenador_pedagogico','professor')
    AND (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')
  );

-- =============================================
-- 3. Student Photos: make bucket private
-- =============================================
UPDATE storage.buckets SET public = false WHERE id = 'student-photos';

DROP POLICY IF EXISTS "Anyone can view student photos" ON storage.objects;

CREATE POLICY "Staff can view student photos"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'student-photos'
    AND get_user_role(auth.uid()) IN (
      'secretaria_educacao','diretor','coordenador_pedagogico',
      'professor','secretario_escolar'
    )
  );

DROP POLICY IF EXISTS "Authenticated can upload student photos" ON storage.objects;
CREATE POLICY "Staff can upload student photos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'student-photos'
    AND get_user_role(auth.uid()) IN (
      'secretaria_educacao','diretor','coordenador_pedagogico',
      'professor','secretario_escolar'
    )
  );

DROP POLICY IF EXISTS "Authenticated can update student photos" ON storage.objects;
CREATE POLICY "Staff can update student photos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'student-photos'
    AND get_user_role(auth.uid()) IN (
      'secretaria_educacao','diretor','coordenador_pedagogico',
      'professor','secretario_escolar'
    )
  )
  WITH CHECK (
    bucket_id = 'student-photos'
    AND get_user_role(auth.uid()) IN (
      'secretaria_educacao','diretor','coordenador_pedagogico',
      'professor','secretario_escolar'
    )
  );
