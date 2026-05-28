-- ============================================================================
-- SCRIPT SQL: TABELAS PARA ASSINATURA ELETRÔNICA GOV.BR (ITI)
-- ============================================================================
-- Conforme: Manual de Integração Assinatura Eletrônica Gov.br
-- Baseado em: RFC 6749 (OAuth 2.0) · ITI · PKCS#7
-- 
-- Fluxo: Autorização OAuth → Token → Certificado → Hash → PKCS#7 → Documento
-- ============================================================================

-- 1. TABELA DE CONFIGURAÇÃO GOV.BR (Credenciais)
-- Armazena credenciais OAuth 2.0 para integração Gov.br
CREATE TABLE IF NOT EXISTS govbr_assinatura_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    environment VARCHAR(20) NOT NULL CHECK (environment IN ('homologacao', 'producao')),
    client_id VARCHAR(255) NOT NULL,
    client_secret_hash VARCHAR(255) NOT NULL, -- Hash do secret, nunca armazenar plain text
    redirect_uri VARCHAR(255) NOT NULL,
    pgp_key_id VARCHAR(100), -- Para credenciamento
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Inserir configuração de homologação padrão
INSERT INTO govbr_assinatura_config (environment, client_id, client_secret_hash, redirect_uri) VALUES
('homologacao', '', '', 'http://localhost:8080/auth/govbr/callback')
ON CONFLICT DO NOTHING;

COMMENT ON TABLE govbr_assinatura_config IS 'Configurações OAuth 2.0 para Assinatura Gov.br';
COMMENT ON COLUMN govbr_assinatura_config.client_secret_hash IS 'Hash bcrypt do client_secret - nunca armazenar em texto plano';

-- 2. TABELA DE SESSÕES DE ASSINATURA (OAuth Sessions)
-- Rastreia cada sessão de assinatura iniciada
CREATE TABLE IF NOT EXISTS govbr_assinatura_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    state_token VARCHAR(255) NOT NULL UNIQUE, -- CSRF token
    nonce VARCHAR(255) NOT NULL, -- Anti-replay
    scope VARCHAR(50) NOT NULL CHECK (scope IN ('sign', 'signature_session', 'govbr', 'icp_brasil')),
    redirect_uri VARCHAR(255) NOT NULL,
    
    -- Dados do documento
    document_id UUID NOT NULL, -- Referencia tabela específica (laudos, contratos, etc.)
    document_type VARCHAR(50) NOT NULL, -- 'LAUDO_GHG', 'CONTRATO', etc.
    document_hash VARCHAR(64) NOT NULL, -- SHA-256 do documento original
    
    -- Dados da assinatura
    authorization_code VARCHAR(255),
    access_token_hash VARCHAR(255), -- Hash do token para auditoria
    token_expires_at TIMESTAMPTZ,
    
    -- Resultado
    signature_p7s TEXT, -- PKCS#7 em Base64
    signatario_cpf VARCHAR(11),
    signatario_nome VARCHAR(255),
    signatario_nivel VARCHAR(20), -- 'bronze', 'prata', 'ouro'
    certificado_tipo VARCHAR(50), -- 'govbr_avancada', 'icp_brasil_qualificada'
    
    -- Status
    status VARCHAR(50) DEFAULT 'INICIADA' CHECK (status IN (
        'INICIADA',
        'REDIRECIONADO',
        'AUTORIZADO',
        'TOKEN_OBTIDO',
        'CERTIFICADO_OBTIDO',
        'ASSINADO',
        'RECUSADO',
        'EXPIRADO',
        'ERRO'
    )),
    error_message TEXT,
    
    -- Timestamps
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ -- Sessão expira em 10 minutos após token
);

CREATE INDEX idx_govbr_session_state ON govbr_assinatura_sessions(state_token);
CREATE INDEX idx_govbr_session_status ON govbr_assinatura_sessions(status);
CREATE INDEX idx_govbr_session_doc ON govbr_assinatura_sessions(document_type, document_id);

COMMENT ON TABLE govbr_assinatura_sessions IS 'Sessões de assinatura Gov.br com rastreabilidade OAuth 2.0';

