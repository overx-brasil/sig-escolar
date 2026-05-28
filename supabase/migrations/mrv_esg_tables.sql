-- ============================================================================
-- SCRIPT SQL: CRIAÇÃO DE TABELAS PARA PROTOCOLO MRV (ESG)
-- ============================================================================
-- Conforme EAP SIGEscolar - Seção 3.2 e Figura 2
-- Baseado em: ISO 14064-1 · SBCE (Lei 15.042/2024) · GHG Protocol
-- 
-- Fluxo: Fontes de Dados → Protocolo MRV → Motor GHG → Produtos Finais
-- ============================================================================

-- 1. TABELA DE REGISTROS MRV (Dados de Emissão)
-- Armazena cada entrada de dado coletada, com rastreabilidade completa
CREATE TABLE IF NOT EXISTS mrv_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID REFERENCES schools(id),
    academic_year INTEGER NOT NULL,
    emission_factor_id INTEGER NOT NULL CHECK (emission_factor_id BETWEEN 1 AND 12),
    scope INTEGER NOT NULL CHECK (scope IN (1, 2, 3)),
    
    -- Dados de Entrada
    input_value NUMERIC(15, 4) NOT NULL,
    input_unit VARCHAR(50) NOT NULL,
    co2e_kg NUMERIC(15, 4) GENERATED ALWAYS AS (input_value * 1.0) STORED, -- Placeholder para cálculo real
    
    -- Protocolo MRV - Coleta
    data_source_document VARCHAR(255), -- Ex: "Conta de luz MAR/2026"
    collected_by UUID REFERENCES auth.users(id),
    collected_at TIMESTAMPTZ DEFAULT NOW(),
    collection_method VARCHAR(100),
    
    -- Protocolo MRV - Validação Cruzada
    validated_by UUID REFERENCES auth.users(id),
    validated_at TIMESTAMPTZ,
    validation_method VARCHAR(100),
    external_source_ref VARCHAR(100), -- Ex: "ANEEL", "ANP", "IBGE"
    cross_validation_status VARCHAR(50) DEFAULT 'COLETADO',
    cross_validation_notes TEXT,
    
    -- Trilha de Auditoria
    data_hash VARCHAR(64), -- SHA-256
    version INTEGER DEFAULT 1,
    previous_version_id UUID REFERENCES mrv_records(id),
    audit_timestamp TIMESTAMPTZ,
    audited_by UUID REFERENCES auth.users(id),
    
    -- Metadados
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id),
    
    UNIQUE(school_id, academic_year, emission_factor_id)
);

-- Índices para performance
CREATE INDEX idx_mrv_school_year ON mrv_records(school_id, academic_year);
CREATE INDEX idx_mrv_scope ON mrv_records(scope);
CREATE INDEX idx_mrv_status ON mrv_records(cross_validation_status);
CREATE INDEX idx_mrv_hash ON mrv_records(data_hash);

-- Comentários
COMMENT ON TABLE mrv_records IS 'Registros de dados de emissão GHG conforme protocolo MRV';
COMMENT ON COLUMN mrv_records.emission_factor_id IS 'ID do fator de emissão (1-12) conforme GHG Protocol';
COMMENT ON COLUMN mrv_records.cross_validation_status IS 'Status da validação: COLETADO, VALIDADO, REJEITADO, CORRIGIDO, AUDITADO, PUBLICADO';

-- 2. TABELA DE TRILHA DE AUDITORIA (Audit Trail)
-- Registra cada ação realizada sobre os dados MRV
CREATE TABLE IF NOT EXISTS mrv_audit_trail (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    record_id UUID REFERENCES mrv_records(id),
    action VARCHAR(50) NOT NULL, -- CREATE, UPDATE, VALIDATE, REJECT, CORRECT, AUDIT, PUBLISH
    performed_by UUID REFERENCES auth.users(id),
    performed_at TIMESTAMPTZ DEFAULT NOW(),
    previous_value JSONB,
    new_value JSONB,
    reason TEXT,
    hash VARCHAR(64) NOT NULL -- Hash da ação para integridade
);

CREATE INDEX idx_mrv_audit_record ON mrv_audit_trail(record_id);
CREATE INDEX idx_mrv_audit_action ON mrv_audit_trail(action);

COMMENT ON TABLE mrv_audit_trail IS 'Trilha de auditoria imutável para dados MRV';

