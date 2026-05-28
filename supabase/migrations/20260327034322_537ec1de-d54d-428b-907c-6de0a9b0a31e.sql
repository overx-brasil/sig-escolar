
-- Gov API Configuration table
CREATE TABLE IF NOT EXISTS public.gov_api_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_name text UNIQUE NOT NULL,
  api_label text NOT NULL,
  api_url text NOT NULL,
  token_url text NOT NULL DEFAULT 'https://sso.acesso.gov.br/token',
  client_id text,
  client_secret text,
  enabled boolean DEFAULT false,
  last_tested_at timestamptz,
  last_test_status text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Gov API Logs table
CREATE TABLE IF NOT EXISTS public.gov_api_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_name text NOT NULL,
  endpoint text,
  request_hash text,
  status_code integer,
  response_time_ms integer,
  success boolean DEFAULT false,
  error_message text,
  user_id uuid,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.gov_api_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gov_api_logs ENABLE ROW LEVEL SECURITY;

-- RLS for gov_api_config: only secretaria/dev can manage
CREATE POLICY "Admin can manage gov_api_config"
  ON public.gov_api_config FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- RLS for gov_api_logs: admin can read all, insert for authenticated
CREATE POLICY "Admin can read gov_api_logs"
  ON public.gov_api_logs FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "Authenticated can insert gov_api_logs"
  ON public.gov_api_logs FOR INSERT TO authenticated
  WITH CHECK (true);

-- Seed initial API configs
INSERT INTO public.gov_api_config (api_name, api_label, api_url) VALUES
  ('cpf', 'Validação CPF (DataValid)', 'https://gateway.apiserpro.serpro.gov.br/datavalid/v3/validate/pf'),
  ('cep', 'Consulta CEP (Endereços)', 'https://gateway.apiserpro.serpro.gov.br/consulta-cep/v1/cep'),
  ('cadunico', 'CadÚnico (Vulnerabilidade Social)', 'https://gateway.apiserpro.serpro.gov.br/cadunico/v1/consulta'),
  ('pcd', 'Pessoa com Deficiência', 'https://gateway.apiserpro.serpro.gov.br/pcd/v1/consulta'),
  ('cnpj', 'Consulta CNPJ (Fornecedores)', 'https://gateway.apiserpro.serpro.gov.br/consulta-cnpj/v1/cnpj')
ON CONFLICT (api_name) DO NOTHING;

-- Trigger for updated_at
CREATE TRIGGER update_gov_api_config_updated_at
  BEFORE UPDATE ON public.gov_api_config
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
