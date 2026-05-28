
-- Fix privilege escalation: directors can only create non-admin roles
DROP POLICY IF EXISTS "Admins can insert profiles" ON public.profiles;

-- Secretaria can insert any role
CREATE POLICY "Secretaria can insert profiles"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );

-- Diretor can insert profiles only with school-level roles (never admin/dev)
CREATE POLICY "Diretor can insert school profiles"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role(auth.uid()) = 'diretor'
    AND role NOT IN ('secretaria_educacao', 'desenvolvedor', 'presidente_cme')
    AND (school_id = public.get_user_school_id(auth.uid()))
  );
