-- Lote 11 — Fix privilege escalation on profiles INSERT + contracts SELECT

-- 1. Fix profiles INSERT: force role = 'responsavel' for self-registration
DROP POLICY IF EXISTS "Allow insert own profile" ON public.profiles;
CREATE POLICY "Allow insert own profile"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid() AND role = 'responsavel');

-- 2. Restrict contracts SELECT to school-scoped access
DROP POLICY IF EXISTS "Authenticated users can view contracts" ON public.contracts;
DROP POLICY IF EXISTS "Dir/Cont can view contracts" ON public.contracts;
CREATE POLICY "School users can view contracts"
  ON public.contracts FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
    OR school_id = public.get_user_school_id(auth.uid())
  );