-- 3. TABELA DE VALIDAÇÃO CRUZADA (External Validation)
-- Armazena resultados de validação contra fontes externas
CREATE TABLE IF NOT EXISTS mrv_external_validations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    record_id UUID REFERENCES mrv_records(id),
    source_name VARCHAR(100) NOT NULL, -- Ex: "ANEEL", "ANP", "IBGE", "SNIS"
    reference_id VARCHAR(255), -- ID ou referência no sistema externo
    matched BOOLEAN DEFAULT FALSE,
    confidence VARCHAR(20) CHECK (confidence IN ('alta', 'media', 'baixa')),
    validated_at TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT
);

CREATE INDEX idx_mrv_ext_record ON mrv_external_validations(record_id);

COMMENT ON TABLE mrv_external_validations IS 'Resultados de validação cruzada com fontes externas';

-- 4. TABELA DE LAUDOS TÉCNICOS (Technical Reports)
-- Armazena laudos assinados pelo Responsável Técnico (RT)
CREATE TABLE IF NOT EXISTS esg_technical_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID REFERENCES schools(id),
    academic_year INTEGER NOT NULL,
    report_type VARCHAR(50) NOT NULL, -- LAUDO_GHG, INVENTARIO_CARBONO, SELO_ESG, RELATORIO_MRV
    
    -- Conteúdo do Laudo
    title VARCHAR(255) NOT NULL,
    content JSONB, -- Estrutura do laudo (seções)
    summary TEXT,
    
    -- Assinatura RT
    rt_name VARCHAR(255) NOT NULL,
    rt_crea_number VARCHAR(50) NOT NULL,
    rt_crea_state VARCHAR(2) NOT NULL,
    signature_hash VARCHAR(64) NOT NULL,
    signature_timestamp TIMESTAMPTZ DEFAULT NOW(),
    validity_start DATE,
    validity_end DATE,
    
    -- Verificação
    qr_code_data TEXT,
    verification_url VARCHAR(255),
    status VARCHAR(20) DEFAULT 'ATIVA' CHECK (status IN ('ATIVA', 'REVOGADA', 'EXPIRADA')),
    
    -- Metadados
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_esg_report_school ON esg_technical_reports(school_id, academic_year);
CREATE INDEX idx_esg_report_hash ON esg_technical_reports(signature_hash);

COMMENT ON TABLE esg_technical_reports IS 'Laudos técnicos assinados por Responsável Técnico (CREA)';

-- 5. TABELA DE CERTIFICAÇÃO ESG (ESG Certification)
-- Armazena resultados de certificação por escola
CREATE TABLE IF NOT EXISTS esg_certifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID REFERENCES schools(id),
    academic_year INTEGER NOT NULL,
    
    -- Scores
    score_e NUMERIC(5, 2) NOT NULL, -- Ambiental (0-100)
    score_s NUMERIC(5, 2) NOT NULL, -- Social (0-100)
    score_g NUMERIC(5, 2) NOT NULL, -- Governança (0-100)
    total_score NUMERIC(5, 2) GENERATED ALWAYS AS (
        (score_e * 0.40) + (score_s * 0.35) + (score_g * 0.25)
    ) STORED,
    
    -- Nível
    level VARCHAR(20) CHECK (level IN ('BRONZE', 'PRATA', 'OURO', 'DIAMANTE')),
    certified BOOLEAN DEFAULT FALSE,
    
    -- Validade
    certification_date DATE DEFAULT CURRENT_DATE,
    validity_start DATE,
    validity_end DATE,
    
    -- RT
    rt_signature_id UUID REFERENCES esg_technical_reports(id),
    qr_code VARCHAR(255),
    status VARCHAR(20) DEFAULT 'ATIVA' CHECK (status IN ('ATIVA', 'SUSPENSA', 'REVOGADA', 'EXPIRADA')),
    
    -- Metadados
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_esg_cert_school ON esg_certifications(school_id, academic_year);
CREATE INDEX idx_esg_cert_level ON esg_certifications(level);

COMMENT ON TABLE esg_certifications IS 'Certificações ESG por escola com ponderação E40%+S35%+G25%';

