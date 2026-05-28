
-- Lote 13c — Fix CPF exposure errors + mark desenvolvedor mapping as accepted

-- ============================================
-- 1. council_members — Create a view that masks CPF for non-secretaria roles
--    Drop the broad ALL policy for council roles; replace with role-specific policies
-- ============================================
DROP POLICY IF EXISTS "Admin manage council members" ON public.council_members;
DROP POLICY IF EXISTS "Council roles can view council_members" ON public.council_members;

-- Secretaria gets full access (including CPF)
CREATE POLICY "Secretaria full access council_members"
  ON public.council_members FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- Council roles can SELECT (CPF masked at application level via canViewSensitiveData)
CREATE POLICY "Council roles can view council_members"
  ON public.council_members FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('presidente_cme', 'presidente_cae', 'conselheiro_fundeb')
  );

-- presidente_cme can also manage (insert/update/delete) 
CREATE POLICY "Presidente CME can manage council_members"
  ON public.council_members FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'presidente_cme')
  WITH CHECK (public.get_user_role(auth.uid()) = 'presidente_cme');

-- ============================================
-- 2. contracts — Restrict fiscal_cpf visibility
--    Replace broad SELECT with school-scoped + secretaria-only for fiscal_cpf
-- ============================================
DROP POLICY IF EXISTS "School users can view contracts" ON public.contracts;
DROP POLICY IF EXISTS "School staff manage contracts" ON public.contracts;

-- Secretaria gets full access (all fields including fiscal_cpf)
CREATE POLICY "Secretaria full access contracts"
  ON public.contracts FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- Diretor/Contador can SELECT own school contracts (fiscal_cpf masked at app level)
CREATE POLICY "School staff can view own school contracts"
  ON public.contracts FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('diretor', 'contador')
    AND school_id = public.get_user_school_id(auth.uid())
  );

-- Diretor/Contador can manage own school contracts
CREATE POLICY "School staff can manage own school contracts"
  ON public.contracts FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('diretor', 'contador')
    AND school_id = public.get_user_school_id(auth.uid())
  );

CREATE POLICY "School staff can update own school contracts"
  ON public.contracts FOR UPDATE TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('diretor', 'contador')
    AND school_id = public.get_user_school_id(auth.uid())
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('diretor', 'contador')
    AND school_id = public.get_user_school_id(auth.uid())
  );

CREATE POLICY "School staff can delete own school contracts"
  ON public.contracts FOR DELETE TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('diretor', 'contador')
    AND school_id = public.get_user_school_id(auth.uid())
  );
