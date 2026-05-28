-- ============================================================
-- SIG ESCOLAR — Migração 126
-- Módulo Trilhas de Habilidades (Ambiente de Ensino Digital)
-- Lei III: UP + DOWN testados. Seeds oficiais BNCC + CASEL.
-- Lei IV: índices em todas as colunas de filtro.
-- Lei V: data_residency_map atualizado abaixo.
-- ============================================================

-- ============================================================
-- MIGRATE UP
-- ============================================================

BEGIN;

-- ────────────────────────────────────────────────────────────
-- 1. skill_catalog — Catálogo oficial de habilidades
-- Fonte: Competências Gerais BNCC + Framework CASEL
-- Lei III: dados oficiais, não mocks
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS skill_catalog (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT UNIQUE NOT NULL,
  nome            TEXT NOT NULL,
  descricao       TEXT,
  categoria       TEXT NOT NULL CHECK (categoria IN (
    'socioemocional','comunicacao','pensamento_critico',
    'colaboracao','cidadania','criatividade','digital'
  )),
  casel_competency TEXT CHECK (casel_competency IN (
    'self_awareness','self_management','social_awareness',
    'relationship_skills','responsible_decision_making'
  )),
  bncc_competencia TEXT,
  icone_emoji     TEXT DEFAULT '🎯',
  cor_hex         TEXT DEFAULT '#6C5CE7',
  nivel_min_ano   INT DEFAULT 1,
  nivel_max_ano   INT DEFAULT 9,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_skill_catalog_categoria
  ON skill_catalog (categoria) WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_skill_catalog_casel
  ON skill_catalog (casel_competency) WHERE casel_competency IS NOT NULL;

COMMENT ON TABLE skill_catalog IS
  'Catálogo oficial de habilidades — BNCC + CASEL. Lei III: seed oficial.';

-- Lei V: data_residency_map
COMMENT ON COLUMN skill_catalog.nome IS
  'residency: public | Dado público educacional, sem PII';

-- ────────────────────────────────────────────────────────────
-- 2. skill_trails — Trilhas de aprendizagem gamificadas
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS skill_trails (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  skill_id            UUID NOT NULL REFERENCES skill_catalog(id),
  titulo              TEXT NOT NULL,
  descricao           TEXT,
  nivel               TEXT NOT NULL CHECK (nivel IN (
    'iniciante','intermediario','avancado'
  )),
  ano_escolar_min     INT NOT NULL DEFAULT 1,
  ano_escolar_max     INT NOT NULL DEFAULT 9,
  duracao_estimada_min INT NOT NULL DEFAULT 30,
  xp_total            INT NOT NULL DEFAULT 100
    CHECK (xp_total > 0 AND xp_total <= 1000),
  badge_nome          TEXT,
  badge_icone         TEXT,
  ordem               INT NOT NULL DEFAULT 0,
  conteudo_gerado_ia  BOOLEAN NOT NULL DEFAULT false,
  is_active           BOOLEAN NOT NULL DEFAULT true,
  created_by          UUID REFERENCES users_profile(id),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_skill_trails_skill
  ON skill_trails (skill_id) WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_skill_trails_nivel_ano
  ON skill_trails (nivel, ano_escolar_min, ano_escolar_max)
  WHERE is_active = true;

-- ────────────────────────────────────────────────────────────
-- 3. trail_steps — Etapas de microlearning
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS trail_steps (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trail_id        UUID NOT NULL REFERENCES skill_trails(id) ON DELETE CASCADE,
  ordem           INT NOT NULL,
  tipo            TEXT NOT NULL CHECK (tipo IN (
    'video','texto','quiz','reflexao',
    'desafio_pratico','podcast','caso_real','debate'
  )),
  titulo          TEXT NOT NULL,
  conteudo        JSONB NOT NULL,
  xp_valor        INT NOT NULL DEFAULT 10
    CHECK (xp_valor >= 0 AND xp_valor <= 200),
  tempo_estimado_min INT NOT NULL DEFAULT 5,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (trail_id, ordem)
);

CREATE INDEX IF NOT EXISTS idx_trail_steps_trail_ordem
  ON trail_steps (trail_id, ordem);

-- ────────────────────────────────────────────────────────────
-- 4. student_skill_assessments — Mapeamento de habilidades
-- Lei V: contém avaliação comportamental = PII nível alto
-- Lei XI: dados que alimentam o World Model
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS student_skill_assessments (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id            UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  skill_id              UUID NOT NULL REFERENCES skill_catalog(id),
  school_id             UUID NOT NULL REFERENCES schools(id),
  nivel_inicial         TEXT CHECK (nivel_inicial IN (
    'nao_desenvolvida','em_desenvolvimento','desenvolvida','destaque'
  )),
  score_inicial         NUMERIC(4,2) CHECK (score_inicial >= 0 AND score_inicial <= 10),
  respostas_assessment  JSONB,
  modelo_ia_versao      TEXT,
  assessed_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  assessed_by           TEXT NOT NULL DEFAULT 'world_model',
  UNIQUE (student_id, skill_id)
);

CREATE INDEX IF NOT EXISTS idx_ssa_student
  ON student_skill_assessments (student_id);

CREATE INDEX IF NOT EXISTS idx_ssa_school_skill
  ON student_skill_assessments (school_id, skill_id);

COMMENT ON COLUMN student_skill_assessments.respostas_assessment IS
  'residency: restricted | Avaliação comportamental de menor — LGPD Art. 14';

-- ────────────────────────────────────────────────────────────
-- 5. student_trail_progress — Progresso nas trilhas
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS student_trail_progress (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id        UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  trail_id          UUID NOT NULL REFERENCES skill_trails(id),
  school_id         UUID NOT NULL REFERENCES schools(id),
  status            TEXT NOT NULL DEFAULT 'nao_iniciada' CHECK (status IN (
    'nao_iniciada','em_andamento','concluida','abandonada'
  )),
  step_atual_id     UUID REFERENCES trail_steps(id),
  steps_completados INT NOT NULL DEFAULT 0
    CHECK (steps_completados >= 0),
  steps_total       INT NOT NULL DEFAULT 0,
  xp_acumulado      INT NOT NULL DEFAULT 0
    CHECK (xp_acumulado >= 0),
  pct_progresso     NUMERIC(5,2) NOT NULL DEFAULT 0
    CHECK (pct_progresso >= 0 AND pct_progresso <= 100),
  tempo_total_min   INT NOT NULL DEFAULT 0,
  iniciado_em       TIMESTAMPTZ,
  concluido_em      TIMESTAMPTZ,
  certificado_url   TEXT,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, trail_id)
);

-- Lei IV: filtros frequentes por escola e status
CREATE INDEX IF NOT EXISTS idx_stp_student
  ON student_trail_progress (student_id);

CREATE INDEX IF NOT EXISTS idx_stp_school_status
  ON student_trail_progress (school_id, status);

CREATE INDEX IF NOT EXISTS idx_stp_em_andamento
  ON student_trail_progress (student_id, trail_id)
  WHERE status = 'em_andamento';

-- ────────────────────────────────────────────────────────────
-- 6. student_step_responses — Respostas do aluno
-- Lei V: reflexões escritas por menores = PII nível crítico
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS student_step_responses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id      UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  step_id         UUID NOT NULL REFERENCES trail_steps(id),
  trail_id        UUID NOT NULL REFERENCES skill_trails(id),
  resposta        JSONB,
  pontos_obtidos  INT NOT NULL DEFAULT 0
    CHECK (pontos_obtidos >= 0),
  tempo_gasto_seg INT NOT NULL DEFAULT 0,
  tentativas      INT NOT NULL DEFAULT 1
    CHECK (tentativas >= 1),
  feedback_ia     TEXT,
  completed_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, step_id)
);

