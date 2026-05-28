-- Lote 10 — Final RLS Hardening

-- 1. council_members: restrict SELECT to council/admin roles only (PII protection)
DROP POLICY IF EXISTS "Authenticated users can view council_members" ON public.council_members;
CREATE POLICY "Council roles can view council_members"
  ON public.council_members FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN (
      'secretaria_educacao', 'presidente_cme', 'presidente_cae', 'conselheiro_fundeb'
    )
  );

-- 2. govbr_auth_states: remove permissive DELETE and INSERT
DROP POLICY IF EXISTS "Anyone can delete govbr_auth_states" ON public.govbr_auth_states;
DROP POLICY IF EXISTS "Anyone can insert govbr_auth_states" ON public.govbr_auth_states;
DROP POLICY IF EXISTS "Anyone can select govbr_auth_states" ON public.govbr_auth_states;

-- Service role manages all govbr_auth_states (edge functions use service_role key)
CREATE POLICY "Service role manages govbr_auth_states"
  ON public.govbr_auth_states FOR ALL TO service_role
  USING (true) WITH CHECK (true);