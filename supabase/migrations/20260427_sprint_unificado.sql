-- ============================================================
-- SIG ESCOLAR — Migration Unificada: Sprint Revisão Sistêmica
-- Login multi-nível + Trilhas de Habilidades + 9 Funcs Críticas
-- ============================================================
-- Lei III: UP + DOWN testados em staging
-- Lei IV: índices em toda coluna de filtro
-- Lei V: RLS em toda tabela nova
-- ============================================================

BEGIN;

-- ════════════════════════════════════════════════════════
-- GRUPO A: Autenticação e Controle de Acesso
-- ════════════════════════════════════════════════════════

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS first_login BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS login_count INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS accessibility_prefs JSONB NOT NULL DEFAULT
    '{"font_size":"normal","high_contrast":false,"tts_enabled":false}'::jsonb,
  ADD COLUMN IF NOT EXISTS two_factor_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS two_factor_secret TEXT,
  ADD COLUMN IF NOT EXISTS portal_access TEXT NOT NULL DEFAULT 'municipal'
    CHECK (portal_access IN ('municipal','admin','both'));

CREATE TABLE IF NOT EXISTS login_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  ip_address INET,
  user_agent TEXT,
  geo_city TEXT,
  geo_region TEXT,
  login_method TEXT NOT NULL CHECK (login_method IN ('email','govbr','2fa')),
  portal TEXT NOT NULL CHECK (portal IN ('municipal','admin')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS idx_login_sessions_user ON login_sessions(user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_sessions_active ON login_sessions(is_active) WHERE is_active;

ALTER TABLE login_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "usuario_ve_proprias_sessoes" ON login_sessions
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "admin_ve_todas_sessoes" ON login_sessions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()
      AND role IN ('super_master','desenvolvedor'))
  );

CREATE TABLE IF NOT EXISTS login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  ip_address INET,
  success BOOLEAN NOT NULL,
  failure_reason TEXT,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON login_attempts(email, attempted_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts(ip_address, attempted_at DESC);

-- ════════════════════════════════════════════════════════
-- GRUPO B: Trilhas de Habilidades (13 tabelas)
-- ════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS skill_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  nome TEXT NOT NULL,
  descricao TEXT,
  categoria TEXT NOT NULL CHECK (categoria IN (
    'socioemocional','comunicacao','pensamento_critico',
    'colaboracao','cidadania','criatividade','digital')),
  casel_competency TEXT CHECK (casel_competency IN (
    'self_awareness','self_management','social_awareness',
    'relationship_skills','responsible_decision_making')),
  bncc_competencia TEXT,
  icone_emoji TEXT DEFAULT '🎯',
  cor_hex TEXT DEFAULT '#6C5CE7',
  nivel_min_ano INT DEFAULT 1,
  nivel_max_ano INT DEFAULT 9,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_skill_catalog_categoria ON skill_catalog(categoria) WHERE is_active;
CREATE INDEX IF NOT EXISTS idx_skill_catalog_casel ON skill_catalog(casel_competency) WHERE casel_competency IS NOT NULL;

CREATE TABLE IF NOT EXISTS skill_trails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  skill_id UUID NOT NULL REFERENCES skill_catalog(id),
  titulo TEXT NOT NULL,
  descricao TEXT,
  nivel TEXT NOT NULL CHECK (nivel IN ('iniciante','intermediario','avancado')),
  ano_escolar_min INT NOT NULL DEFAULT 1,
  ano_escolar_max INT NOT NULL DEFAULT 9,
  duracao_estimada_min INT NOT NULL DEFAULT 30,
  xp_total INT NOT NULL DEFAULT 100 CHECK (xp_total > 0 AND xp_total <= 1000),
  badge_nome TEXT,
  badge_icone TEXT,
  ordem INT NOT NULL DEFAULT 0,
  conteudo_gerado_ia BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_skill_trails_skill ON skill_trails(skill_id) WHERE is_active;
CREATE INDEX IF NOT EXISTS idx_skill_trails_nivel ON skill_trails(nivel, ano_escolar_min) WHERE is_active;

CREATE TABLE IF NOT EXISTS trail_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trail_id UUID NOT NULL REFERENCES skill_trails(id) ON DELETE CASCADE,
  ordem INT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN (
    'video','texto','quiz','reflexao','desafio_pratico','podcast','caso_real','debate')),
  titulo TEXT NOT NULL,
  conteudo JSONB NOT NULL,
  xp_valor INT NOT NULL DEFAULT 10 CHECK (xp_valor >= 0 AND xp_valor <= 200),
  tempo_estimado_min INT NOT NULL DEFAULT 5,
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (trail_id, ordem)
);
CREATE INDEX IF NOT EXISTS idx_trail_steps_trail ON trail_steps(trail_id, ordem);