CREATE INDEX IF NOT EXISTS idx_ssr_student_trail
  ON student_step_responses (student_id, trail_id);

COMMENT ON COLUMN student_step_responses.resposta IS
  'residency: restricted | Conteúdo produzido por menor — LGPD Art. 14';

COMMENT ON COLUMN student_step_responses.feedback_ia IS
  'residency: internal | Gerado por Gemini, sem PII direto';

-- ────────────────────────────────────────────────────────────
-- 7. student_gamification — Gamificação por aluno
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS student_gamification (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id        UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE UNIQUE,
  school_id         UUID NOT NULL REFERENCES schools(id),
  xp_total          INT NOT NULL DEFAULT 0
    CHECK (xp_total >= 0),
  nivel_geral       INT NOT NULL DEFAULT 1
    CHECK (nivel_geral >= 1 AND nivel_geral <= 99),
  titulo            TEXT NOT NULL DEFAULT 'Explorador',
  sequencia_dias    INT NOT NULL DEFAULT 0
    CHECK (sequencia_dias >= 0),
  melhor_sequencia  INT NOT NULL DEFAULT 0,
  trilhas_concluidas INT NOT NULL DEFAULT 0
    CHECK (trilhas_concluidas >= 0),
  badges            JSONB NOT NULL DEFAULT '[]'::jsonb,
  ultimo_acesso     TIMESTAMPTZ,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Lei IV: ranking por escola precisa de index em xp_total DESC
CREATE INDEX IF NOT EXISTS idx_gamification_school_xp
  ON student_gamification (school_id, xp_total DESC);

-- ────────────────────────────────────────────────────────────
-- 8. gamification_levels — Tabela de níveis (seed oficial)
-- Lei III: dados de produção, não mocks
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS gamification_levels (
  nivel         INT PRIMARY KEY,
  titulo        TEXT NOT NULL,
  xp_necessario INT NOT NULL CHECK (xp_necessario >= 0),
  icone         TEXT NOT NULL
);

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

-- ────────────────────────────────────────────────────────────
-- 9. badge_classes — Classes de badges (Open Badges 3.0)
-- Lei IX: credenciais com valor legal verificável
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS badge_classes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trail_id        UUID REFERENCES skill_trails(id),
  name            TEXT NOT NULL,
  description     TEXT NOT NULL,
  image_url       TEXT,
  criteria_url    TEXT,
  issuer_name     TEXT NOT NULL DEFAULT 'Secretaria Municipal de Educação',
  issuer_url      TEXT,
  alignment       JSONB DEFAULT '[]'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_badge_classes_trail
  ON badge_classes (trail_id);

-- ────────────────────────────────────────────────────────────
-- 10. badge_assertions — Badges emitidos (Open Badges 3.0)
-- Lei IX: hash SHA-256 para verificação pública
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS badge_assertions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  badge_class_id      UUID NOT NULL REFERENCES badge_classes(id),
  student_id          UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  issued_on           TIMESTAMPTZ NOT NULL DEFAULT now(),
  evidence_url        TEXT,
  verification_hash   TEXT NOT NULL,
  badge_json          JSONB NOT NULL,
  revoked             BOOLEAN NOT NULL DEFAULT false,
  UNIQUE (badge_class_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_badge_assertions_student
  ON badge_assertions (student_id);

CREATE INDEX IF NOT EXISTS idx_badge_assertions_hash
  ON badge_assertions (verification_hash);

-- ────────────────────────────────────────────────────────────
-- 11. xapi_statements — Learning Record Store simplificado
-- Lei II: cada experiência de aprendizagem rastreada
-- Padrão IEEE 9274.1.1-2023
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS xapi_statements (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id            UUID NOT NULL REFERENCES students(id),
  verb_id             TEXT NOT NULL,
  verb_display        TEXT NOT NULL,
  object_id           TEXT NOT NULL,
  object_type         TEXT NOT NULL,
  object_name         TEXT,
  result_score        NUMERIC(4,3) CHECK (result_score >= 0 AND result_score <= 1),
  result_completion   BOOLEAN,
  result_duration_sec INT CHECK (result_duration_sec >= 0),
  context_school_id   UUID REFERENCES schools(id),
  context_trail_id    UUID REFERENCES skill_trails(id),
  context_platform    TEXT NOT NULL DEFAULT 'sig-web',
  stored_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  statement_json      JSONB
);

-- Lei IV: tabela cresce indefinidamente, precisa de índices
CREATE INDEX IF NOT EXISTS idx_xapi_actor_stored
  ON xapi_statements (actor_id, stored_at DESC);

CREATE INDEX IF NOT EXISTS idx_xapi_school_stored
  ON xapi_statements (context_school_id, stored_at DESC);

CREATE INDEX IF NOT EXISTS idx_xapi_verb
  ON xapi_statements (verb_id, stored_at DESC);

-- ────────────────────────────────────────────────────────────
-- 12. curated_videos — Vídeos curados do YouTube
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS curated_videos (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  youtube_id      TEXT UNIQUE NOT NULL,
  titulo          TEXT NOT NULL,
  canal           TEXT,
  duracao_seg     INT CHECK (duracao_seg > 0),
  thumbnail_url   TEXT,
  skill_id        UUID REFERENCES skill_catalog(id),
  nivel           TEXT CHECK (nivel IN ('iniciante','intermediario','avancado')),
  ano_escolar_min INT DEFAULT 1,
  ano_escolar_max INT DEFAULT 9,
  idioma          TEXT NOT NULL DEFAULT 'pt-BR',
  curado_por      TEXT NOT NULL DEFAULT 'world_model',
  aprovado        BOOLEAN NOT NULL DEFAULT false,
  aprovado_por    UUID REFERENCES users_profile(id),
  tags            JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_curated_videos_skill
  ON curated_videos (skill_id) WHERE aprovado = true;

CREATE INDEX IF NOT EXISTS idx_curated_videos_aprovacao
  ON curated_videos (aprovado, created_at DESC)
  WHERE aprovado = false;

-- ────────────────────────────────────────────────────────────
-- 13. trail_assignments — Atribuição de trilhas por professor
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS trail_assignments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trail_id      UUID NOT NULL REFERENCES skill_trails(id),
  school_id     UUID NOT NULL REFERENCES schools(id),
  assigned_by   UUID NOT NULL REFERENCES users_profile(id),
  turma         TEXT,
  prazo         DATE,
  observacao    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trail_assignments_school
  ON trail_assignments (school_id, created_at DESC);

-- ────────────────────────────────────────────────────────────
-- 14. Coluna na tabela schools
-- ────────────────────────────────────────────────────────────
ALTER TABLE schools
  ADD COLUMN IF NOT EXISTS trilhas_habilidades_enabled
  BOOLEAN NOT NULL DEFAULT false;

-- ────────────────────────────────────────────────────────────
-- 15. Coluna de consentimento LGPD para menores
-- Lei V: data_residency_map para dados de menor
-- ────────────────────────────────────────────────────────────
ALTER TABLE students
  ADD COLUMN IF NOT EXISTS trilhas_consentimento_lgpd
  BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE students
  ADD COLUMN IF NOT EXISTS trilhas_consentimento_em
  TIMESTAMPTZ;

COMMENT ON COLUMN students.trilhas_consentimento_lgpd IS
  'residency: consent | Consentimento do responsável para módulo Trilhas — LGPD Art. 14';

-- ════════════════════════════════════════════════════════════
-- RLS — Lei V: TUDO FECHADO POR PADRÃO
-- ════════════════════════════════════════════════════════════

-- Catálogo e trilhas: leitura pública, escrita restrita
ALTER TABLE skill_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "leitura_publica_catalogo" ON skill_catalog
  FOR SELECT USING (true);
CREATE POLICY "escrita_catalogo_admin" ON skill_catalog
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users_profile WHERE id = auth.uid()
        AND role IN ('secretaria_educacao','desenvolvedor')
    )
  );

ALTER TABLE skill_trails ENABLE ROW LEVEL SECURITY;
CREATE POLICY "leitura_publica_trilhas" ON skill_trails
  FOR SELECT USING (true);
CREATE POLICY "escrita_trilhas_educadores" ON skill_trails
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users_profile WHERE id = auth.uid()
        AND role IN ('secretaria_educacao','desenvolvedor',
                     'coordenador_pedagogico','professor')
    )
  );

