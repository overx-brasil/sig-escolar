
-- Fix: restrict audit_log inserts to the user's own ID
DROP POLICY "Authenticated can insert audit log" ON public.audit_log;

CREATE POLICY "Authenticated can insert own audit log" ON public.audit_log
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
