-- ============================================================================
-- SCRIPT SQL: TABELAS PARA MONITORAMENTO DE PROGRAMAS FEDERAIS (FNDE)
-- ============================================================================
-- Objetivo: Monitorar TODOS os programas federais disponíveis para redes
-- municipais de educação, garantindo que secretarias não percam valores
-- disponíveis por falta de cumprimento de condicionalidades.
-- 
-- Programas: PDDE, PNAE, PNAT, PETE, Creches, EI Manutenção, Caminho da Escola,
-- FUNDEB, Salário-Educação, PDE Escola, Mais Educação
-- ============================================================================

-- 1. TABELA DE PROGRAMAS FEDERAIS (FNDE Programs)
-- Registro de todos os programas federais ativos para o município
CREATE TABLE IF NOT EXISTS fnde_programas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID REFERENCES schools(id), -- NULL = município inteiro
    municipio_ibge VARCHAR(7) NOT NULL,
    
    -- Identificação
    codigo_programa VARCHAR(50) NOT NULL, -- PDDE, PNAE, PNAT, etc.
    nome VARCHAR(255) NOT NULL,
    descricao TEXT,
    tipo VARCHAR(50) NOT NULL,
    
    -- Valores Financeiros
    valor_disponivel NUMERIC(15, 2) DEFAULT 0, -- Valor disponível para captação
    valor_executado NUMERIC(15, 2) DEFAULT 0,  -- Valor já executado
    valor_pendente NUMERIC(15, 2) DEFAULT 0,   -- Valor pendente de execução
    
    -- Periodicidade
    periodo_execucao VARCHAR(20) CHECK (periodo_execucao IN ('anual', 'semestral', 'trimestral', 'mensal')),
    data_inicio DATE,
    data_fim DATE,
    data_limite_prestacao DATE,
    
    -- Status e Risco
    status VARCHAR(20) DEFAULT 'ATIVO' CHECK (status IN ('ATIVO', 'ENCERRADO', 'SUSPENSO', 'BLOQUEADO')),
    risco_perda VARCHAR(20) DEFAULT 'MEDIO' CHECK (risco_perda IN ('BAIXO', 'MEDIO', 'ALTO', 'CRITICO')),
    
    -- Metadados
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_sync_at TIMESTAMPTZ -- Última sincronização com FNDE
    
    -- Evitar duplicatas por município e programa
    UNIQUE (municipio_ibge, codigo_programa)
);

CREATE INDEX idx_fnde_programa_municipio ON fnde_programas(municipio_ibge);
CREATE INDEX idx_fnde_programa_risco ON fnde_programas(risco_perda);
CREATE INDEX idx_fnde_programa_status ON fnde_programas(status);

COMMENT ON TABLE fnde_programas IS 'Programas federais FNDE ativos para o município';

-- 2. TABELA DE CONDICIONALIDADES (FNDE Conditionalities)
-- Cada condicionalidade que deve ser cumprida para manter o recurso
CREATE TABLE IF NOT EXISTS fnde_condicionalidades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programa_id UUID REFERENCES fnde_programas(id) ON DELETE CASCADE,
    
    -- Identificação
    codigo VARCHAR(50) NOT NULL, -- PDDE-001, PNAE-001, etc.
    descricao TEXT NOT NULL,
    tipo VARCHAR(50) CHECK (tipo IN ('DOCUMENTAL', 'OPERACIONAL', 'FINANCEIRA', 'PRESTACAO_CONTAS')),
    
    -- Status e Prazos
    status VARCHAR(50) DEFAULT 'PENDENTE' CHECK (status IN ('CUMPRIDA', 'PENDENTE', 'ATRASADA', 'CRITICA', 'BLOQUEADA')),
    data_limite DATE NOT NULL,
    data_cumprimento DATE, -- Quando foi cumprida
    
    -- Detalhes
    documento_exigido VARCHAR(255), -- Nome do documento que deve ser enviado
    sistema_origem VARCHAR(100), -- SIMEC, SIGPC, PDDEWeb, SIOPE, Educacenso
    peso INTEGER DEFAULT 5 CHECK (peso BETWEEN 1 AND 10), -- Impacto na perda do recurso (1-10)
    
    -- Alertas
    alerta_enviado BOOLEAN DEFAULT FALSE,
    alerta_enviado_em TIMESTAMPTZ,
    alerta_ignorado BOOLEAN DEFAULT FALSE,
    alerta_ignorado_por UUID REFERENCES auth.users(id),
    
    -- Metadados
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_fnde_cond_programa ON fnde_condicionalidades(programa_id);
CREATE INDEX idx_fnde_cond_status ON fnde_condicionalidades(status);
CREATE INDEX idx_fnde_cond_data_limite ON fnde_condicionalidades(data_limite);
CREATE INDEX idx_fnde_cond_peso ON fnde_condicionalidades(peso DESC);