-- 6. TABELA DE FATORES DE EMISSÃO (Emission Factors)
-- Tabela de referência para os 12 fatores
CREATE TABLE IF NOT EXISTS emission_factors (
    id INTEGER PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    scope INTEGER NOT NULL CHECK (scope IN (1, 2, 3)),
    unit VARCHAR(50) NOT NULL,
    factor NUMERIC(10, 6) NOT NULL, -- Fator de conversão
    source VARCHAR(255) NOT NULL, -- Ex: "GHG Protocol Brasil", "MCTI"
    tier INTEGER DEFAULT 2,
    gwp_horizon INTEGER DEFAULT 100,
    gwp_source VARCHAR(100) DEFAULT 'IPCC AR6 WG1',
    category VARCHAR(100),
    subcategory VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Inserir os 12 fatores padrão
INSERT INTO emission_factors (id, name, scope, unit, factor, source, category, subcategory) VALUES
(1, 'Diesel ônibus escolares', 1, 'Litros', 2.68, 'GHG Protocol Brasil / MCTI', 'ESCOPO 1', 'Combustão Móvel'),
(2, 'GLP cozinha merenda', 1, 'Kg', 2.98, 'GHG Protocol / MCTIC', 'ESCOPO 1', 'Combustão Estacionária'),
(3, 'Gerador a diesel', 1, 'Litros', 2.68, 'GHG Protocol Brasil', 'ESCOPO 1', 'Combustão Estacionária'),
(4, 'Gases refrigerantes (HFC)', 1, 'Kg', 1430.0, 'IPCC AR6 Tabela 7.SM.7', 'ESCOPO 1', 'Gases Fluorados'),
(5, 'Energia elétrica (rede)', 2, 'kWh', 0.0857, 'MCTIC — Fator Médio SIN', 'ESCOPO 2', 'Rede Elétrica'),
(6, 'Deslocamento alunos', 3, 'Passag.km', 0.089, 'GHG Protocol Escopo 3', 'ESCOPO 3', 'Transporte Usuários'),
(7, 'Produção alimentos merenda', 3, 'Kg', 2.5, 'IPCC AR6 / FAO', 'ESCOPO 3', 'Bens e Serviços'),
(8, 'Consumo de papel', 3, 'Resmas', 3.2, 'GHG Protocol Escopo 3', 'ESCOPO 3', 'Bens e Serviços'),
(9, 'Água tratada', 3, 'm³', 0.344, 'SNIS / MCTI', 'ESCOPO 3', 'Bens e Serviços'),
(10, 'Resíduos sólidos', 3, 'Kg', 0.5, 'IPCC 2006 / GHG Protocol', 'ESCOPO 3', 'Resíduos'),
(11, 'Viagens funcionários', 3, 'Km', 0.171, 'GHG Protocol Escopo 3', 'ESCOPO 3', 'Deslocamento'),
(12, 'Materiais construção', 3, 'Kg', 0.91, 'IPCC AR6 / ICE Database', 'ESCOPO 3', 'Bens de Capital')
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    factor = EXCLUDED.factor,
    updated_at = NOW();

COMMENT ON TABLE emission_factors IS 'Tabela de referência dos 12 fatores de emissão GHG educacionais';

-- ============================================================================
-- POLICY RLS (Row Level Security)
-- ============================================================================

-- Habilitar RLS nas novas tabelas
ALTER TABLE mrv_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE mrv_audit_trail ENABLE ROW LEVEL SECURITY;
ALTER TABLE mrv_external_validations ENABLE ROW LEVEL SECURITY;
ALTER TABLE esg_technical_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE esg_certifications ENABLE ROW LEVEL SECURITY;

-- Políticas de acesso (Exemplo simplificado - adaptar conforme regras existentes)
-- Secretaria e Diretor veem tudo da sua escola/rede
CREATE POLICY "Usuarios veem registros da sua escola" ON mrv_records
    FOR ALL USING (auth.uid() IN (SELECT id FROM profiles WHERE school_id = mrv_records.school_id));

CREATE POLICY "Usuarios veem laudos da sua escola" ON esg_technical_reports
    FOR SELECT USING (auth.uid() IN (SELECT id FROM profiles WHERE school_id = esg_technical_reports.school_id));

-- ============================================================================
-- TRIGGERS (Atualização automática)
-- ============================================================================

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_mrv_records_updated_at BEFORE UPDATE ON mrv_records
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_emission_factors_updated_at BEFORE UPDATE ON emission_factors
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- FIM DO SCRIPT
-- ============================================================================