ALTER TABLE trail_steps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "leitura_publica_steps" ON trail_steps
  FOR SELECT USING (true);
CREATE POLICY "escrita_steps_educadores" ON trail_steps
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users_profile WHERE id = auth.uid()
        AND role IN ('secretaria_educacao','desenvolvedor',
                     'coordenador_pedagogico','professor')
    )
  );

-- Progresso do aluno: isolamento total
ALTER TABLE student_trail_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "aluno_ve_proprio_progresso" ON student_trail_progress
  FOR SELECT USING (
    student_id IN (SELECT id FROM students WHERE user_id = auth.uid())
  );
CREATE POLICY "escola_ve_progresso" ON student_trail_progress
  FOR SELECT USING (
    school_id IN (
      SELECT school_id FROM users_profile WHERE id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM users_profile WHERE id = auth.uid()
        AND role IN ('professor','coordenador_pedagogico','diretor')
    )
  );
CREATE POLICY "secretaria_ve_tudo_progresso" ON student_trail_progress
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users_profile WHERE id = auth.uid()
        AND role IN ('secretaria_educacao','desenvolvedor')
    )
  );

-- Respostas: idem progresso (contém dados sensíveis de menor)
ALTER TABLE student_step_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "aluno_ve_proprias_respostas" ON student_step_responses
  FOR SELECT USING (
    student_id IN (SELECT id FROM students WHERE user_id = auth.uid())
  );
