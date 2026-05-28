-- Carbon emission factors with scientific sources
CREATE TABLE IF NOT EXISTS public.carbon_emission_factors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  factor_code TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  value DECIMAL NOT NULL,
  unit TEXT NOT NULL,
  source TEXT NOT NULL,
  source_year INTEGER,
  category TEXT,
  is_active BOOLEAN DEFAULT true
);

ALTER TABLE public.carbon_emission_factors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view emission factors" ON public.carbon_emission_factors FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage emission factors" ON public.carbon_emission_factors FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

INSERT INTO public.carbon_emission_factors (factor_code, description, value, unit, source, source_year, category) VALUES
('PAPEL_A4', 'CO₂ por folha A4', 0.005, 'kgCO2e/folha', 'GHG Protocol Brasil', 2023, 'papel'),
('DIESEL_KM', 'CO₂ por km ônibus diesel', 0.120, 'kgCO2e/km', 'PBGHGP/MMA', 2023, 'transporte'),
('ENERGIA_KWH', 'Fator emissão SIN', 0.0293, 'kgCO2e/kWh', 'MCTI/SIN', 2024, 'energia'),
('AGUA_M3', 'CO₂ por m³ água', 0.344, 'kgCO2e/m³', 'SNIS/GHG Protocol', 2023, 'agua'),
('ALIMENTO_KG', 'CO₂ por kg alimento desperdiçado', 2.500, 'kgCO2e/kg', 'FAO/WRI', 2023, 'alimentacao'),
('ARVORE_ANO', 'CO₂ absorvido por árvore/ano', 22, 'kgCO2e/ano', 'IPCC/SFB', 2023, 'residuos'),
('GASOLINA_KM', 'CO₂ por km veículo leve', 0.082, 'kgCO2e/km', 'PBGHGP/MMA', 2023, 'transporte'),
('RESIDUO_KG', 'CO₂ por kg resíduo orgânico', 0.580, 'kgCO2e/kg', 'IPCC AR6', 2023, 'residuos'),
('DESLOC_MEDIO', 'Distância média aluno/dia CE', 15, 'km/dia', 'Estimativa regional CE', 2024, 'transporte'),
('AULA_REMOTA', 'Km evitados por hora remota', 15, 'km/hora', 'Estimativa', 2024, 'transporte'),
('PAPEL_ARVORE', 'Folhas A4 por árvore', 8333, 'folhas/árvore', 'BRACELPA', 2022, 'papel')
ON CONFLICT (factor_code) DO NOTHING;

-- Carbon inventory (monthly calculated)
CREATE TABLE IF NOT EXISTS public.carbon_inventory (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  month INTEGER NOT NULL,
  year INTEGER NOT NULL DEFAULT 2026,
  digital_documents_count INTEGER DEFAULT 0,
  paper_pages_saved INTEGER DEFAULT 0,
  paper_co2_saved DECIMAL DEFAULT 0,
  transport_km_optimized DECIMAL DEFAULT 0,
  transport_co2_saved DECIMAL DEFAULT 0,
  remote_lessons_hours DECIMAL DEFAULT 0,
  remote_co2_saved DECIMAL DEFAULT 0,
  food_waste_avoided_kg DECIMAL DEFAULT 0,
  food_waste_co2_saved DECIMAL DEFAULT 0,
  total_co2_saved DECIMAL DEFAULT 0,
  trees_equivalent DECIMAL DEFAULT 0,
  methodology TEXT DEFAULT 'SIGEscolar ESG v1.0 — GHG Protocol Brasil + IPCC AR6',
  calculated_at TIMESTAMPTZ DEFAULT now(),
  verified BOOLEAN DEFAULT false,
  CONSTRAINT uq_carbon_inv UNIQUE(school_id, month, year)
);

ALTER TABLE public.carbon_inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view carbon_inventory" ON public.carbon_inventory FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage carbon_inventory" ON public.carbon_inventory FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "Diretor can manage own carbon_inventory" ON public.carbon_inventory FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid())) WITH CHECK (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()));

-- ESG scores (tri-dimensional)
CREATE TABLE IF NOT EXISTS public.esg_scores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  month INTEGER,
  year INTEGER DEFAULT 2026,
  e_score DECIMAL DEFAULT 0,
  s_score DECIMAL DEFAULT 0,
  g_score DECIMAL DEFAULT 0,
  esg_total DECIMAL DEFAULT 0,
  esg_level TEXT,
  calculated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_esg_score UNIQUE(school_id, month, year)
);

ALTER TABLE public.esg_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view esg_scores" ON public.esg_scores FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage esg_scores" ON public.esg_scores FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- ESG certifications (seal)
CREATE TABLE IF NOT EXISTS public.esg_certifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  certification_year INTEGER,
  level TEXT,
  esg_score_avg DECIMAL,
  co2_total_saved DECIMAL,
  trees_equivalent DECIMAL,
  certificate_number TEXT UNIQUE,
  qr_code_hash TEXT,
  issued_at TIMESTAMPTZ DEFAULT now(),
  valid_until DATE,
  CONSTRAINT uq_cert UNIQUE(school_id, certification_year)
);

ALTER TABLE public.esg_certifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view certifications" ON public.esg_certifications FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Secretaria can manage certifications" ON public.esg_certifications FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- ESG AI actions
CREATE TABLE IF NOT EXISTS public.esg_ai_actions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  action_type TEXT,
  priority TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  estimated_co2_impact DECIMAL,
  estimated_cost_savings DECIMAL,
  status TEXT DEFAULT 'sugerida',
  ai_reasoning TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.esg_ai_actions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view esg_ai_actions" ON public.esg_ai_actions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage esg_ai_actions" ON public.esg_ai_actions FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "Diretor can update own esg_ai_actions" ON public.esg_ai_actions FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()));

-- ODS targets
CREATE TABLE IF NOT EXISTS public.ods_targets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ods_number INTEGER,
  ods_name TEXT NOT NULL,
  target_description TEXT NOT NULL,
  indicator TEXT NOT NULL,
  current_value DECIMAL DEFAULT 0,
  target_value DECIMAL NOT NULL,
  unit TEXT,
  academic_year INTEGER DEFAULT 2026,
  status TEXT DEFAULT 'em_andamento'
);

ALTER TABLE public.ods_targets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view ods_targets" ON public.ods_targets FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage ods_targets" ON public.ods_targets FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

INSERT INTO public.ods_targets (ods_number, ods_name, target_description, indicator, target_value, unit) VALUES
(4, 'Educação de Qualidade', 'Taxa de aprovação acima de 90%', 'Taxa de aprovação', 90, '%'),
(4, 'Educação de Qualidade', 'Frequência média acima de 90%', 'Frequência média', 90, '%'),
(4, 'Educação de Qualidade', 'Evasão abaixo de 3%', 'Taxa de evasão', 3, '%'),
(5, 'Igualdade de Gênero', 'Paridade de matrículas por gênero', 'Índice paridade', 1.0, 'índice'),
(10, 'Redução das Desigualdades', '100%% PcD com AEE', 'Cobertura AEE', 100, '%%'),
(12, 'Consumo Responsável', 'Eliminar 90%% do papel impresso', 'Documentos digitais', 90, '%%'),
(13, 'Ação Climática', 'Reduzir pegada de carbono em 30%%', 'Redução CO₂', 30, '%%'),
(16, 'Instituições Eficazes', '100%% conformidade LGPD', 'LGPD compliance', 100, '%%')
ON CONFLICT DO NOTHING;