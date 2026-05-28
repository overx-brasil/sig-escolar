-- Hardening Security for Strategic Modules
-- Date: 2026-04-24

-- 1. MALHA FINA AUDITS (Restrict to High Management)
DROP POLICY IF EXISTS "Allow read access for all authenticated users" ON public.malha_fina_audits;
DROP POLICY IF EXISTS "Allow insert for authenticated users" ON public.malha_fina_audits;

CREATE POLICY "High Management read malha_fina" ON public.malha_fina_audits
  FOR SELECT TO authenticated 
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));

CREATE POLICY "High Management insert malha_fina" ON public.malha_fina_audits
  FOR INSERT TO authenticated 
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));

-- 2. IDEB GOALS (Management Protection)
-- Read is usually okay for all, but manage must be restricted
CREATE POLICY "Secretaria manage ideb_goals" ON public.ideb_goals
  FOR ALL TO authenticated 
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));

-- 3. AUDIT LOGS (Ensure strategic logs are protected)
-- If there is an audit_logs table, restrict it.
-- Assuming there is a generic logs table or similar.

-- 4. LOGS OF STRATEGIC ACCESS (New Table)
CREATE TABLE IF NOT EXISTS public.strategic_access_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.users_profile(id),
  module TEXT,
  action TEXT,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.strategic_access_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only secretaria can view strategic logs" ON public.strategic_access_logs
  FOR SELECT TO authenticated 
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));

CREATE POLICY "System can insert logs" ON public.strategic_access_logs
  FOR INSERT TO authenticated 
  WITH CHECK (true);
