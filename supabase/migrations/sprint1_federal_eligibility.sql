-- ============================================================================
-- SPRINT 1: MIGRATION — TABELAS DE APTIDÃO FEDERAL
-- ============================================================================
-- Cria tabelas para monitoramento de elegibilidade a programas federais
-- Conformidade: Lei IV (índices), Lei V (data_residency_map), Lei III (DOWN)
-- ============================================================================

-- 1. TABELA DE CHECAGENS DE ELEGIBILIDADE
-- Registra o resultado de cada verificação federal por município
CREATE TABLE IF NOT EXISTS federal_eligibility_checks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    municipio_id UUID NOT NULL REFERENCES schools(id), -- referencia escola representativa do município
    programa VARCHAR(50) NOT NULL, -- PNATE, PNAE, PDDE, FUNDEB, PAR, EJA
    check_code VARCHAR(50) NOT NULL, -- CENSO, SIOPE, AF30, CAC, UEX, SIGPC, PAR, LGPD
    check_description TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDENTE' CHECK (status IN ('ELEGIVEL', 'PARCIAL', 'BLOQUEADO', 'PENDENTE')),
    detalhe TEXT, -- Detalhes do que falta ou foi cumprido
    valor_elegivel_reais NUMERIC(15, 2) DEFAULT 0,
    valor_bloqueado_reais NUMERIC(15, 2) DEFAULT 0,
    data_ultima_verificacao TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (municipio_id, programa, check_code)
);

-- Índices (Lei IV)
CREATE INDEX idx_fed_elig_municipio ON federal_eligibility_checks(municipio_id);
CREATE INDEX idx_fed_elig_programa ON federal_eligibility_checks(programa);
CREATE INDEX idx_fed_elig_status ON federal_eligibility_checks(status);
CREATE INDEX idx_fed_elig_data ON federal_eligibility_checks(data_ultima_verificacao);

COMMENT ON TABLE federal_eligibility_checks IS 'Resultados de checagem de elegibilidade federal por município';

-- 2. TABELA DE HISTÓRICO DE APTIDÃO (12 meses)
-- Permite visualizar evolução da maturidade federal ao longo do tempo
CREATE TABLE IF NOT EXISTS federal_eligibility_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    municipio_id UUID NOT NULL REFERENCES schools(id),
    snapshot_date DATE NOT NULL,
    score_maturidade INTEGER NOT NULL CHECK (score_maturidade BETWEEN 0 AND 100),
    total_elegivel_reais NUMERIC(15, 2) DEFAULT 0,
    total_bloqueado_reais NUMERIC(15, 2) DEFAULT 0,
    checks_elegiveis INTEGER DEFAULT 0,
    checks_parciais INTEGER DEFAULT 0,
    checks_bloqueados INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices (Lei IV)
CREATE INDEX idx_fed_hist_municipio ON federal_eligibility_history(municipio_id);
CREATE INDEX idx_fed_hist_data ON federal_eligibility_history(snapshot_date DESC);

COMMENT ON TABLE federal_eligibility_history IS 'Histórico mensal de aptidão federal para análise de evolução';

-- 3. TABELA DE OBRIGAÇÕES / TIMELINE
-- Próximas obrigações federais com prazos
CREATE TABLE IF NOT EXISTS federal_obrigacoes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    municipio_id UUID NOT NULL REFERENCES schools(id),
    programa VARCHAR(50) NOT NULL,
    titulo VARCHAR(255) NOT NULL,
    descricao TEXT,
    tipo VARCHAR(20) CHECK (tipo IN ('SIOPE', 'PNAE', 'CENSO', 'SIGPC', 'PAR', 'CAC', 'UEx', 'PDDE')),
    data_limite DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDENTE' CHECK (status IN ('PENDENTE', 'CUMPRIDA', 'ATRASADA', 'CANCELADA')),
    recurso_vinculado NUMERIC(15, 2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices (Lei IV)
CREATE INDEX idx_fed_obrig_municipio ON federal_obrigacoes(municipio_id);
CREATE INDEX idx_fed_obrig_data ON federal_obrigacoes(data_limite);
CREATE INDEX idx_fed_obrig_status ON federal_obrigacoes(status);
CREATE INDEX idx_fed_obrig_programa ON federal_obrigacoes(programa);

COMMENT ON TABLE federal_obrigacoes IS 'Timeline de obrigações federais com prazos e recursos vinculados';

-- 4. DATA RESIDENCY MAP (Lei V)
-- Registra que tabelas federais contêm dados de municípios
INSERT INTO data_residency_map (table_name, data_type, residency_requirement, created_at) VALUES
('federal_eligibility_checks', 'municipal_administrative', 'BR', NOW()),
('federal_eligibility_history', 'municipal_administrative', 'BR', NOW()),
('federal_obrigacoes', 'municipal_administrative', 'BR', NOW())
ON CONFLICT (table_name) DO NOTHING;

-- 5. TRIGGERS
CREATE TRIGGER update_fed_eligibility_checks_updated_at BEFORE UPDATE ON federal_eligibility_checks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_fed_obrigacoes_updated_at BEFORE UPDATE ON federal_obrigacoes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 6. SEED: Obrigacões padrão para próximos 60 dias
INSERT INTO federal_obrigacoes (municipio_id, programa, titulo, tipo, data_limite, recurso_vinculado)
SELECT 
    id,
    'PNATE',
    'Manutenção do CAC ativo e reunião realizada',
    'CAC',
    CURRENT_DATE + INTERVAL '30 days',
    0
FROM schools WHERE is_active = true
ON CONFLICT DO NOTHING;

INSERT INTO federal_obrigacoes (municipio_id, programa, titulo, tipo, data_limite, recurso_vinculado)
SELECT 
    id,
    'SIOPE',
    'Prestação de Contas SIOPE Anual',
    'SIOPE',
    (DATE_TRUNC('year', CURRENT_DATE) + INTERVAL '4 months' - INTERVAL '1 day')::DATE,
    0
FROM schools WHERE is_active = true
ON CONFLICT DO NOTHING;

-- ============================================================================
-- DOWN MIGRATION (Lei III)
-- ============================================================================

-- DROP TRIGGER update_fed_obrigacoes_updated_at ON federal_obrigacoes;
-- DROP TRIGGER update_fed_eligibility_checks_updated_at ON federal_eligibility_checks;
-- DELETE FROM data_residency_map WHERE table_name IN ('federal_eligibility_checks', 'federal_eligibility_history', 'federal_obrigacoes');
-- DROP TABLE IF EXISTS federal_obrigacoes;
-- DROP TABLE IF EXISTS federal_eligibility_history;
-- DROP TABLE IF EXISTS federal_eligibility_checks;

-- ============================================================================
-- FIM DA MIGRATION
-- ============================================================================