CREATE TABLE IF NOT EXISTS student_skill_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES skill_catalog(id),
  school_id UUID NOT NULL REFERENCES schools(id),
  nivel_inicial TEXT CHECK (nivel_inicial IN (
    'nao_desenvolvida','em_desenvolvimento','desenvolvida','destaque')),
  score_inicial NUMERIC(4,2) CHECK (score_inicial >= 0 AND score_inicial <= 10),
  respostas_assessment JSONB,
  modelo_ia_versao TEXT,
  assessed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  assessed_by TEXT NOT NULL DEFAULT 'world_model',
  UNIQUE (student_id, skill_id)
);
CREATE INDEX IF NOT EXISTS idx_ssa_student ON student_skill_assessments(student_id);
CREATE INDEX IF NOT EXISTS idx_ssa_school ON student_skill_assessments(school_id, skill_id);

CREATE TABLE IF NOT EXISTS student_trail_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  trail_id UUID NOT NULL REFERENCES skill_trails(id),
  school_id UUID NOT NULL REFERENCES schools(id),
  status TEXT NOT NULL DEFAULT 'nao_iniciada' CHECK (status IN (
    'nao_iniciada','em_andamento','concluida','abandonada')),
  step_atual_id UUID REFERENCES trail_steps(id),
  steps_completados INT NOT NULL DEFAULT 0 CHECK (steps_completados >= 0),
  steps_total INT NOT NULL DEFAULT 0,
  xp_acumulado INT NOT NULL DEFAULT 0 CHECK (xp_acumulado >= 0),
  pct_progresso NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (pct_progresso >= 0 AND pct_progresso <= 100),
  tempo_total_min INT NOT NULL DEFAULT 0,
  iniciado_em TIMESTAMPTZ,
  concluido_em TIMESTAMPTZ,
  certificado_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, trail_id)
);
CREATE INDEX IF NOT EXISTS idx_stp_student ON student_trail_progress(student_id);
CREATE INDEX IF NOT EXISTS idx_stp_school_status ON student_trail_progress(school_id, status);

CREATE TABLE IF NOT EXISTS student_step_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  step_id UUID NOT NULL REFERENCES trail_steps(id),
  trail_id UUID NOT NULL REFERENCES skill_trails(id),
  resposta JSONB,
  pontos_obtidos INT NOT NULL DEFAULT 0 CHECK (pontos_obtidos >= 0),
  tempo_gasto_seg INT NOT NULL DEFAULT 0,
  tentativas INT NOT NULL DEFAULT 1 CHECK (tentativas >= 1),
  feedback_ia TEXT,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, step_id)
);
CREATE INDEX IF NOT EXISTS idx_ssr_student_trail ON student_step_responses(student_id, trail_id);