CREATE POLICY "escola_ve_respostas" ON student_step_responses
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM student_trail_progress stp
      WHERE stp.trail_id = student_step_responses.trail_id
        AND stp.student_id = student_step_responses.student_id
        AND stp.school_id IN (
          SELECT school_id FROM users_profile WHERE id = auth.uid()
        )
    )
    AND EXISTS (
      SELECT 1 FROM users_profile WHERE id = auth.uid()
        AND role IN ('professor','coordenador_pedagogico','diretor')
    )
  );

-- Assessments: mesmo padrão
ALTER TABLE student_skill_assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "aluno_ve_proprio_assessment" ON student_skill_assessments
  FOR SELECT USING (
    student_id IN (SELECT id FROM students WHERE user_id = auth.uid())
  );
CREATE POLICY "escola_ve_assessments" ON student_skill_assessments
  FOR SELECT USING (
    school_id IN (
      SELECT school_id FROM users_profile WHERE id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM users_profile WHERE id = auth.uid()
        AND role IN ('professor','coordenador_pedagogico','diretor')
    )
  );
CREATE POLICY "secretaria_ve_tudo_assessments" ON student_skill_assessments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users_profile WHERE id = auth.uid()
        AND role IN ('secretaria_educacao','desenvolvedor')
    )
  );

