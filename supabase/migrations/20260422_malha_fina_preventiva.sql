-- Migration for Malha Fina Preventiva

CREATE TABLE IF NOT EXISTS malha_fina_audits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  municipio_id uuid REFERENCES schools(id),
  programa TEXT CHECK (programa IN ('PNAE','PDDE','PNATE')),
  periodo_inicio DATE, 
  periodo_fim DATE,
  score_conformidade NUMERIC(5,2),
  status_geral TEXT,
  resultado_json JSONB,
  valor_total_em_risco NUMERIC(15,2),
  executado_por uuid REFERENCES users_profile(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE malha_fina_audits ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow read access for all authenticated users' AND tablename = 'malha_fina_audits') THEN
    CREATE POLICY "Allow read access for all authenticated users" ON malha_fina_audits FOR SELECT TO authenticated USING (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow insert for authenticated users' AND tablename = 'malha_fina_audits') THEN
    CREATE POLICY "Allow insert for authenticated users" ON malha_fina_audits FOR INSERT TO authenticated WITH CHECK (true);
  END IF;
END $$;
