-- BLOCO A: MIGRATION CORE (Day 1)
-- SIG Escolar V.2.0 - Arsenal de APIs Governamentais Brasileiras

-- 1. Cache e Saúde de Conectividade
CREATE TABLE IF NOT EXISTS public.api_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    api_name TEXT NOT NULL,
    endpoint TEXT NOT NULL,
    request_params JSONB,
    response_data JSONB,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.api_health_monitor (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    api_name TEXT NOT NULL,
    status TEXT NOT NULL, -- 'UP', 'DOWN', 'DEGRADED'
    latency_ms INTEGER,
    last_check TIMESTAMPTZ DEFAULT now(),
    error_log TEXT
);

-- 2. PNCP: Licitações e Preços de Referência
CREATE TABLE IF NOT EXISTS public.pncp_licitacoes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    numero_controle TEXT UNIQUE NOT NULL,
    objeto TEXT,
    valor_estimado NUMERIC(15,2),
    data_publicacao DATE,
    link_edital TEXT,
    municipio_ibge TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.preco_referencia (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_descricao TEXT NOT NULL,
    unidade_medida TEXT,
    preco_medio NUMERIC(15,2),
    data_referencia DATE,
    fonte TEXT, -- 'PNCP', 'BANCO_PRECOS'
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. SICONFI: Saúde Fiscal (RREO)
CREATE TABLE IF NOT EXISTS public.siconfi_dados (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    municipio_ibge TEXT NOT NULL,
    exercicio INTEGER NOT NULL,
    anexo TEXT NOT NULL, -- 'Anexo 01', etc
    valor NUMERIC(15,2),
    metadados JSONB,
    last_sync TIMESTAMPTZ DEFAULT now()
);

-- 4. Alertas Ambientais (INMET/INPE/NASA)
CREATE TABLE IF NOT EXISTS public.environmental_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID REFERENCES public.schools(id),
    tipo TEXT NOT NULL, -- 'CALOR', 'CHUVA', 'QUEIMADA'
    nivel_perigo TEXT, -- 'ALERTA', 'PERIGO', 'GRANDE_PERIGO'
    descricao TEXT,
    inicio_previsto TIMESTAMPTZ,
    fim_previsto TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. CEIS / CNEP / Fornecedores (Compliance)
CREATE TABLE IF NOT EXISTS public.supplier_compliance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cnpj TEXT UNIQUE NOT NULL,
    razao_social TEXT,
    status_sanction BOOLEAN DEFAULT FALSE, -- TRUE se houver punição ativa
    detalhes_sancao JSONB,
    last_checked TIMESTAMPTZ DEFAULT now()
);

-- 6. DataJud: Processos Judiciais
CREATE TABLE IF NOT EXISTS public.datajud_processos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    numero_processo TEXT UNIQUE NOT NULL,
    assunto TEXT,
    status_atual TEXT,
    tribunal TEXT,
    last_update TIMESTAMPTZ DEFAULT now()
);

-- 7. Extensão da tabela Schools para GPS
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS gps_lat NUMERIC;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS gps_lng NUMERIC;

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

-- Ativar RLS nas novas tabelas
ALTER TABLE public.api_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_health_monitor ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pncp_licitacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.preco_referencia ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.siconfi_dados ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.environmental_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_compliance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.datajud_processos ENABLE ROW LEVEL SECURITY;

-- Políticas de Visualização para todos os usuários autenticados
CREATE POLICY "Visualização pública para usuários logados" ON public.api_health_monitor FOR SELECT TO authenticated USING (true);
CREATE POLICY "Visualização pública para usuários logados" ON public.pncp_licitacoes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Visualização pública para usuários logados" ON public.preco_referencia FOR SELECT TO authenticated USING (true);
CREATE POLICY "Visualização pública para usuários logados" ON public.siconfi_dados FOR SELECT TO authenticated USING (true);
CREATE POLICY "Visualização pública para usuários logados" ON public.environmental_alerts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Visualização pública para usuários logados" ON public.supplier_compliance FOR SELECT TO authenticated USING (true);
CREATE POLICY "Visualização pública para usuários logados" ON public.datajud_processos FOR SELECT TO authenticated USING (true);

-- DOWN BLOCK (para referência)
/*
DROP TABLE IF EXISTS public.datajud_processos;
DROP TABLE IF EXISTS public.supplier_compliance;
DROP TABLE IF EXISTS public.environmental_alerts;
DROP TABLE IF EXISTS public.siconfi_dados;
DROP TABLE IF EXISTS public.preco_referencia;
DROP TABLE IF EXISTS public.pncp_licitacoes;
DROP TABLE IF EXISTS public.api_health_monitor;
DROP TABLE IF EXISTS public.api_cache;
ALTER TABLE public.schools DROP COLUMN IF EXISTS gps_lat;
ALTER TABLE public.schools DROP COLUMN IF EXISTS gps_lng;
*/
