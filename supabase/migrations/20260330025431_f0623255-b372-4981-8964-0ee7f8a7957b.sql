
-- 1. Remover políticas antigas
DROP POLICY IF EXISTS "Authenticated can read medical reports" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can upload medical reports" ON storage.objects;

-- 2. SELECT restrito a roles de gestão
CREATE POLICY "Staff can read medical reports"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'medical-reports'
    AND get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar')
  );

-- 3. INSERT restrito a roles de gestão
CREATE POLICY "Staff can upload medical reports"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'medical-reports'
    AND get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar')
  );