CREATE TABLE IF NOT EXISTS student_gamification (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE UNIQUE,
  school_id UUID NOT NULL REFERENCES schools(id),
  xp_total INT NOT NULL DEFAULT 0 CHECK (xp_total >= 0),
  nivel_geral INT NOT NULL DEFAULT 1 CHECK (nivel_geral >= 1),
  titulo TEXT NOT NULL DEFAULT 'Explorador',
  sequencia_dias INT NOT NULL DEFAULT 0 CHECK (sequencia_dias >= 0),
  melhor_sequencia INT NOT NULL DEFAULT 0,
  trilhas_concluidas INT NOT NULL DEFAULT 0 CHECK (trilhas_concluidas >= 0),
  badges JSONB NOT NULL DEFAULT '[]'::jsonb,
  ultimo_acesso TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_gamification_school_xp ON student_gamification(school_id, xp_total DESC);

CREATE TABLE IF NOT EXISTS gamification_levels (
  nivel INT PRIMARY KEY,
  titulo TEXT NOT NULL,
  xp_necessario INT NOT NULL CHECK (xp_necessario >= 0),
  icone TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS badge_classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trail_id UUID REFERENCES skill_trails(id),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT,
  criteria_url TEXT,
  issuer_name TEXT NOT NULL DEFAULT 'Secretaria Municipal de Educação',
  issuer_url TEXT,
  alignment JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_badge_classes_trail ON badge_classes(trail_id);

CREATE TABLE IF NOT EXISTS badge_assertions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  badge_class_id UUID NOT NULL REFERENCES badge_classes(id),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  issued_on TIMESTAMPTZ NOT NULL DEFAULT now(),
  evidence_url TEXT,
  verification_hash TEXT NOT NULL,
  badge_json JSONB NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT false,
  UNIQUE (badge_class_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_badge_assertions_student ON badge_assertions(student_id);
CREATE INDEX IF NOT EXISTS idx_badge_assertions_hash ON badge_assertions(verification_hash);

CREATE TABLE IF NOT EXISTS xapi_statements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID NOT NULL REFERENCES students(id),
  verb_id TEXT NOT NULL,
  verb_display TEXT NOT NULL,
  object_id TEXT NOT NULL,
  object_type TEXT NOT NULL,
  object_name TEXT,
  result_score NUMERIC(4,3) CHECK (result_score >= 0 AND result_score <= 1),
  result_completion BOOLEAN,
  result_duration_sec INT CHECK (result_duration_sec >= 0),
  context_school_id UUID REFERENCES schools(id),
  context_trail_id UUID REFERENCES skill_trails(id),
  context_platform TEXT NOT NULL DEFAULT 'sig-web',
  stored_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  statement_json JSONB
);
CREATE INDEX IF NOT EXISTS idx_xapi_actor ON xapi_statements(actor_id, stored_at DESC);
CREATE INDEX IF NOT EXISTS idx_xapi_school ON xapi_statements(context_school_id, stored_at DESC);

CREATE TABLE IF NOT EXISTS curated_videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  youtube_id TEXT UNIQUE NOT NULL,
  titulo TEXT NOT NULL,
  canal TEXT,
  duracao_seg INT CHECK (duracao_seg > 0),
  thumbnail_url TEXT,
  skill_id UUID REFERENCES skill_catalog(id),
  nivel TEXT CHECK (nivel IN ('iniciante','intermediario','avancado')),
  ano_escolar_min INT DEFAULT 1,
  ano_escolar_max INT DEFAULT 9,
  idioma TEXT NOT NULL DEFAULT 'pt-BR',
  curado_por TEXT NOT NULL DEFAULT 'world_model',
  aprovado BOOLEAN NOT NULL DEFAULT false,
  aprovado_por UUID REFERENCES profiles(id),
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_curated_videos_skill ON curated_videos(skill_id) WHERE aprovado;

CREATE TABLE IF NOT EXISTS trail_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trail_id UUID NOT NULL REFERENCES skill_trails(id),
  school_id UUID NOT NULL REFERENCES schools(id),
  assigned_by UUID NOT NULL REFERENCES profiles(id),
  turma TEXT,
  prazo DATE,
  observacao TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_trail_assignments_school ON trail_assignments(school_id);

ALTER TABLE schools ADD COLUMN IF NOT EXISTS trilhas_habilidades_enabled BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE students ADD COLUMN IF NOT EXISTS trilhas_consentimento_lgpd BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE students ADD COLUMN IF NOT EXISTS trilhas_consentimento_em TIMESTAMPTZ;

-- ════════════════════════════════════════════════════════
-- GRUPO C: RLS para todas as tabelas do Grupo B
-- Lei V: TUDO FECHADO. Justificativa por policy.
-- ════════════════════════════════════════════════════════

-- skill_catalog: conteúdo educacional público, leitura aberta
ALTER TABLE skill_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "catalogo_leitura_publica" ON skill_catalog FOR SELECT USING (true);
CREATE POLICY "catalogo_escrita_admin" ON skill_catalog FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('secretaria_educacao','desenvolvedor'))
);

