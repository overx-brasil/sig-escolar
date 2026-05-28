
CREATE TABLE IF NOT EXISTS public.investment_potential_config (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  academic_year INTEGER DEFAULT 2026 NOT NULL,
  vaaf_min DECIMAL DEFAULT 5699.17,
  vaat_min DECIMAL DEFAULT 8071.76,
  factor_creche_integral DECIMAL DEFAULT 1.55,
  factor_creche_parcial DECIMAL DEFAULT 1.00,
  factor_pre_escola_integral DECIMAL DEFAULT 1.50,
  factor_pre_escola_parcial DECIMAL DEFAULT 1.00,
  factor_fund_iniciais_integral DECIMAL DEFAULT 1.50,
  factor_fund_iniciais_parcial DECIMAL DEFAULT 1.00,
  factor_fund_finais_integral DECIMAL DEFAULT 1.50,
  factor_fund_finais_parcial DECIMAL DEFAULT 1.05,
  factor_eja DECIMAL DEFAULT 0.80,
  factor_educacao_especial DECIMAL DEFAULT 1.40,
  factor_aee_dupla DECIMAL DEFAULT 1.40,
  multiplier_indigena_quilombola DECIMAL DEFAULT 1.40,
  multiplier_rural DECIMAL DEFAULT 1.15,
  multiplier_ept DECIMAL DEFAULT 1.35,
  pnae_fundamental DECIMAL DEFAULT 0.57,
  pnae_pre_escola DECIMAL DEFAULT 0.82,
  pnae_creche DECIMAL DEFAULT 1.37,
  pnae_indigena_quilombola DECIMAL DEFAULT 0.98,
  pnae_integral DECIMAL DEFAULT 1.57,
  pnae_eja DECIMAL DEFAULT 0.57,
  pnae_aee DECIMAL DEFAULT 0.82,
  pnae_dias_letivos INTEGER DEFAULT 200,
  vaar_estimated_total DECIMAL DEFAULT 680000,
  pdde_basico_per_student DECIMAL DEFAULT 25.00,
  pdde_equidade_srm DECIMAL DEFAULT 10000.00,
  pdde_equidade_campo DECIMAL DEFAULT 8000.00,
  contract_cost DECIMAL DEFAULT 2058421,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(academic_year)
);

ALTER TABLE public.investment_potential_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "secretaria and diretor can read config"
  ON public.investment_potential_config
  FOR SELECT
  TO authenticated
  USING (
    get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor')
  );

CREATE POLICY "secretaria can manage config"
  ON public.investment_potential_config
  FOR ALL
  TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

INSERT INTO public.investment_potential_config (academic_year) VALUES (2026) ON CONFLICT (academic_year) DO NOTHING;