-- 3. TABELA DE DOCUMENTOS ASSINADOS (Assinados)
-- Registro consolidado de documentos assinados
CREATE TABLE IF NOT EXISTS govbr_documentos_assinados (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Referência ao documento
    school_id UUID REFERENCES schools(id),
    document_type VARCHAR(50) NOT NULL,
    document_id UUID NOT NULL,
    document_name VARCHAR(255) NOT NULL,
    document_hash_original VARCHAR(64) NOT NULL, -- Hash antes da assinatura
    
    -- Dados da assinatura
    signature_p7s TEXT NOT NULL, -- PKCS#7 em Base64
    signature_format VARCHAR(20) DEFAULT 'PKCS#7',
    signature_modalidade VARCHAR(20) CHECK (signature_modalidade IN ('detached', 'envelopada')),
    
    -- Signatário
    signatario_cpf VARCHAR(11) NOT NULL,
    signatario_nome VARCHAR(255) NOT NULL,
    signatario_email VARCHAR(255),
    signatario_nivel VARCHAR(20) NOT NULL,
    
    -- Certificado utilizado
    certificado_serial VARCHAR(100),
    certificado_emissor VARCHAR(255),
    certificado_validade_inicio DATE,
    certificado_validade_fim DATE,
    
    -- Validação
    validado BOOLEAN DEFAULT FALSE,
    validado_em TIMESTAMPTZ,
    validador_response JSONB, -- Resposta da API de validação ITI
    
    -- Metadados
    signed_at TIMESTAMPTZ DEFAULT NOW(),
    ip_address INET,
    user_agent TEXT,
    created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_govbr_doc_assinado_school ON govbr_documentos_assinados(school_id);
CREATE INDEX idx_govbr_doc_assinado_type ON govbr_documentos_assinados(document_type, document_id);
CREATE INDEX idx_govbr_doc_assinado_cpf ON govbr_documentos_assinados(signatario_cpf);

COMMENT ON TABLE govbr_documentos_assinados IS 'Registro consolidado de documentos assinados digitalmente via Gov.br';

-- 4. TABELA DE AUDITORIA DE ASSINATURAS (Audit Trail)
-- Trilha imutável de ações de assinatura
CREATE TABLE IF NOT EXISTS govbr_assinatura_audit_trail (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES govbr_assinatura_sessions(id),
    document_id UUID REFERENCES govbr_documentos_assinados(id),
    
    action VARCHAR(50) NOT NULL, -- INITIATED, REDIRECTED, AUTHORIZED, SIGNED, VALIDATED, etc.
    performed_by VARCHAR(11), -- CPF do signatário
    performed_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Detalhes
    ip_address INET,
    user_agent TEXT,
    details JSONB,
    hash_anterior VARCHAR(64),
    hash_atual VARCHAR(64)
);

CREATE INDEX idx_govbr_audit_session ON govbr_assinatura_audit_trail(session_id);
CREATE INDEX idx_govbr_audit_document ON govbr_assinatura_audit_trail(document_id);

COMMENT ON TABLE govbr_assinatura_audit_trail IS 'Trilha de auditoria imutável para assinaturas Gov.br';

-- 5. TABELA DE NÍVEIS DE CONFIABILIDADE (User Gov.br Levels)
-- Cache de níveis de conta Gov.br dos usuários
CREATE TABLE IF NOT EXISTS govbr_user_levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) UNIQUE,
    cpf VARCHAR(11) NOT NULL UNIQUE,
    nome VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    nivel VARCHAR(20) NOT NULL CHECK (nivel IN ('bronze', 'prata', 'ouro')),
    foto_base64 TEXT,
    last_checked_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_govbr_user_cpf ON govbr_user_levels(cpf);

COMMENT ON TABLE govbr_user_levels IS 'Cache de níveis de confiabilidade Gov.br dos usuários';

-- ============================================================================
-- TRIGGERS E FUNÇÕES
-- ============================================================================

-- Trigger para atualizar updated_at
CREATE TRIGGER update_govbr_config_updated_at BEFORE UPDATE ON govbr_assinatura_config
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger para expirar sessões antigas (cleanup automático)
CREATE OR REPLACE FUNCTION cleanup_expired_govbr_sessions()
RETURNS void AS $$
BEGIN
    DELETE FROM govbr_assinatura_sessions
    WHERE status = 'INICIADA' AND started_at < NOW() - INTERVAL '30 minutes';
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- POLICY RLS (Row Level Security)
-- ============================================================================

ALTER TABLE govbr_assinatura_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE govbr_assinatura_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE govbr_documentos_assinados ENABLE ROW LEVEL SECURITY;
ALTER TABLE govbr_assinatura_audit_trail ENABLE ROW LEVEL SECURITY;

-- Apenas administradores podem ver configurações
CREATE POLICY "Apenas administradores veem config Gov.br" ON govbr_assinatura_config
    FOR ALL USING (
        auth.uid() IN (
            SELECT id FROM profiles WHERE role IN ('secretaria_educacao', 'desenvolvedor')
        )
    );

-- Usuários veem apenas suas sessões
CREATE POLICY "Usuarios veem suas sessoes Gov.br" ON govbr_assinatura_sessions
    FOR SELECT USING (
        auth.uid() IN (
            SELECT id FROM profiles WHERE cpf = signatario_cpf
        )
    );

-- Escola ve documentos assinados da sua escola
CREATE POLICY "Escolas veem documentos assinados" ON govbr_documentos_assinados
    FOR SELECT USING (
        auth.uid() IN (
            SELECT id FROM profiles WHERE school_id = govbr_documentos_assinados.school_id
        )
    );

-- ============================================================================
-- ÍNDICES DE PERFORMANCE ADICIONAIS
-- ============================================================================

-- Índice para busca por status expirado
CREATE INDEX idx_govbr_session_expires ON govbr_assinatura_sessions(expires_at)
    WHERE status IN ('INICIADA', 'AUTORIZADO');

-- Índice para validação de hash duplicado
CREATE UNIQUE INDEX idx_govbr_doc_hash_unique ON govbr_documentos_assinados(document_hash_original, signatario_cpf)
    WHERE signed_at > NOW() - INTERVAL '24 hours';

-- ============================================================================
-- DADOS INICIAIS (Seed)
-- ============================================================================

-- Inserir níveis de confiabilidade padrão para referência
INSERT INTO govbr_user_levels (cpf, nome, nivel) VALUES
('00000000000', 'USUARIO TESTE HOMOLOGACAO', 'prata')
ON CONFLICT (cpf) DO NOTHING;

-- ============================================================================
-- FIM DO SCRIPT
-- ============================================================================
