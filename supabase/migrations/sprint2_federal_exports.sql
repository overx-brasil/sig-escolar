-- ============================================================================
-- SPRINT 2: MIGRATION — TABELAS DE EXPORTAÇÕES FEDERAIS
-- ============================================================================
-- Cria tabelas para log de exportações federais e prazos de entrega
-- Conformidade: Lei IV (índices), Lei III (DOWN)
-- ============================================================================

-- 1. TABELA DE LOG DE EXPORTAÇÕES
-- Registra cada arquivo gerado para fins de auditoria e recuperação
CREATE TABLE IF NOT EXISTS federal_export_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    municipio_id UUID NOT NULL REFERENCES schools(id),
    sistema VARCHAR(50) NOT NULL, -- SIOPE, SIGPNAE, CENSO, SETE_PNATE, AUDITORIA
    tipo_exportacao VARCHAR(50) NOT NULL, -- XLSX, XML, TXT, PDF
    periodo_referencia VARCHAR(20), -- Ex: '2024', '2024-Q1'
    status VARCHAR(20) DEFAULT 'GERADO' CHECK (status IN ('GERADO', 'BAIXADO', 'ENVIADO')),
    file_url TEXT, -- URL do arquivo gerado (opcional, pode ser download direto)
    gerado_por UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices (Lei IV)
CREATE INDEX idx_fed_export_municipio ON federal_export_logs(municipio_id);
CREATE INDEX idx_fed_export_sistema ON federal_export_logs(sistema);
CREATE INDEX idx_fed_export_data ON federal_export_logs(created_at DESC);

COMMENT ON TABLE federal_export_logs IS 'Log de auditoria de exportações federais geradas';

-- 2. TABELA DE PRAZOS DE EXPORTAÇÃO
-- Próximos prazos críticos para cada sistema
CREATE TABLE IF NOT EXISTS federal_export_deadlines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sistema VARCHAR(50) NOT NULL,
    ano_referencia INTEGER NOT NULL,
    data_limite DATE NOT NULL,
    descricao VARCHAR(255) NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDENTE' CHECK (status IN ('PENDENTE', 'CUMPRIDO', 'ATRASADO')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (sistema, ano_referencia, data_limite)
);

-- Índices (Lei IV)
CREATE INDEX idx_fed_deadline_sistema ON federal_export_deadlines(sistema);
CREATE INDEX idx_fed_deadline_data ON federal_export_deadlines(data_limite);

COMMENT ON TABLE federal_export_deadlines IS 'Calendário de prazos obrigatórios para envio de dados federais';

-- 3. SEED: Prazos padrão 2024/2025
INSERT INTO federal_export_deadlines (sistema, ano_referencia, data_limite, descricao, status) VALUES
('CENSO', 2024, '2024-05-31', 'Envio do Censo Escolar 2024', 'CUMPRIDO'),
('SIOPE', 2024, '2025-04-30', 'Prestação de Contas SIOPE 2024', 'PENDENTE'),
('SIGPNAE', 2024, '2025-03-31', 'SIGPNAE Ano-base 2024', 'PENDENTE'),
('PAR', 2025, '2025-10-30', 'Atualização Diagnóstico PAR', 'PENDENTE')
ON CONFLICT DO NOTHING;

-- 4. DATA RESIDENCY MAP (Lei V)
INSERT INTO data_residency_map (table_name, data_type, residency_requirement, created_at) VALUES
('federal_export_logs', 'administrative_log', 'BR', NOW()),
('federal_export_deadlines', 'administrative_deadline', 'BR', NOW())
ON CONFLICT (table_name) DO NOTHING;

-- ============================================================================
-- DOWN MIGRATION (Lei III)
-- ============================================================================

-- DROP TABLE IF EXISTS federal_export_deadlines;
-- DROP TABLE IF EXISTS federal_export_logs;
-- DELETE FROM data_residency_map WHERE table_name IN ('federal_export_logs', 'federal_export_deadlines');

-- ============================================================================
-- FIM DA MIGRATION
-- ============================================================================
