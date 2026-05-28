-- ============================================================================
-- SPRINT 3: MIGRATION — SETE + TRANSPORTE INTELIGENTE
-- ============================================================================
-- Cria tabelas para sincronização com API SETE e atualização de rotas
-- Conformidade: Lei IV (índices), Lei III (DOWN)
-- ============================================================================

-- 1. TABELA DE LOG DE SINCRONIZAÇÃO SETE
-- Registra cada sincronização entre SIG e SETE
CREATE TABLE IF NOT EXISTS sete_sync_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES students(id),
    sete_id VARCHAR(50), -- ID retornado pela API SETE
    direction VARCHAR(20) CHECK (direction IN ('sig_to_sete', 'sete_to_sig')),
    status VARCHAR(20) DEFAULT 'SUCESSO' CHECK (status IN ('SUCESSO', 'ERRO', 'PARCIAL')),
    error_message TEXT,
    synced_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices (Lei IV)
CREATE INDEX idx_sete_sync_student ON sete_sync_log(student_id);
CREATE INDEX idx_sete_sync_direction ON sete_sync_log(direction);
CREATE INDEX idx_sete_sync_data ON sete_sync_log(synced_at DESC);

COMMENT ON TABLE sete_sync_log IS 'Log de sincronização de alunos e rotas com a API SETE';

-- 2. ATUALIZAÇÃO DE TABELA DE ROTAS (transport_routes)
-- Adiciona colunas para geometria real e métricas
ALTER TABLE transport_routes 
ADD COLUMN IF NOT EXISTS polyline_geojson JSONB,
ADD COLUMN IF NOT EXISTS km_total NUMERIC(10, 2),
ADD COLUMN IF NOT EXISTS tempo_estimado INTEGER, -- em minutos
ADD COLUMN IF NOT EXISTS economia_km NUMERIC(10, 2);

COMMENT ON COLUMN transport_routes.polyline_geojson IS 'Polilinha real da rota via OSRM (GeoJSON)';
COMMENT ON COLUMN transport_routes.km_total IS 'Distância total calculada pela rota real';

-- 3. DATA RESIDENCY MAP (Lei V)
INSERT INTO data_residency_map (table_name, data_type, residency_requirement, created_at) VALUES
('sete_sync_log', 'student_transport_sync', 'BR', NOW())
ON CONFLICT (table_name) DO NOTHING;

-- ============================================================================
-- DOWN MIGRATION (Lei III)
-- ============================================================================

-- ALTER TABLE transport_routes DROP COLUMN IF EXISTS polyline_geojson;
-- ALTER TABLE transport_routes DROP COLUMN IF EXISTS km_total;
-- ALTER TABLE transport_routes DROP COLUMN IF EXISTS tempo_estimado;
-- ALTER TABLE transport_routes DROP COLUMN IF EXISTS economia_km;
-- DROP TABLE IF EXISTS sete_sync_log;
-- DELETE FROM data_residency_map WHERE table_name = 'sete_sync_log';

-- ============================================================================
-- FIM DA MIGRATION
-- ============================================================================