COMMENT ON TABLE fnde_condicionalidades IS 'Condicionalidades de programas federais que devem ser cumpridas';

-- 3. TABELA DE ALERTAS DE PROGRAMAS (FNDE Alerts)
-- Alertas gerados automaticamente quando condicionalidades estão em risco
CREATE TABLE IF NOT EXISTS fnde_alertas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programa_id UUID REFERENCES fnde_programas(id) ON DELETE CASCADE,
    condicionalidade_id UUID REFERENCES fnde_condicionalidades(id) ON DELETE SET NULL,
    
    -- Tipo e Severidade
    tipo VARCHAR(50) NOT NULL CHECK (tipo IN (
        'CONDICIONALIDADE_ATRASADA',
        'PRESTACAO_CONTAS_PROXIMA',
        'VALOR_DISPONIVEL',
        'BLOQUEIO_IMINENTE'
    )),
    severidade VARCHAR(20) NOT NULL CHECK (severidade IN ('INFO', 'ALERTA', 'CRITICO', 'URGENTE')),
    
    -- Conteúdo
    mensagem TEXT NOT NULL,
    acao_recomendada TEXT NOT NULL,
    data_limite DATE NOT NULL,
    valor_impacto NUMERIC(15, 2) DEFAULT 0, -- Valor em risco
    
    -- Status do Alerta
    lido BOOLEAN DEFAULT FALSE,
    lido_em TIMESTAMPTZ,
    lido_por UUID REFERENCES auth.users(id),
    resolvido BOOLEAN DEFAULT FALSE,
    resolvido_em TIMESTAMPTZ,
    
    -- Metadados
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_fnde_alerta_programa ON fnde_alertas(programa_id);
CREATE INDEX idx_fnde_alerta_severidade ON fnde_alertas(severidade);
CREATE INDEX idx_fnde_alerta_lido ON fnde_alertas(lido) WHERE NOT lido;

COMMENT ON TABLE fnde_alertas IS 'Alertas automáticos de programas federais em risco';

-- 4. TABELA DE PRESTAÇÃO DE CONTAS (FNDE Accountability)
-- Registro de prestações de contas enviadas
CREATE TABLE IF NOT EXISTS fnde_prestacoes_contas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programa_id UUID REFERENCES fnde_programas(id) ON DELETE CASCADE,
    
    -- Tipo e Status
    tipo VARCHAR(20) CHECK (tipo IN ('PARCIAL', 'FINAL')),
    status VARCHAR(50) CHECK (status IN (
        'PENDENTE',
        'EM_ANALISE',
        'APROVADA',
        'REPROVADA',
        'COM_RESSALVAS'
    )),
    
    -- Datas
    data_envio DATE,
    data_limite DATE NOT NULL,
    data_aprovacao DATE,
    
    -- Valores
    valor_prestado NUMERIC(15, 2),
    valor_glosado NUMERIC(15, 2) DEFAULT 0, -- Valor cortado pela análise
    
    -- Observações
    observacoes TEXT,
    numero_protocolo VARCHAR(100),
    
    -- Metadados
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_fnde_pc_programa ON fnde_prestacoes_contas(programa_id);
CREATE INDEX idx_fnde_pc_status ON fnde_prestacoes_contas(status);
CREATE INDEX idx_fnde_pc_data_limite ON fnde_prestacoes_contas(data_limite);

COMMENT ON TABLE fnde_prestacoes_contas IS 'Prestações de contas de programas federais';

-- 5. TABELA DE HISTÓRICO DE SINCRONIZAÇÃO (FNDE Sync History)
-- Registro de sincronizações com a API FNDE
CREATE TABLE IF NOT EXISTS fnde_sync_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    municipio_ibge VARCHAR(7) NOT NULL,
    
    -- Status da Sync
    status VARCHAR(20) CHECK (status IN ('SUCESSO', 'ERRO', 'PARCIAL')),
    programas_sincronizados INTEGER DEFAULT 0,
    condicionalidades_atualizadas INTEGER DEFAULT 0,
    alertas_gerados INTEGER DEFAULT 0,
    
    -- Detalhes
    erro_mensagem TEXT,
    tempo_execucao_ms INTEGER,
    
    -- Metadados
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_fnde_sync_municipio ON fnde_sync_history(municipio_ibge);
CREATE INDEX idx_fnde_sync_data ON fnde_sync_history(created_at DESC);