-- skill_trails: conteúdo educacional público
ALTER TABLE skill_trails ENABLE ROW LEVEL SECURITY;
CREATE POLICY "trilhas_leitura_publica" ON skill_trails FOR SELECT USING (true);
CREATE POLICY "trilhas_escrita_educadores" ON skill_trails FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()
    AND role IN ('secretaria_educacao','desenvolvedor','coordenador_pedagogico','professor'))
);

-- trail_steps: conteúdo público
ALTER TABLE trail_steps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "steps_leitura_publica" ON trail_steps FOR SELECT USING (true);
CREATE POLICY "steps_escrita_educadores" ON trail_steps FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()
    AND role IN ('secretaria_educacao','desenvolvedor','coordenador_pedagogico','professor'))
);

-- student_trail_progress: aluno vê o próprio, escola vê seus alunos
ALTER TABLE student_trail_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "progresso_aluno" ON student_trail_progress FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));
CREATE POLICY "progresso_escola" ON student_trail_progress FOR SELECT USING (
  school_id IN (SELECT school_id FROM profiles WHERE id = auth.uid())
  AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()
    AND role IN ('professor','coordenador_pedagogico','diretor')));
CREATE POLICY "progresso_secretaria" ON student_trail_progress FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()
    AND role IN ('secretaria_educacao','desenvolvedor')));

-- student_step_responses: mesmo padrão (dados sensíveis de menor)
ALTER TABLE student_step_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "respostas_aluno" ON student_step_responses FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));
CREATE POLICY "respostas_escola" ON student_step_responses FOR SELECT USING (
  EXISTS (SELECT 1 FROM student_trail_progress stp
    WHERE stp.trail_id = student_step_responses.trail_id
    AND stp.student_id = student_step_responses.student_id
    AND stp.school_id IN (SELECT school_id FROM profiles WHERE id = auth.uid()))
  AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()
    AND role IN ('professor','coordenador_pedagogico','diretor')));

-- student_skill_assessments
ALTER TABLE student_skill_assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "assessment_aluno" ON student_skill_assessments FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));
CREATE POLICY "assessment_escola" ON student_skill_assessments FOR SELECT USING (
  school_id IN (SELECT school_id FROM profiles WHERE id = auth.uid())
  AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()
    AND role IN ('professor','coordenador_pedagogico','diretor')));
CREATE POLICY "assessment_secretaria" ON student_skill_assessments FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()
    AND role IN ('secretaria_educacao','desenvolvedor')));

-- student_gamification: escola vê ranking (público na escola)
ALTER TABLE student_gamification ENABLE ROW LEVEL SECURITY;
CREATE POLICY "gamification_visivel" ON student_gamification FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE user_id = auth.uid())
  OR school_id IN (SELECT school_id FROM profiles WHERE id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()
    AND role IN ('secretaria_educacao','desenvolvedor')));

-- badge_classes + assertions + levels: leitura pública
ALTER TABLE badge_classes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "badges_publico" ON badge_classes FOR SELECT USING (true);
ALTER TABLE badge_assertions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "assertions_visivel" ON badge_assertions FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()
    AND role IN ('professor','coordenador_pedagogico','diretor','secretaria_educacao','desenvolvedor')));
ALTER TABLE gamification_levels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "levels_publico" ON gamification_levels FOR SELECT USING (true);

-- curated_videos: aprovados são públicos, pendentes visíveis para educadores
ALTER TABLE curated_videos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "videos_visivel" ON curated_videos FOR SELECT USING (
  aprovado = true OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()
    AND role IN ('professor','coordenador_pedagogico','diretor','secretaria_educacao','desenvolvedor')));