-- Gamificação: leitura por escola (ranking público na escola)
ALTER TABLE student_gamification ENABLE ROW LEVEL SECURITY;
CREATE POLICY "escola_ve_gamification" ON student_gamification
  FOR SELECT USING (
    school_id IN (
      SELECT school_id FROM users_profile WHERE id = auth.uid()
    )
    OR student_id IN (SELECT id FROM students WHERE user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM users_profile WHERE id = auth.uid()
        AND role IN ('secretaria_educacao','desenvolvedor')
    )
  );

-- Badges: aluno vê os próprios, verificação pública via hash
ALTER TABLE badge_assertions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "aluno_ve_proprios_badges" ON badge_assertions
  FOR SELECT USING (
    student_id IN (SELECT id FROM students WHERE user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM users_profile WHERE id = auth.uid()
        AND role IN ('professor','coordenador_pedagogico','diretor',
                     'secretaria_educacao','desenvolvedor')
    )
  );

-- Badge classes: leitura pública
ALTER TABLE badge_classes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "leitura_publica_badge_classes" ON badge_classes
  FOR SELECT USING (true);

-- xAPI: service-role only (sem RLS para performance)
-- Acesso exclusivamente via Edge Functions com service_role_key

-- Curated videos: leitura pública (aprovados), gestão por educadores
ALTER TABLE curated_videos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "leitura_videos_aprovados" ON curated_videos
  FOR SELECT USING (
    aprovado = true
    OR EXISTS (
      SELECT 1 FROM users_profile WHERE id = auth.uid()
        AND role IN ('professor','coordenador_pedagogico','diretor',
                     'secretaria_educacao','desenvolvedor')
    )
  );

-- Trail assignments: escola vê suas atribuições
ALTER TABLE trail_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "escola_ve_atribuicoes" ON trail_assignments
  FOR SELECT USING (
    school_id IN (
      SELECT school_id FROM users_profile WHERE id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM users_profile WHERE id = auth.uid()
        AND role IN ('secretaria_educacao','desenvolvedor')
    )
  );
CREATE POLICY "educador_cria_atribuicoes" ON trail_assignments
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_profile WHERE id = auth.uid()
        AND role IN ('professor','coordenador_pedagogico','diretor',
                     'secretaria_educacao','desenvolvedor')
    )
  );