COMMENT ON TABLE fnde_sync_history IS 'Histórico de sincronizações com API FNDE';

-- ============================================================================
-- TRIGGERS E FUNÇÕES AUTOMÁTICAS
-- ============================================================================

-- Trigger para atualizar updated_at
CREATE TRIGGER update_fnde_programas_updated_at BEFORE UPDATE ON fnde_programas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_fnde_condicionalidades_updated_at BEFORE UPDATE ON fnde_condicionalidades
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Função para calcular risco de perda automaticamente
CREATE OR REPLACE FUNCTION calcular_risco_perda_programa()
RETURNS TRIGGER AS $$
BEGIN
    -- Se houver condicionalidades atrasadas com peso alto, risco é CRITICO
    IF EXISTS (
        SELECT 1 FROM fnde_condicionalidades 
        WHERE programa_id = NEW.id 
        AND status IN ('ATRASADA', 'CRITICA', 'BLOQUEADA')
        AND peso >= 9
    ) THEN
        NEW.risco_perda = 'CRITICO';
    ELSIF EXISTS (
        SELECT 1 FROM fnde_condicionalidades 
        WHERE programa_id = NEW.id 
        AND status IN ('ATRASADA', 'CRITICA')
        AND peso >= 7
    ) THEN
        NEW.risco_perda = 'ALTO';
    ELSIF EXISTS (
        SELECT 1 FROM fnde_condicionalidades 
        WHERE programa_id = NEW.id 
        AND status = 'PENDENTE'
        AND data_limite < NOW() + INTERVAL '30 days'
    ) THEN
        NEW.risco_perda = 'MEDIO';
    ELSE
        NEW.risco_perda = 'BAIXO';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_calcular_risco_perda BEFORE INSERT OR UPDATE ON fnde_programas
    FOR EACH ROW EXECUTE FUNCTION calcular_risco_perda_programa();

-- Função para gerar alertas automaticamente
CREATE OR REPLACE FUNCTION gerar_alertas_condicionalidades()
RETURNS TRIGGER AS $$
BEGIN
    -- Se condicionalidade ficou atrasada, gerar alerta
    IF NEW.status IN ('ATRASADA', 'CRITICA') AND OLD.status NOT IN ('ATRASADA', 'CRITICA') THEN
        INSERT INTO fnde_alertas (
            programa_id,
            condicionalidade_id,
            tipo,
            severidade,
            mensagem,
            acao_recomendada,
            data_limite,
            valor_impacto
        )
        SELECT 
            NEW.programa_id,
            NEW.id,
            'CONDICIONALIDADE_ATRASADA',
            CASE 
                WHEN NEW.peso >= 9 THEN 'URGENTE'
                WHEN NEW.peso >= 7 THEN 'CRITICO'
                ELSE 'ALERTA'
            END,
            'Condicionalidade "' || NEW.descricao || '" está atrasada!',
            'Cumprir condicionalidade ' || NEW.codigo || ' no sistema ' || NEW.sistema_origem || ' imediatamente.',
            NEW.data_limite,
            fp.valor_disponivel
        FROM fnde_programas fp
        WHERE fp.id = NEW.programa_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_gerar_alertas AFTER UPDATE ON fnde_condicionalidades
    FOR EACH ROW EXECUTE FUNCTION gerar_alertas_condicionalidades();

-- ============================================================================
-- POLICY RLS (Row Level Security)
-- ============================================================================

ALTER TABLE fnde_programas ENABLE ROW LEVEL SECURITY;
ALTER TABLE fnde_condicionalidades ENABLE ROW LEVEL SECURITY;
ALTER TABLE fnde_alertas ENABLE ROW LEVEL SECURITY;
ALTER TABLE fnde_prestacoes_contas ENABLE ROW LEVEL SECURITY;
ALTER TABLE fnde_sync_history ENABLE ROW LEVEL SECURITY;

-- Secretaria de Educação vê todos os programas do município
CREATE POLICY "Secretaria ve programas do municipio" ON fnde_programas
    FOR ALL USING (
        auth.uid() IN (
            SELECT id FROM profiles 
            WHERE role IN ('secretaria_educacao', 'desenvolvedor', 'diretor')
            AND municipio_ibge = fnde_programas.municipio_ibge
        )
    );

-- Diretores veem apenas programas da sua escola
CREATE POLICY "Diretor ve programas da escola" ON fnde_programas
    FOR SELECT USING (
        auth.uid() IN (
            SELECT id FROM profiles 
            WHERE role = 'diretor'
            AND school_id = fnde_programas.school_id
        )
    );

