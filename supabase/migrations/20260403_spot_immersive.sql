-- SigEscolar - Migração para Integração Spot Virtual Beta

-- 1. Sessões de Aula Imersiva e Ambientes
CREATE TABLE IF NOT EXISTS spot_immersive_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID REFERENCES remote_lessons(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES profiles(id),
  world_id TEXT NOT NULL,
  session_type TEXT NOT NULL, -- 'class', 'meeting', 'training', 'support'
  status TEXT DEFAULT 'active', -- 'active', 'ended'
  started_at TIMESTAMPTZ DEFAULT now(),
  ended_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}'
);

-- 2. Mapeamento de Objetos Pedagógicos (SIG -> Mundo 3D)
CREATE TABLE IF NOT EXISTS spot_lesson_objects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID REFERENCES remote_lessons(id) ON DELETE CASCADE,
  spot_entity_id TEXT NOT NULL,
  object_type TEXT NOT NULL, -- 'video', 'document', 'quiz'
  title TEXT,
  resource_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Auditoria LGPD no Metaverso
CREATE TABLE IF NOT EXISTS spot_lgpd_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  action TEXT NOT NULL, -- 'acessou_sala', 'abriu_documento', 'participou_reuniao'
  resource_id TEXT,
  resource_type TEXT,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Interações em Tempo Real (Engajamento)
CREATE TABLE IF NOT EXISTS spot_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES spot_immersive_sessions(id) ON DELETE CASCADE,
  student_id UUID REFERENCES profiles(id),
  interaction_type TEXT NOT NULL, -- 'quiz_answer', 'object_click', 'presence_tick'
  interaction_data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Tabelas Adicionais para Hubs (se necessário)
CREATE TABLE IF NOT EXISTS spot_entities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL, -- 'school', 'class', 'dashboard'
  spot_entity_id TEXT NOT NULL,
  spot_world_id TEXT NOT NULL,
  school_id UUID REFERENCES schools(id),
  class_id UUID REFERENCES classes(id),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Políticas RLS Básicas (Simplificadas para o Beta)
ALTER TABLE spot_immersive_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE spot_lesson_objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE spot_lgpd_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE spot_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE spot_entities ENABLE ROW LEVEL SECURITY;

-- Exemplo de política de visualização para todos os usuários autenticados
DO $$ BEGIN
  CREATE POLICY "Usuários autenticados podem ver sessões" ON spot_immersive_sessions FOR SELECT TO authenticated USING (true);
  CREATE POLICY "Usuários autenticados podem ver objetos" ON spot_lesson_objects FOR SELECT TO authenticated USING (true);
  CREATE POLICY "Administradores podem ver logs LGPD" ON spot_lgpd_logs FOR ALL TO authenticated USING (true); -- No beta, simplificado
  CREATE POLICY "Usuários podem ver interações" ON spot_interactions FOR SELECT TO authenticated USING (true);
EXCEPTION WHEN others THEN NULL; END $$;

COMMENT ON TABLE spot_immersive_sessions IS 'Controla as sessões ativas de ambientes virtuais Spot.';
COMMENT ON TABLE spot_lgpd_logs IS 'Log de auditoria para conformidade LGPD em ambientes virtuais.';
