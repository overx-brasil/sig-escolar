
-- Migration 2: Tabelas de controle MEC

CREATE TABLE IF NOT EXISTS public.mec_education_stages (
  code INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  level TEXT NOT NULL
);

INSERT INTO public.mec_education_stages (code, name, level) VALUES
(1, 'Educação Infantil - Creche', 'Educação Infantil'),
(2, 'Educação Infantil - Pré-escola', 'Educação Infantil'),
(4, 'Ensino Fundamental - Anos Iniciais (1º ao 5º ano)', 'Ensino Fundamental'),
(5, 'Ensino Fundamental - Anos Finais (6º ao 9º ano)', 'Ensino Fundamental'),
(6, 'Ensino Médio', 'Ensino Médio'),
(7, 'EJA - Ensino Fundamental', 'EJA'),
(8, 'EJA - Ensino Médio', 'EJA'),
(0, 'AEE - Atendimento Educacional Especializado', 'Educação Especial')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.mec_integration_config (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  environment TEXT NOT NULL DEFAULT 'homologacao',
  api_base_url TEXT NOT NULL DEFAULT 'https://api-cmde.hmg.gestaopresente.mec.gov.br/v1',
  municipality_code TEXT NOT NULL DEFAULT '',
  municipality_name TEXT NOT NULL DEFAULT '',
  state_code TEXT NOT NULL DEFAULT 'CE',
  operator_name TEXT,
  operator_email TEXT,
  operator_cpf TEXT,
  is_active BOOLEAN DEFAULT false,
  last_sync TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.mec_integration_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mec_config_select" ON public.mec_integration_config
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

CREATE POLICY "mec_config_all" ON public.mec_integration_config
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

CREATE TABLE IF NOT EXISTS public.mec_sync_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sync_type TEXT NOT NULL,
  environment TEXT NOT NULL DEFAULT 'homologacao',
  total_records INTEGER DEFAULT 0,
  success_count INTEGER DEFAULT 0,
  error_count INTEGER DEFAULT 0,
  errors JSONB DEFAULT '[]',
  started_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ,
  status TEXT DEFAULT 'em_andamento',
  initiated_by UUID,
  response_data JSONB
);

ALTER TABLE public.mec_sync_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mec_sync_log_select" ON public.mec_sync_log
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "mec_sync_log_insert" ON public.mec_sync_log
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

CREATE TABLE IF NOT EXISTS public.mec_export_queue (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  record_type TEXT NOT NULL,
  record_id UUID NOT NULL,
  operation TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  validation_errors JSONB DEFAULT '[]',
  is_valid BOOLEAN DEFAULT false,
  sync_log_id UUID REFERENCES public.mec_sync_log(id),
  status TEXT DEFAULT 'pendente',
  mec_response JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.mec_export_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mec_queue_select" ON public.mec_export_queue
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

CREATE POLICY "mec_queue_all" ON public.mec_export_queue
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));
