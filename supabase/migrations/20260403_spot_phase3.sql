-- SigEscolar - Migração para Spot Virtual Fase 3 (ESG & Gamificação)

-- 1. Suporte a Gamificação em Interações Spot (Notas Imersivas)
DO $$ BEGIN
  ALTER TABLE spot_interactions ADD COLUMN IF NOT EXISTS score FLOAT;
  ALTER TABLE spot_interactions ADD COLUMN IF NOT EXISTS completion_time_seconds INTEGER;
EXCEPTION WHEN others THEN NULL; END $$;

-- 2. Metadados para Objetos ESG (Árvores Virtuais, ODS, Memorial)
DO $$ BEGIN
  ALTER TABLE spot_entities ADD COLUMN IF NOT EXISTS esg_metadata JSONB DEFAULT '{}';
EXCEPTION WHEN duplicate_column THEN NULL; END $$;

-- 3. Suporte a Certificação Digital para Treinamentos Imersivos (LGPD)
DO $$ BEGIN
  ALTER TABLE spot_immersive_sessions ADD COLUMN IF NOT EXISTS certificate_url TEXT;
EXCEPTION WHEN others THEN NULL; END $$;

-- Comentários para Auditoria
COMMENT ON COLUMN spot_interactions.score IS 'Pontuação obtida em quizzes imersivos no metaverso.';
COMMENT ON COLUMN spot_entities.esg_metadata IS 'Dados ambientais vinculados ao objeto (ex: toneladas de CO2 evitado).';
COMMENT ON COLUMN spot_immersive_sessions.certificate_url IS 'URL do certificado gerado após conclusão de treinamento imersivo.';
