-- ============================================================================
-- SCRIPT SQL: CATÁLOGO DE PROJETOS SUSTENTÁVEIS (MARKETPLACE)
-- ============================================================================

CREATE TABLE IF NOT EXISTS sustainability_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(20) NOT NULL CHECK (type IN ('ods', 'carbon')),
    category VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    target_program VARCHAR(255),
    estimated_value NUMERIC(15, 2),
    ods JSONB DEFAULT '[]',
    esg_label VARCHAR(100),
    viability INTEGER CHECK (viability BETWEEN 0 AND 100),
    editable_by VARCHAR(20) CHECK (editable_by IN ('master', 'consultant', 'both')),
    
    -- Campos específicos para Carbono
    carbon_potential NUMERIC(15, 2), -- tCO2e/ano
    verification_standard VARCHAR(100), -- VCS, Gold Standard, SBCE
    price_per_tonne NUMERIC(15, 2), -- R$
    
    -- Visual
    icon_name VARCHAR(50), -- Lucide icon name
    color_theme VARCHAR(20), -- sky, amber, emerald, etc
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed data (ODS)
INSERT INTO sustainability_projects (type, category, title, description, target_program, estimated_value, ods, esg_label, viability, editable_by, icon_name, color_theme) VALUES
('ods', 'Infraestrutura Hídrica', 'PDDE Água — Cisternas Escolares', 'Instalação de cisternas de 32.000 litros para armazenamento e tratamento de água potável em escolas rurais.', 'PDDE Água / FNDE', 85000, '["ODS 6: Água Potável", "ODS 3: Saúde"]', 'E — Governança Ambiental', 97, 'both', 'Droplets', 'sky'),
('ods', 'Energia Limpa', 'Painel Solar Escolar — Green Bond', 'Implantação de sistemas fotovoltaicos de 20kWp em escolas com consumo acima de 500 kWh/mês.', 'Salário-Educação / BNDES', 140000, '["ODS 7: Energia Limpa", "ODS 13: Ação Climática"]', 'E+G — Green Bond Tier 1', 91, 'both', 'Zap', 'amber'),
('ods', 'Inovação Pedagógica', 'Modelo Híbrido Finlandês — Rural', 'Adaptação do modelo escolar finlandês com ensino presencial 3 dias/semana.', 'PDDE Campo / Mais Educação', 48000, '["ODS 4: Educação de Qualidade", "ODS 10: Desigualdades"]', 'E+S — Modelo Socioambiental', 92, 'both', 'BookOpen', 'emerald'),
('ods', 'Alimentação Sustentável', 'Horta Escolar & AF para PNAE', 'Implantação de hortas hidropônicas e composteiras nas escolas.', 'PNAE / CAF-MDA / PRONAF', 35000, '["ODS 2: Fome Zero", "ODS 12: Consumo"]', 'S+E — Cadeia Curta', 95, 'both', 'Leaf', 'green')
ON CONFLICT DO NOTHING;

-- Seed data (Carbon)
INSERT INTO sustainability_projects (type, category, title, description, target_program, estimated_value, ods, esg_label, viability, editable_by, carbon_potential, verification_standard, price_per_tonne, icon_name, color_theme) VALUES
('carbon', 'NBS - Nature Based Solutions', 'Reflorestamento de Mata Ciliar', 'Projeto de restauração ecológica em áreas de preservação permanente (APP) do município.', 'Crédito de Carbono - Mercado Voluntário', 250000, '["ODS 13: Ação Climática", "ODS 15: Vida Terrestre"]', 'E+S — Sequestro Ativo de Carbono', 88, 'master', 1200, 'VCS - Verra / SBCE', 85.50, 'Trees', 'teal'),
('carbon', 'Blue Carbon', 'Preservação de Ecossistemas de Mangue', 'Conservação e manejo sustentável de manguezais costeiros.', 'Fundo Clima / Crédito Azul', 180000, '["ODS 14: Vida na Água", "ODS 13: Ação Climática"]', 'E+G — Capital Natural Estratégico', 82, 'master', 3500, 'Gold Standard', 120.00, 'CloudRain', 'sky'),
('carbon', 'Waste Management', 'Biodigestores de Resíduos Orgânicos', 'Instalação de biodigestores para processar restos de merenda.', 'Programa Metano Zero / MMA', 120000, '["ODS 12: Consumo", "ODS 7: Energia Limpa"]', 'E+G — Economia Circular Integrada', 94, 'both', 450, 'CDM', 65.00, 'Recycle', 'amber')
ON CONFLICT DO NOTHING;

-- RLS
ALTER TABLE sustainability_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read for sustainability_projects" ON sustainability_projects FOR SELECT USING (true);
