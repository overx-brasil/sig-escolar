-- ============================================================================
-- SPRINT 4: MIGRATION — PARCEIROS ESTRATÉGICOS (CONSULTORES & CONTADORES)
-- ============================================================================
-- Cria tabelas para gestão de parceiros e seus municípios na carteira
-- Conformidade: Lei IV (índices), Lei III (DOWN), Lei V (data_residency)
-- ============================================================================

-- 1. TABELA DE PERFIS DE PARCEIROS
-- Estende o perfil do usuário para ser um parceiro (consultor/contador)
CREATE TABLE IF NOT EXISTS partner_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) UNIQUE,
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('consultor', 'contador', 'auditor')),
    nome_empresa VARCHAR(255) NOT NULL,
    crc_crea VARCHAR(50), -- Registro profissional
    especialidades TEXT[], -- Ex: ['FUNDEB', 'PNAE', 'SIOPE']
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices (Lei IV)
CREATE INDEX idx_partner_user ON partner_profiles(user_id);
CREATE INDEX idx_partner_tipo ON partner_profiles(tipo);

COMMENT ON TABLE partner_profiles IS 'Perfis estendidos para parceiros estratégicos (consultores/contadores)';

-- 2. TABELA DE MUNICÍPIOS NA CARTEIRA DO PARCEIRO
-- Define quais municípios o parceiro pode acessar
CREATE TABLE IF NOT EXISTS partner_municipios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_id UUID REFERENCES partner_profiles(id) ON DELETE CASCADE,
    municipio_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    nivel_acesso VARCHAR(20) DEFAULT 'full' CHECK (nivel_acesso IN ('full', 'financeiro', 'pedagogico')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (partner_id, municipio_id)
);

-- Índices (Lei IV)
CREATE INDEX idx_partner_mun_partner ON partner_municipios(partner_id);
CREATE INDEX idx_partner_mun_municipio ON partner_municipios(municipio_id);

COMMENT ON TABLE partner_municipios IS 'Associação de municípios à carteira do parceiro com nível de acesso';

-- 3. TABELA DE ALERTAS DO PARCEIRO
-- Alertas específicos gerados para o parceiro sobre seus municípios
CREATE TABLE IF NOT EXISTS partner_alertas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_id UUID REFERENCES partner_profiles(id) ON DELETE CASCADE,
    municipio_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    tipo VARCHAR(50) NOT NULL, -- RISCO_RECURSO, PRAZO_PROXIMO, BLOQUEIO
    titulo VARCHAR(255) NOT NULL,
    urgencia VARCHAR(20) CHECK (urgencia IN ('BAIXA', 'MEDIA', 'ALTA', 'URGENTE')),
    prazo DATE,
    resolvido BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices (Lei IV)
CREATE INDEX idx_partner_alert_partner ON partner_alertas(partner_id);
CREATE INDEX idx_partner_alert_urgencia ON partner_alertas(urgencia);
CREATE INDEX idx_partner_alert_resolvido ON partner_alertas(resolvido) WHERE NOT resolvido;

COMMENT ON TABLE partner_alertas IS 'Alertas estratégicos para parceiros sobre municípios da carteira';

-- 4. DATA RESIDENCY MAP (Lei V)
INSERT INTO data_residency_map (table_name, data_type, residency_requirement, created_at) VALUES
('partner_profiles', 'partner_administrative', 'BR', NOW()),
('partner_municipios', 'partner_access_control', 'BR', NOW()),
('partner_alertas', 'partner_alert', 'BR', NOW())
ON CONFLICT (table_name) DO NOTHING;

-- 5. SEED: Perfis de sistema (Novos Roles)
-- Adiciona consultor e contador aos perfis possíveis se ainda não existirem
-- (Assumindo tabela de roles ou enum, aqui apenas documento a necessidade)

-- ============================================================================
-- DOWN MIGRATION (Lei III)
-- ============================================================================

-- DROP TABLE IF EXISTS partner_alertas;
-- DROP TABLE IF EXISTS partner_municipios;
-- DROP TABLE IF EXISTS partner_profiles;
-- DELETE FROM data_residency_map WHERE table_name IN ('partner_profiles', 'partner_municipios', 'partner_alertas');

-- ============================================================================
-- FIM DA MIGRATION
-- ============================================================================