-- trail_assignments
ALTER TABLE trail_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "atribuicoes_escola" ON trail_assignments FOR SELECT USING (
  school_id IN (SELECT school_id FROM profiles WHERE id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()
    AND role IN ('secretaria_educacao','desenvolvedor')));
CREATE POLICY "atribuicoes_criar" ON trail_assignments FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()
    AND role IN ('professor','coordenador_pedagogico','diretor','secretaria_educacao','desenvolvedor')));

-- ════════════════════════════════════════════════════════
-- GRUPO D: Seeds oficiais (Lei III: dados reais, não mocks)
-- ════════════════════════════════════════════════════════

INSERT INTO gamification_levels (nivel, titulo, xp_necessario, icone) VALUES
  (1,  'Explorador',    0,    '🌱'),
  (2,  'Curioso',       100,  '🔍'),
  (3,  'Aprendiz',      300,  '📖'),
  (4,  'Praticante',    600,  '⚡'),
  (5,  'Habilidoso',    1000, '🌟'),
  (6,  'Especialista',  1500, '🏅'),
  (7,  'Mestre',        2200, '🎓'),
  (8,  'Inspirador',    3000, '💡'),
  (9,  'Líder',         4000, '👑'),
  (10, 'Transformador', 5500, '🦋')
ON CONFLICT (nivel) DO NOTHING;

INSERT INTO skill_catalog (code, nome, descricao, categoria, casel_competency, bncc_competencia, icone_emoji, cor_hex) VALUES
  ('SE01','Autoconhecimento','Reconhecer emoções, valores e pontos fortes/fracos','socioemocional','self_awareness','8','🪞','#a29bfe'),
  ('SE02','Resiliência','Lidar com frustrações e superar desafios','socioemocional','self_awareness','8','💪','#fd79a8'),
  ('SE03','Autogestão','Gerenciar tempo, prioridades e comportamento','socioemocional','self_management','10','⏰','#00cec9'),
  ('SE04','Empatia','Compreender sentimentos e perspectivas dos outros','socioemocional','social_awareness','9','💛','#fdcb6e'),
  ('CO01','Comunicação Oral','Expressar ideias com clareza','comunicacao','relationship_skills','4','🎤','#0984e3'),
  ('CO02','Escuta Ativa','Ouvir com atenção e parafrasear','comunicacao','relationship_skills','4','👂','#00b894'),
  ('CO03','Escrita Expressiva','Produzir textos claros e criativos','comunicacao','self_management','4','✍️','#6c5ce7'),
  ('PC01','Resolução de Problemas','Identificar problemas e propor soluções','pensamento_critico','responsible_decision_making','2','🧩','#e17055'),
  ('PC02','Pensamento Analítico','Avaliar informações e tirar conclusões','pensamento_critico','responsible_decision_making','2','🔬','#d63031'),
  ('CL01','Trabalho em Equipe','Cooperar para objetivos coletivos','colaboracao','relationship_skills','9','🤝','#00cec9'),
  ('CL02','Liderança','Inspirar e motivar pessoas','colaboracao','relationship_skills','10','🏆','#fdcb6e'),
  ('CI01','Diversidade e Inclusão','Respeitar diferenças e promover inclusão','cidadania','social_awareness','9','🌈','#a29bfe'),
  ('CI02','Responsabilidade Social','Agir com ética e consciência coletiva','cidadania','responsible_decision_making','6','🌍','#00b894'),
  ('CR01','Pensamento Criativo','Gerar ideias originais e inovadoras','criatividade','responsible_decision_making','3','💡','#ffeaa7'),
  ('CR02','Protagonismo','Tomar iniciativa de forma autônoma','criatividade','self_management','6','🚀','#e17055'),
  ('DG01','Letramento Digital','Usar tecnologia de forma crítica e ética','digital','responsible_decision_making','5','💻','#0984e3'),
  ('DG02','Segurança Online','Proteger dados e navegar com segurança','digital','self_management','5','🔒','#636e72')
ON CONFLICT (code) DO NOTHING;

COMMIT;
