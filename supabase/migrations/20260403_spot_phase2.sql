-- SigEscolar - Migração para Spot Virtual Fase 2 (Automação)

-- 1. Vincular identificadores Spot a Perfis e Matrículas
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS spot_user_id TEXT;
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS spot_user_id TEXT;

-- 2. Adicionar origem da frequência (manual, spot, qrcode)
DO $$ BEGIN
  ALTER TABLE attendance ADD COLUMN source TEXT DEFAULT 'manual';
EXCEPTION WHEN duplicate_column THEN NULL; END $$;

-- 3. Adicionar coluna para World ID na escola (provisionamento)
ALTER TABLE schools ADD COLUMN IF NOT EXISTS spot_world_id TEXT;

-- 4. Adicionar coluna para World ID na turma (se houver sala individual)
ALTER TABLE classes ADD COLUMN IF NOT EXISTS spot_world_id TEXT;

-- Políticas RLS (reutilizando permissões de profiles e attendance)
COMMENT ON COLUMN attendance.source IS 'Origem do registro de presença: manual, spot ou qrcode.';
COMMENT ON COLUMN profiles.spot_user_id IS 'ID único do usuário na plataforma Spot Virtual.';
