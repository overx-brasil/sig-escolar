-- 20260404_quip_integration.sql
-- Infraestrutura Quip Network & Carbon Tokens

-- 1. Tabela de Credenciais Pós-Quânticas (Diplomas e Certificados)
CREATE TABLE IF NOT EXISTS public.quip_credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
    student_name TEXT NOT NULL,
    credential_type TEXT NOT NULL, -- 'Diploma', 'Certificado', 'Medalha'
    issue_date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    expiry_date TIMESTAMP WITH TIME ZONE,
    
    -- Campos Quip (PQC)
    pqc_commitment_hash TEXT NOT NULL, -- Hash resistente a quantum
    pqc_public_key_ref TEXT, -- Referência à chave pública na rede Quip
    is_revoked BOOLEAN DEFAULT false,
    revocation_reason TEXT,
    
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Tabela de Nós da Rede Escolar (Nodes)
CREATE TABLE IF NOT EXISTS public.school_nodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
    node_name TEXT NOT NULL,
    node_status TEXT DEFAULT 'online', -- 'online', 'offline', 'mining'
    last_ping TIMESTAMP WITH TIME ZONE,
    uptime_percentage DECIMAL(5,2) DEFAULT 100.00,
    
    -- Geolocalização para o Mapa Quântico
    latitude DECIMAL(9,6),
    longitude DECIMAL(9,6),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 3. Tabela de Tokens de Carbono (SIG-C)
CREATE TABLE IF NOT EXISTS public.carbon_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL, -- Pode ser ID da escola ou do aluno (simulação)
    owner_type TEXT NOT NULL, -- 'school', 'student'
    balance DECIMAL(18,8) DEFAULT 0.00000000,
    total_minted DECIMAL(18,8) DEFAULT 0.00000000,
    last_mint_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 4. Histórico de Transações e Mineração ESG
CREATE TABLE IF NOT EXISTS public.carbon_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_id UUID,
    to_id UUID,
    amount DECIMAL(18,8) NOT NULL,
    transaction_type TEXT NOT NULL, -- 'MINT' (economia), 'TRANSFER', 'REDEEM'
    description TEXT,
    
    -- Prova de Economia (Referência ao MRV)
    mrv_proof_ref UUID, -- Referência aos logs de transporte ou energia
    quip_interlock_id TEXT, -- ID de travamento na rede Quip
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 5. Jobs de Otimização Quântica (Transporte)
CREATE TABLE IF NOT EXISTS public.quip_route_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    route_id UUID,
    solver_type TEXT DEFAULT 'quantum_annealing',
    status TEXT DEFAULT 'pending', -- 'pending', 'processing', 'completed'
    
    -- Resultados
    original_distance DECIMAL(10,2),
    optimized_distance DECIMAL(10,2),
    carbon_saved_kg DECIMAL(10,2),
    tokens_earned DECIMAL(18,8),
    
    completion_time_ms INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- RLS (Security)
ALTER TABLE public.quip_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carbon_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carbon_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quip_route_jobs ENABLE ROW LEVEL SECURITY;

-- Políticas Básicas (Leitura para todos autenticados, Escrita para Admin)
CREATE POLICY "Leitura de credenciais quânticas" ON public.quip_credentials FOR SELECT USING (true);
CREATE POLICY "Leitura de nós da rede" ON public.school_nodes FOR SELECT USING (true);
CREATE POLICY "Leitura de tokens de carbono" ON public.carbon_tokens FOR SELECT USING (true);
