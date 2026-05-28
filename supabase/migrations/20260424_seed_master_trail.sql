-- ============================================================
-- SIG ESCOLAR — Seed: Trilha Master de Exemplo
-- Módulo Trilhas de Habilidades
-- Trilha: Liderança e Protagonismo Digital
-- ============================================================

BEGIN;

-- 1. Criar a Trilha
INSERT INTO skill_trails (
  id, skill_id, titulo, descricao, nivel, ano_escolar_min, 
  ano_escolar_max, duracao_estimada_min, xp_total, 
  badge_nome, badge_icone, ordem, conteudo_gerado_ia
) 
SELECT 
  '7c569e23-8c43-4e4b-9e4a-5c5f5e5d5c5b'::UUID,
  id,
  'Liderança e Protagonismo Digital',
  'Desenvolva as habilidades necessárias para liderar projetos na sua escola e dominar as ferramentas digitais de forma ética e criativa.',
  'intermediario',
  6, 9, 120, 500,
  'Líder do Futuro', '🏆', 1, false
FROM skill_catalog WHERE code = 'CL02'
ON CONFLICT (id) DO NOTHING;

-- 2. Criar os Steps
INSERT INTO trail_steps (id, trail_id, ordem, tipo, titulo, conteudo, xp_valor, tempo_estimado_min) VALUES
-- Step 1: Video
(
  'a1b1c1d1-e1f1-4a1b-9c1d-e1f1a1b1c1d1'::UUID,
  '7c569e23-8c43-4e4b-9e4a-5c5f5e5d5c5b'::UUID,
  1, 'video', 'O Despertar do Protagonista',
  '{
    "video_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "descricao": "Neste vídeo, exploramos como pequenos atos de liderança podem mudar o ambiente escolar.",
    "thumbnail": "https://img.youtube.com/vi/dQw4w9WgXcQ/0.jpg"
  }'::JSONB,
  50, 10
),
-- Step 2: Texto
(
  'a2b2c2d2-e2f2-4a2b-9c2d-e2f2a2b2c2d2'::UUID,
  '7c569e23-8c43-4e4b-9e4a-5c5f5e5d5c5b'::UUID,
  2, 'texto', 'A Jornada do Herói na Escola',
  '{
    "texto": "Liderança não é sobre dar ordens, é sobre servir e inspirar. Na escola, isso se traduz em identificar problemas e propor soluções colaborativas. Você é o herói da sua própria jornada de aprendizagem.",
    "leitura_minutos": 5
  }'::JSONB,
  50, 5
),
-- Step 3: Reflexao
(
  'a3b3c3d3-e3f3-4a3b-9c3d-e3f3a3b3c3d3'::UUID,
  '7c569e23-8c43-4e4b-9e4a-5c5f5e5d5c5b'::UUID,
  3, 'reflexao', 'Sua Visão de Futuro',
  '{
    "pergunta": "Se você pudesse mudar uma única coisa na sua escola hoje usando tecnologia, o que seria e por quê?",
    "min_caracteres": 50
  }'::JSONB,
  100, 15
),
-- Step 4: Quiz
(
  'a4b4c4d4-e4f4-4a4b-9c4d-e4f4a4b4c4d4'::UUID,
  '7c569e23-8c43-4e4b-9e4a-5c5f5e5d5c5b'::UUID,
  4, 'quiz', 'Desafios do Líder Digital',
  '{
    "perguntas": [
      {
        "enunciado": "Qual a principal característica de uma liderança empática?",
        "alternativas": [
          "Falar mais alto que os outros",
          "Ouvir ativamente e considerar as perspectivas do grupo",
          "Tomar todas as decisões sozinho",
          "Premiar apenas os melhores amigos"
        ],
        "correta_idx": 1
      },
      {
        "enunciado": "Como agir diante de um conflito digital no grupo de estudos?",
        "alternativas": [
          "Ignorar e esperar passar",
          "Atacar quem começou a discussão",
          "Mediar a conversa com foco na solução e no respeito",
          "Sair do grupo sem falar nada"
        ],
        "correta_idx": 2
      }
    ]
  }'::JSONB,
  100, 10
),
-- Step 5: Desafio Pratico
(
  'a5b5c5d5-e5f5-4a5b-9c5d-e5f5a5b5c5b5'::UUID,
  '7c569e23-8c43-4e4b-9e4a-5c5f5e5d5c5b'::UUID,
  5, 'desafio_pratico', 'Missão: Clube de Estudos',
  '{
    "instrucoes": "Crie um pequeno grupo de estudos (pode ser no WhatsApp ou presencial) focado em uma disciplina que você domina. Documente a primeira reunião e o objetivo do grupo.",
    "entregavel": "Descrição da ação e evidência (link ou foto)."
  }'::JSONB,
  200, 60
)
ON CONFLICT (id) DO NOTHING;

-- 3. Criar a Badge Class associada
INSERT INTO badge_classes (
  id, trail_id, name, description, image_url, criteria_url, alignment
) VALUES (
  'b1a1d1g1-e1e1-4a1b-9c1d-e1f1a1b1c1d1'::UUID,
  '7c569e23-8c43-4e4b-9e4a-5c5f5e5d5c5b'::UUID,
  'Líder do Futuro',
  'Concedido a alunos que completaram a trilha de Liderança e Protagonismo Digital, demonstrando iniciativa e visão estratégica.',
  'https://sig.edu.br/assets/badges/lider-futuro.png',
  'https://sig.edu.br/trilha/7c569e23-8c43-4e4b-9e4a-5c5f5e5d5c5b/criteria',
  '[{"targetName": "BNCC Competência 10 - Responsabilidade e Cidadania", "targetUrl": "http://basenacionalcomum.mec.gov.br/"}]'::JSONB
)
ON CONFLICT (id) DO NOTHING;

COMMIT;