-- Políticas similares para outras tabelas...
CREATE POLICY "Usuarios veem alertas do municipio" ON fnde_alertas
    FOR SELECT USING (
        auth.uid() IN (
            SELECT id FROM profiles p
            JOIN fnde_programas fp ON p.municipio_ibge = fp.municipio_ibge
            WHERE fp.id = fnde_alertas.programa_id
        )
    );

-- ============================================================================
-- DADOS INICIAIS (Seed dos Programas Padrão)
-- ============================================================================

-- Inserir programas padrão para referência
INSERT INTO fnde_programas (codigo_programa, nome, descricao, tipo, periodo_execucao, status) VALUES
('PDDE', 'Programa Dinheiro Direto na Escola', 'Repasse direto de recursos financeiros às escolas públicas', 'PDDE', 'anual', 'ATIVO'),
('PNAE', 'Programa Nacional de Alimentação Escolar', 'Transferência de recursos para aquisição de gêneros alimentícios', 'PNAE', 'anual', 'ATIVO'),
('PNAT', 'Programa Nacional do Livro e Material Didático', 'Distribuição de livros didáticos e materiais pedagógicos', 'PNAT', 'anual', 'ATIVO'),
('PETE', 'Programa de Expansão da Rede Federal', 'Recursos para expansão e melhoria da rede federal', 'PETE', 'anual', 'ATIVO'),
('APOIO_CRECHES', 'Programa de Apoio às Creches', 'Repasse para construção e reforma de creches e pré-escolas', 'APOIO_CRECHES', 'anual', 'ATIVO'),
('EI_MANUTENCAO', 'Programa de Manutenção da Educação Infantil', 'Recursos para manutenção de unidades de educação infantil', 'EI_MANUTENCAO', 'anual', 'ATIVO'),
('CAMINHO_ESCOLA', 'Programa Caminho da Escola', 'Aquisição de veículos para transporte escolar', 'CAMINHO_ESCOLA', 'anual', 'ATIVO'),
('FUNDEB', 'Fundo de Manutenção e Desenvolvimento da Educação Básica', 'Fundo permanente de financiamento da educação básica', 'FUNDEB', 'anual', 'ATIVO'),
('SALARIO_EDUCACAO', 'Salário-Educação', 'Contribuição social para financiamento de programas educacionais', 'SALARIO_EDUCACAO', 'anual', 'ATIVO'),
('PDE_ESCOLA', 'Plano de Desenvolvimento da Escola', 'Recursos para melhoria da infraestrutura e qualidade', 'PDE_ESCOLA', 'anual', 'ATIVO'),
('MAIS_EDUCACAO', 'Programa Mais Educação', 'Fomento à educação integral em tempo integral', 'MAIS_EDUCACAO', 'anual', 'ATIVO')
ON CONFLICT (codigo_programa, municipio_ibge) DO NOTHING;

-- ============================================================================
-- VIEW: Resumo de Programas por Município
-- ============================================================================

CREATE OR REPLACE VIEW v_fnde_resumo_municipio AS
SELECT 
    fp.municipio_ibge,
    fp.codigo_programa,
    fp.nome,
    fp.status,
    fp.risco_perda,
    fp.valor_disponivel,
    fp.valor_executado,
    COUNT(fc.id) as total_condicionalidades,
    COUNT(fc.id) FILTER (WHERE fc.status = 'CUMPRIDA') as condicionalidades_cumpridas,
    COUNT(fc.id) FILTER (WHERE fc.status IN ('ATRASADA', 'CRITICA')) as condicionalidades_atrasadas,
    COUNT(fa.id) FILTER (WHERE NOT fa.lido) as alertas_nao_lidos,
    COUNT(fa.id) FILTER (WHERE fa.severidade IN ('URGENTE', 'CRITICO') AND NOT fa.resolvido) as alertas_criticos
FROM fnde_programas fp
LEFT JOIN fnde_condicionalidades fc ON fp.id = fc.programa_id
LEFT JOIN fnde_alertas fa ON fp.id = fa.programa_id
WHERE fp.status = 'ATIVO'
GROUP BY fp.municipio_ibge, fp.codigo_programa, fp.nome, fp.status, fp.risco_perda, fp.valor_disponivel, fp.valor_executado;

COMMENT ON VIEW v_fnde_resumo_municipio IS 'Visão resumida de programas federais por município';

-- ============================================================================
-- FIM DO SCRIPT
-- ============================================================================
