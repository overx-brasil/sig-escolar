-- ============================================================================
-- SIGESCOLAR V.2.0 — MEGA MIGRATION: TALENTO, INTELIGÊNCIA E PARCEIROS
-- ============================================================================
-- Este script cria todas as tabelas necessárias para:
-- 1. Módulo SIG Talento (Altas Habilidades/Superdotação)
-- 2. Rede de Parceiros (Esportes/Cultura/Bolsas)
-- 3. Programas Suplementares e Elegibilidade
-- 4. Novos Perfis (Consultores, Advogados, Captadores)
-- 5. Feed de Notícias e Importador Seguro
-- ============================================================================

-- 1. MÓDULO SIG TALENTO (ALTAS HABILIDADES)
-- Tabela de Indicadores (O que procurar)
CREATE TABLE IF NOT EXISTS talent_indicators (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL, -- Ex: 'Leitura Avançada', 'Desenho Realista', 'Lógica Abstrata'
    category TEXT CHECK (category IN ('academico', 'artistic', 'sport', 'leadership', 'creativity')),
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de Perfis de Talento do Aluno
CREATE TABLE IF NOT EXISTS student_talent_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES students(id) ON DELETE CASCADE,
    indicator_id UUID REFERENCES talent_indicators(id),
    score NUMERIC(5,2), -- Pontuação de 0 a 100
    status TEXT CHECK (status IN ('suspeita', 'confirmada', 'arquivada')) DEFAULT 'suspeita',
    evaluator_id UUID REFERENCES auth.users(id),
    evaluated_at TIMESTAMPTZ DEFAULT now(),
    notes TEXT
);

-- Tabela de Rede de Parceiros
CREATE TABLE IF NOT EXISTS partners_network (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    type TEXT CHECK (type IN ('ong', 'club', 'university', 'scholarship', 'government_program')),
    focus_area TEXT[], -- Ex: ['matematica', 'futebol', 'musica']
    location_city TEXT,
    location_state TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    website_url TEXT,
    status TEXT CHECK (status IN ('ativo', 'inativo', 'pendente')) DEFAULT 'pendente',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de "Match" (Conexão Aluno-Parceiro)
CREATE TABLE IF NOT EXISTS talent_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES students(id),
    partner_id UUID REFERENCES partners_network(id),
    opportunity_name TEXT, -- Ex: 'Bolsa Robótica', 'Vaga na Orquestra'
    status TEXT CHECK (status IN ('indicado', 'entrevistado', 'aceito', 'rejeitado')) DEFAULT 'indicado',
    matched_at TIMESTAMPTZ DEFAULT now(),
    result_details TEXT
);

-- Tabela de Análises de IA (Logs de Vision/NLP)
CREATE TABLE IF NOT EXISTS ai_talent_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES students(id),
    analysis_type TEXT CHECK (analysis_type IN ('drawing_vision', 'text_nlp', 'voice_speech')),
    source_file_url TEXT,
    ai_result JSONB, -- Resultado estruturado da IA
    confidence_score NUMERIC(5,2),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. PROGRAMAS SUPLEMENTARES E ELEGIBILIDADE
-- Tabela de Programas
CREATE TABLE IF NOT EXISTS supplementary_programs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL, -- Ex: 'PEJA', 'EMTI', 'PBA'
    description TEXT,
    ministry TEXT DEFAULT 'MEC',
    portal_url TEXT,
    is_active BOOLEAN DEFAULT true
);

-- Tabela de Regras de Elegibilidade
CREATE TABLE IF NOT EXISTS program_eligibility_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id UUID REFERENCES supplementary_programs(id) ON DELETE CASCADE,
    rule_key TEXT NOT NULL, -- Ex: 'min_age', 'max_age', 'min_freq_pct', 'is_rural'
    rule_value TEXT NOT NULL,
    rule_operator TEXT CHECK (rule_operator IN ('gte', 'lte', 'eq', 'in', 'bool_true')),
    error_message TEXT
);

-- Tabela de Diagnóstico de Programas (Entrada/Saída)
CREATE TABLE IF NOT EXISTS program_diagnostico (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE,
    program_code TEXT,
    tipo TEXT CHECK (tipo IN ('entrada', 'saida')),
    nivel_alfabetizacao TEXT CHECK (nivel_alfabetizacao IN ('nao_alfabetizado', 'silabico', 'alfabetizado')),
    nota_diagnostico NUMERIC(4,2),
    avaliador_id UUID REFERENCES auth.users(id),
    avaliado_em TIMESTAMPTZ DEFAULT now()
);

-- Atualização de Matrículas
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS modalidade_especifica TEXT CHECK (modalidade_especifica IN (
    'regular', 'eja_regular', 'eja_profissionalizante_peja',
    'projovem_urbano', 'projovem_campo', 'emti', 'eti', 'pba', 'creche_ei'
)) DEFAULT 'regular';
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS is_full_time BOOLEAN DEFAULT false;
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS daily_hours NUMERIC(4,2);

-- Atualização de Alunos
ALTER TABLE students ADD COLUMN IF NOT EXISTS nis TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS is_cadUnico BOOLEAN DEFAULT false;
ALTER TABLE students ADD COLUMN IF NOT EXISTS vulnerability_level TEXT CHECK (vulnerability_level IN ('baixa', 'media', 'alta', 'extrema'));

