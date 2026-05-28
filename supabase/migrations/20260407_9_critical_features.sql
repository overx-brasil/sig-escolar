-- ==========================================
-- SPRINT A: MIGRATIONS 9 FUNCIONALIDADES CRÍTICAS
-- Data: 2026-04-07
-- ==========================================

-- FUNC 01: Cardápio WhatsApp
ALTER TABLE meal_items ADD COLUMN IF NOT EXISTS whatsapp_approved BOOLEAN DEFAULT false;
ALTER TABLE meal_items ADD COLUMN IF NOT EXISTS whatsapp_approved_by UUID REFERENCES users_profile(id);
ALTER TABLE meal_items ADD COLUMN IF NOT EXISTS whatsapp_approved_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS whatsapp_cardapio_sends (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES schools(id),
  semana_inicio DATE NOT NULL,
  semana_fim DATE NOT NULL,
  cardapio_json JSONB NOT NULL,
  mensagem_texto TEXT,
  enviado_por UUID REFERENCES users_profile(id),
  total_destinatarios INT DEFAULT 0,
  total_entregues INT DEFAULT 0,
  total_erros INT DEFAULT 0,
  status TEXT CHECK (status IN ('processando','concluido','erro')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- FUNC 02: Estágio Probatório
CREATE TABLE IF NOT EXISTS probation_schedule (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID REFERENCES teachers(id) UNIQUE,
  data_admissao DATE NOT NULL,
  data_fim_estagio DATE GENERATED ALWAYS AS (data_admissao + INTERVAL '3 years') STORED,
  avaliacao_1_prazo DATE GENERATED ALWAYS AS (data_admissao + INTERVAL '12 months') STORED,
  avaliacao_2_prazo DATE GENERATED ALWAYS AS (data_admissao + INTERVAL '24 months') STORED,
  avaliacao_3_prazo DATE GENERATED ALWAYS AS (data_admissao + INTERVAL '36 months') STORED,
  status_geral TEXT CHECK (status_geral IN ('em_estagio','aprovado','reprovado','exonerado'))
);

CREATE TABLE IF NOT EXISTS probation_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID REFERENCES teachers(id),
  avaliador_id UUID REFERENCES users_profile(id),
  periodo INT CHECK (periodo IN (1,2,3)),
  data_avaliacao DATE,
  -- 8 DIMENSÕES (score 1.0 a 10.0)
  pontualidade NUMERIC(4,1), assiduidade NUMERIC(4,1),
  disciplina NUMERIC(4,1), iniciativa NUMERIC(4,1),
  produtividade NUMERIC(4,1), qualidade_trabalho NUMERIC(4,1),
  relacionamento NUMERIC(4,1), conhecimento_tecnico NUMERIC(4,1),
  media_geral NUMERIC(4,2) GENERATED ALWAYS AS (
    (COALESCE(pontualidade,0) + COALESCE(assiduidade,0) + COALESCE(disciplina,0) + COALESCE(iniciativa,0) +
     COALESCE(produtividade,0) + COALESCE(qualidade_trabalho,0) + COALESCE(relacionamento,0) + COALESCE(conhecimento_tecnico,0))/8
  ) STORED,
  pontos_fortes TEXT, areas_melhoria TEXT,
  plano_desenvolvimento TEXT, observacoes TEXT, resposta_avaliado TEXT,
  resultado TEXT CHECK (resultado IN ('aprovado','aprovado_ressalvas','reprovado','aguardando')),
  assinado_avaliador BOOLEAN DEFAULT false,
  assinado_avaliado BOOLEAN DEFAULT false,
  assinado_em TIMESTAMPTZ,
  status TEXT CHECK (status IN ('rascunho','em_revisao','assinado','homologado')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- FUNC 03: Estoque (Validade/Lote)
ALTER TABLE meal_inventory ADD COLUMN IF NOT EXISTS lote TEXT;
ALTER TABLE meal_inventory ADD COLUMN IF NOT EXISTS data_validade DATE;
ALTER TABLE meal_inventory ADD COLUMN IF NOT EXISTS fornecedor_id UUID REFERENCES suppliers(id);
ALTER TABLE meal_inventory ADD COLUMN IF NOT EXISTS nota_fiscal TEXT;
ALTER TABLE meal_inventory ADD COLUMN IF NOT EXISTS data_entrada DATE DEFAULT CURRENT_DATE;
ALTER TABLE meal_inventory ADD COLUMN IF NOT EXISTS temperatura_entrada NUMERIC(4,1);
ALTER TABLE meal_inventory ADD COLUMN IF NOT EXISTS condicao_entrega TEXT CHECK (condicao_entrega IN ('otima','boa','regular','recusada'));
ALTER TABLE meal_inventory ADD COLUMN IF NOT EXISTS recusado BOOLEAN DEFAULT false;
ALTER TABLE meal_inventory ADD COLUMN IF NOT EXISTS motivo_recusa TEXT;

CREATE TABLE IF NOT EXISTS meal_inventory_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id UUID REFERENCES meal_inventory(id),
  tipo TEXT CHECK (tipo IN ('vencimento_7d','vencimento_3d','vencido','lote_suspeito')),
  produto TEXT, lote TEXT, data_validade DATE,
  school_id UUID REFERENCES schools(id),
  resolvido BOOLEAN DEFAULT false,
  resolvido_em TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- FUNC 04: Vistorias
CREATE TABLE IF NOT EXISTS facility_check_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo_check TEXT UNIQUE NOT NULL,
  nome TEXT, descricao TEXT,
  itens JSONB
);

CREATE TABLE IF NOT EXISTS facility_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES schools(id),
  tipo_check TEXT NOT NULL,
  inspetor_id UUID REFERENCES users_profile(id),
  data_check DATE DEFAULT CURRENT_DATE,
  turno TEXT CHECK (turno IN ('manha','tarde','noite')),
  itens_check JSONB NOT NULL,
  score_total NUMERIC(5,2),
  resultado TEXT CHECK (resultado IN ('aprovado','aprovado_ressalvas','reprovado','emergencia')),
  plano_acao TEXT,
  prazo_correcao DATE,
  assinado BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- FUNC 05: Bombeiros
CREATE TABLE IF NOT EXISTS fire_safety_certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES schools(id),
  numero_certificado TEXT UNIQUE,
  orgao_emissor TEXT DEFAULT 'Corpo de Bombeiros',
  data_emissao DATE,
  data_validade DATE NOT NULL,
  status TEXT CHECK (status IN ('valido','vencido','em_renovacao','pendente')),
  arquivo_url TEXT,
  check_id UUID REFERENCES facility_checks(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- FUNC 06: IEG-M
CREATE TABLE IF NOT EXISTS iegm_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  municipio_cod TEXT NOT NULL,
  municipio_nome TEXT NOT NULL,
  ano INT NOT NULL,
  d_educacao NUMERIC(3,1), d_saude NUMERIC(3,1),
  d_planejamento NUMERIC(3,1), d_gestao_fiscal NUMERIC(3,1),
  d_defesa_civil NUMERIC(3,1), d_meio_ambiente NUMERIC(3,1),
  d_governanca_ti NUMERIC(3,1),
  conceito_geral TEXT CHECK (conceito_geral IN ('A','B','C','D','E')),
  score_geral NUMERIC(4,2),
  fonte TEXT DEFAULT 'TCE-SP',
  imported_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (municipio_cod, ano)
);

-- FUNC 07: Audiência Pública
CREATE TABLE IF NOT EXISTS public_hearings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES schools(id),
  tipo TEXT CHECK (tipo IN (
    'pme_avaliacao','pne_metas','orcamento_fundeb_mde',
    'infraestrutura','seguranca','tecnologia','assembleia_geral'
  )),
  titulo TEXT NOT NULL, descricao TEXT,
  data_audiencia TIMESTAMPTZ NOT NULL,
  local TEXT, modo TEXT CHECK (modo IN ('presencial','online','hibrido')),
  link_online TEXT,
  pauta JSONB,
  status TEXT CHECK (status IN ('agendada','em_andamento','realizada','cancelada')),
  quorum_esperado INT, quorum_presente INT,
  ata_texto TEXT, ata_aprovada BOOLEAN DEFAULT false,
  deliberacoes JSONB,
  arquivos_urls JSONB,
  created_by UUID REFERENCES users_profile(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- FUNC 08: PME/PNE
CREATE TABLE IF NOT EXISTS pme_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES schools(id),
  numero_meta INT NOT NULL,
  descricao_meta TEXT NOT NULL,
  prazo_pne DATE, prazo_pme DATE,
  indicador TEXT, valor_base NUMERIC(8,2),
  valor_meta NUMERIC(8,2), valor_atual NUMERIC(8,2),
  pct_atingimento NUMERIC(5,2) GENERATED ALWAYS AS (
    CASE WHEN valor_meta > 0 THEN (valor_atual / valor_meta * 100) ELSE 0 END
  ) STORED,
  status TEXT CHECK (status IN ('no_prazo','atencao','critico','atingida','nao_iniciada')),
  responsavel TEXT, fonte_dado TEXT, ultima_atualizacao DATE, observacoes TEXT
);

-- FUNC 09: Transporte Rural (Proposta)
ALTER TABLE students ADD COLUMN IF NOT EXISTS distancia_moradia NUMERIC(8,2);
ALTER TABLE students ADD COLUMN IF NOT EXISTS zona_rural BOOLEAN DEFAULT false;

CREATE TABLE IF NOT EXISTS school_rural_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES schools(id) UNIQUE,
  pct_alunos_rurais NUMERIC(5,2),
  elegivel_fundeb BOOLEAN DEFAULT false,
  elegivel_pdde_agua BOOLEAN DEFAULT false,
  elegivel_pdde_campo BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT now()
);
