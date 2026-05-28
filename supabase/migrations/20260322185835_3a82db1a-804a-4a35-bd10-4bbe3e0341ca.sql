-- 1. carbon_emission_factors: add notes + updated_at
ALTER TABLE public.carbon_emission_factors ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE public.carbon_emission_factors ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- 2. esg_scores: add sub-score detail columns
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS e_paper_digital_pct DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS e_co2_reduction DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS e_food_waste_reduction DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS e_transport_efficiency DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS s_attendance_rate DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS s_inclusion_pcd DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS s_active_search_resolved DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS s_family_engagement DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS s_meal_coverage DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS s_uniform_coverage DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS g_audit_compliance DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS g_financial_transparency DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS g_lgpd_compliance DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS g_educacenso_completion DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS g_data_quality DECIMAL DEFAULT 0;

-- 3. esg_ai_actions: add new columns
ALTER TABLE public.esg_ai_actions ADD COLUMN IF NOT EXISTS estimated_co2_impact_kg DECIMAL;
ALTER TABLE public.esg_ai_actions ADD COLUMN IF NOT EXISTS estimated_cost_savings_brl DECIMAL;
ALTER TABLE public.esg_ai_actions ADD COLUMN IF NOT EXISTS implementation_difficulty TEXT;
ALTER TABLE public.esg_ai_actions ADD COLUMN IF NOT EXISTS accepted_by UUID;
ALTER TABLE public.esg_ai_actions ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ;
ALTER TABLE public.esg_ai_actions ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- 4. Insert missing factor IMPRESSORA_PAG
INSERT INTO public.carbon_emission_factors (factor_code, description, value, unit, source, source_year, category, notes, is_active)
VALUES ('IMPRESSORA_PAG', 'Energia consumida por página impressa (laser)', 0.012, 'kWh/página', 'Energy Star — U.S. EPA', 2023, 'energia', 'Impressora laser média, modo operação normal', true)
ON CONFLICT (factor_code) DO NOTHING;

-- 5. Enrich existing factors with notes
UPDATE public.carbon_emission_factors SET notes = 'Inclui ciclo de vida: celulose, fabricação, transporte e decomposição' WHERE factor_code = 'PAPEL_A4' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'Ônibus médio 40 lugares, diesel B12, condição mista urbano/rural' WHERE factor_code = 'DIESEL_KM' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'Veículo leve médio, gasolina E27' WHERE factor_code = 'GASOLINA_KM' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'Fator médio anual do Sistema Interligado Nacional. Atualizado mensalmente pelo MCTI.' WHERE factor_code = 'ENERGIA_KWH' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'Inclui captação, tratamento, distribuição e tratamento de esgoto' WHERE factor_code = 'AGUA_M3' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'Média global: inclui produção, transporte, refrigeração e decomposição em aterro' WHERE factor_code = 'ALIMENTO_KG' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'Metano gerado pela decomposição anaeróbia em aterro' WHERE factor_code = 'RESIDUO_KG' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'Média de árvores tropicais adultas no bioma Caatinga/Nordeste' WHERE factor_code = 'ARVORE_ANO' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'Média ponderada zona rural (25km) e urbana (5km) do município' WHERE factor_code = 'DESLOC_MEDIO' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'Considera turma média de 25 alunos × 0.6km por aluno por hora' WHERE factor_code = 'AULA_REMOTA' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = '1 árvore de eucalipto produz ~20kg de celulose ≈ 8.333 folhas A4' WHERE factor_code = 'PAPEL_ARVORE' AND notes IS NULL;

-- 6. RLS policy for emission factors (read-only for all)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'carbon_emission_factors' AND policyname = 'Anyone can read emission factors') THEN
    CREATE POLICY "Anyone can read emission factors" ON public.carbon_emission_factors FOR SELECT USING (true);
  END IF;
END $$;