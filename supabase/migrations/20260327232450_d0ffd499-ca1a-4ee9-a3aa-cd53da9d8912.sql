
-- FIX 1: whatsapp_message_queue - Remove public/anon full access, restrict to authenticated secretaria
DROP POLICY IF EXISTS "Service role full access" ON public.whatsapp_message_queue;

CREATE POLICY "Secretaria can manage message queue"
  ON public.whatsapp_message_queue FOR ALL
  TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));

CREATE POLICY "Authenticated can insert messages"
  ON public.whatsapp_message_queue FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- FIX 2: pre_enrollments - Restrict anonymous SELECT to require exact protocol match
-- The current policy exposes ALL records because protocol IS NOT NULL is always true
DROP POLICY IF EXISTS "Public can view by protocol" ON public.pre_enrollments;

-- Create a secure function for protocol lookup that returns minimal data
CREATE OR REPLACE FUNCTION public.lookup_pre_enrollment_by_protocol(p_protocol text)
RETURNS TABLE(
  id uuid,
  student_name text,
  status text,
  protocol text,
  created_at timestamptz
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT pe.id, pe.student_name, pe.status, pe.protocol, pe.created_at
  FROM public.pre_enrollments pe
  WHERE pe.protocol = p_protocol
  LIMIT 1;
$$;

-- FIX 3: govbr_auth_states - Ensure RLS is enabled and add restrictive policy
ALTER TABLE IF EXISTS public.govbr_auth_states ENABLE ROW LEVEL SECURITY;

-- Only service role should access OAuth state tokens (managed by Edge Functions)
-- No policy = deny all, which is correct for service-role-only access

-- FIX 4: document_generation_log - Restrict anonymous access to minimal verification
DROP POLICY IF EXISTS "Public can verify documents by code" ON public.document_generation_log;

CREATE OR REPLACE FUNCTION public.verify_document_by_code(p_code text)
RETURNS TABLE(
  is_valid boolean,
  document_type text,
  generated_at timestamptz
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT 
    true AS is_valid,
    dgl.document_type,
    dgl.generated_at
  FROM public.document_generation_log dgl
  WHERE dgl.verification_code = p_code
  LIMIT 1;
$$;
