-- ============================================================================
-- SCRIPT SQL: REGISTRO DE COMPENSAÇÕES DE CARBONO (OFFSETS)
-- ============================================================================

CREATE TABLE IF NOT EXISTS carbon_offsets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID REFERENCES schools(id) NOT NULL,
    project_id UUID REFERENCES sustainability_projects(id) NOT NULL,
    academic_year INTEGER NOT NULL,
    amount_co2e NUMERIC(15, 4) NOT NULL,
    investment_value NUMERIC(15, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'PROPOSTO' CHECK (status IN ('PROPOSTO', 'APROVADO', 'COMPENSADO', 'REJEITADO')),
    commitment_date DATE DEFAULT CURRENT_DATE,
    digital_hash VARCHAR(64), -- SHA-256 do Termo de Compromisso
    
    -- Metadados
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- RLS
ALTER TABLE carbon_offsets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view their own school offsets" ON carbon_offsets
    FOR SELECT USING (auth.uid() IN (SELECT id FROM profiles WHERE school_id = carbon_offsets.school_id));

CREATE POLICY "Authorized users can create offsets" ON carbon_offsets
    FOR INSERT WITH CHECK (auth.uid() IN (SELECT id FROM profiles WHERE role IN ('secretario', 'desenvolvedor')));