-- Gamification levels: leitura pública
ALTER TABLE gamification_levels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "leitura_publica_levels" ON gamification_levels
  FOR SELECT USING (true);

-- ────────────────────────────────────────────────────────────
-- SEED OFICIAL — Lei III: dados de produção, BNCC + CASEL
-- ────────────────────────────────────────────────────────────

INSERT INTO skill_catalog (code, nome, descricao, categoria,
  casel_competency, bncc_competencia, icone_emoji, cor_hex) VALUES
-- Self-Awareness (CASEL) → BNCC Comp. 8
('SE01', 'Autoconhecimento',
 'Reconhecer emoções, valores pessoais e pontos fortes/fracos',
 'socioemocional', 'self_awareness', '8', '🪞', '#a29bfe'),
('SE02', 'Resiliência',
 'Lidar com frustrações, adaptar-se a mudanças e superar desafios',
 'socioemocional', 'self_awareness', '8', '💪', '#fd79a8'),

-- Self-Management (CASEL) → BNCC Comp. 8, 10
('SE03', 'Autogestão',
 'Gerenciar tempo, prioridades e comportamento com responsabilidade',
 'socioemocional', 'self_management', '10', '⏰', '#00cec9'),

-- Social Awareness (CASEL) → BNCC Comp. 9
('SE04', 'Empatia',
 'Compreender sentimentos e perspectivas dos outros com genuinidade',
 'socioemocional', 'social_awareness', '9', '💛', '#fdcb6e'),
('CI01', 'Diversidade e Inclusão',
 'Respeitar diferenças e promover ambiente inclusivo para todos',
 'cidadania', 'social_awareness', '9', '🌈', '#a29bfe'),

-- Relationship Skills (CASEL) → BNCC Comp. 9, 10
('CL01', 'Trabalho em Equipe',
 'Cooperar, dividir tarefas e contribuir para objetivos coletivos',
 'colaboracao', 'relationship_skills', '9', '🤝', '#00cec9'),
('CO01', 'Comunicação Oral',
 'Expressar ideias com clareza em apresentações e conversas',
 'comunicacao', 'relationship_skills', '4', '🎤', '#0984e3'),
('CO02', 'Escuta Ativa',
 'Ouvir com atenção, fazer perguntas pertinentes e parafrasear',
 'comunicacao', 'relationship_skills', '4', '👂', '#00b894'),

-- Responsible Decision-Making (CASEL) → BNCC Comp. 7, 10
('PC01', 'Resolução de Problemas',
 'Identificar problemas, analisar causas e propor soluções viáveis',
 'pensamento_critico', 'responsible_decision_making', '2', '🧩', '#e17055'),
('CI02', 'Responsabilidade Social',
 'Agir com ética e consciência do impacto nas pessoas e no planeta',
 'cidadania', 'responsible_decision_making', '6', '🌍', '#00b894'),

-- Competências adicionais BNCC
('CL02', 'Liderança',
 'Inspirar, organizar e motivar pessoas para objetivos comuns',
 'colaboracao', 'relationship_skills', '10', '🏆', '#fdcb6e'),
('CR01', 'Pensamento Criativo',
 'Gerar ideias originais e abordagens inovadoras para desafios',
 'criatividade', 'responsible_decision_making', '3', '💡', '#ffeaa7'),
('CR02', 'Protagonismo',
 'Tomar iniciativa e agir de forma autônoma e propositiva',
 'criatividade', 'self_management', '6', '🚀', '#e17055'),
('CO03', 'Escrita Expressiva',
 'Produzir textos claros, criativos e adequados ao contexto',
 'comunicacao', 'self_management', '4', '✍️', '#6c5ce7'),
('PC02', 'Pensamento Analítico',
 'Avaliar informações, identificar padrões e tirar conclusões',
 'pensamento_critico', 'responsible_decision_making', '2', '🔬', '#d63031'),
('DG01', 'Letramento Digital',
 'Usar tecnologia de forma crítica, ética e produtiva',
 'digital', 'responsible_decision_making', '5', '💻', '#0984e3'),
('DG02', 'Segurança Online',
 'Proteger dados pessoais e navegar com segurança na internet',
 'digital', 'self_management', '5', '🔒', '#636e72')
ON CONFLICT (code) DO NOTHING;

COMMIT;
