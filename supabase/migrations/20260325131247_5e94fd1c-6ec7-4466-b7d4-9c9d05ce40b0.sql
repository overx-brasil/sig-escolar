CREATE TABLE IF NOT EXISTS public.api_health_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  function_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ok',
  response_time_ms INTEGER,
  error_message TEXT,
  checked_at TIMESTAMPTZ DEFAULT now(),
  checked_by UUID
);

ALTER TABLE public.api_health_checks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Master roles can manage health checks"
  ON public.api_health_checks
  FOR ALL
  TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  );

CREATE INDEX idx_api_health_checks_function ON public.api_health_checks(function_name);
CREATE INDEX idx_api_health_checks_checked_at ON public.api_health_checks(checked_at DESC);