-- Atualização de Escolas
ALTER TABLE schools ADD COLUMN IF NOT EXISTS has_refeitorio BOOLEAN DEFAULT false;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS has_biblioteca BOOLEAN DEFAULT false;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS has_quadra BOOLEAN DEFAULT false;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS has_laboratorio BOOLEAN DEFAULT false;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS has_acessibilidade BOOLEAN DEFAULT false;

-- 3. NOVOS PERFIS PROFISSIONAIS
-- Tabela de Parceiros Profissionais (Consultores, Advogados, etc.)
CREATE TABLE IF NOT EXISTS professional_partners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) UNIQUE,
    tipo TEXT CHECK (tipo IN ('advogado', 'consultor', 'contador', 'administrador_captacao')),
    nome_completo TEXT,
    cpf TEXT,
    registro_profissional TEXT, -- OAB, CRC
    especialidades TEXT[],
    municipios_carteira UUID[], -- IDs das escolas/municípios
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de Pareceres Jurídicos
CREATE TABLE IF NOT EXISTS legal_opinions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    municipio_id UUID REFERENCES schools(id),
    advogado_id UUID REFERENCES professional_partners(id),
    tipo TEXT CHECK (tipo IN ('contrato', 'licitacao', 'eca', 'lgpd', 'programa_federal')),
    assunto TEXT,
    parecer_texto TEXT,
    risco TEXT CHECK (risco IN ('alto', 'medio', 'baixo')),
    status TEXT CHECK (status IN ('rascunho', 'emitido', 'arquivado')),
    referencia_id UUID,
    emitido_em TIMESTAMPTZ,
    validade_ate DATE
);

-- Tabela de Projetos de Captação
CREATE TABLE IF NOT EXISTS captacao_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    municipio_id UUID REFERENCES schools(id),
    programa TEXT,
    gestor_id UUID REFERENCES professional_partners(id),
    titulo TEXT,
    descricao TEXT,
    valor_pleiteado NUMERIC(15,2),
    valor_aprovado NUMERIC(15,2),
    status TEXT CHECK (status IN ('identificado', 'documentando', 'submetido', 'em_analise', 'aprovado', 'em_execucao', 'prestando_contas', 'encerrado')),
    data_submissao DATE,
    documentos_necessarios JSONB,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. FEED DE NOTÍCIAS E IMPORTADOR
-- Tabela de Feed de Notícias (Google News)
CREATE TABLE IF NOT EXISTS education_news_feed (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT,
    source TEXT,
    url TEXT,
    published_at TIMESTAMPTZ,
    category TEXT CHECK (category IN ('legislacao', 'oportunidade', 'alerta', 'geral')),
    target_audience TEXT[], -- ['secretario', 'consultor', 'responsavel', 'professor']
    relevance_score NUMERIC(5,2),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de Importações Federais
CREATE TABLE IF NOT EXISTS federal_imports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    municipio_id UUID REFERENCES schools(id),
    sistema_origem TEXT CHECK (sistema_origem IN ('PDDE', 'SIMEC', 'CENSO_INEP', 'SIGPNAE', 'SIOPE')),
    arquivo_nome TEXT,
    arquivo_hash TEXT UNIQUE, -- SHA-256 para evitar duplicatas
    status TEXT CHECK (status IN ('pendente', 'validando', 'aprovado', 'rejeitado', 'processado')),
    registros_total INT,
    registros_validos INT,
    registros_erro INT,
    erros_json JSONB,
    importado_por UUID REFERENCES auth.users(id),
    aprovado_por UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now(),
    processed_at TIMESTAMPTZ
);

-- 5. SEED (População Inicial)

-- Indicadores de Talento
INSERT INTO talent_indicators (name, category, description) VALUES
('Vocabulário Avançado', 'academico', 'Usa palavras complexas para a idade'),
('Curiosidade Intelectual', 'academico', 'Faz muitas perguntas e pesquisa por conta própria'),
('Desenho com Detalhes', 'artistic', 'Produz desenhos com proporção e perspectiva'),
('Memória Visual', 'creativity', 'Lembra de detalhes visuais após breve exposição'),
('Liderança Natural', 'leadership', 'Organiza colegas e resolve conflitos'),
('Raciocínio Rápido', 'academico', 'Entende conceitos novos muito rápido');

-- Programas Suplementares
INSERT INTO supplementary_programs (name, code, description) VALUES
('Educação de Jovens e Adultos Profissionalizante', 'PEJA', 'EJA com ensino profissionalizante'),
('Projovem Urbano', 'PROJOVEM_URBANO', 'Inclusão de jovens 18-29 anos'),
('Projovem Campo', 'PROJOVEM_CAMPO', 'Inclusão rural'),
('Ensino Médio Tempo Integral', 'EMTI', 'Fomento ao tempo integral'),
('Brasil Alfabetizado', 'PBA', 'Alfabetização de jovens e adultos'),
('Educação Infantil Novas Turmas', 'EI_TURMAS', 'Apoio a novas turmas de creche');

-- ============================================================================
-- FIM DO SCRIPT
-- ============================================================================
