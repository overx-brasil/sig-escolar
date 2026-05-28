-- AI Agent Conversations
CREATE TABLE public.ai_agent_conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  user_role TEXT NOT NULL,
  user_school_id UUID REFERENCES public.schools(id),
  title TEXT,
  messages JSONB DEFAULT '[]',
  tokens_used INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ai_agent_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own conversations" ON public.ai_agent_conversations
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Users can insert own conversations" ON public.ai_agent_conversations
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own conversations" ON public.ai_agent_conversations
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete own conversations" ON public.ai_agent_conversations
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- AI Agent Quick Questions
CREATE TABLE public.ai_agent_quick_questions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  role TEXT NOT NULL,
  category TEXT NOT NULL,
  question_text TEXT NOT NULL,
  question_icon TEXT,
  description TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true
);

ALTER TABLE public.ai_agent_quick_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view quick questions" ON public.ai_agent_quick_questions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage quick questions" ON public.ai_agent_quick_questions
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- AI Agent Usage Log
CREATE TABLE public.ai_agent_usage_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id),
  user_role TEXT,
  user_school_id UUID,
  question TEXT,
  question_type TEXT CHECK (question_type IN ('predefinida', 'livre')),
  data_tables_accessed TEXT[],
  records_returned INTEGER,
  tokens_input INTEGER,
  tokens_output INTEGER,
  response_time_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ai_agent_usage_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can insert usage log" ON public.ai_agent_usage_log
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Secretaria can view usage log" ON public.ai_agent_usage_log
  FOR SELECT TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao');

-- AI Agent Feedback
CREATE TABLE public.ai_agent_feedback (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID REFERENCES public.ai_agent_conversations(id) ON DELETE CASCADE,
  message_index INTEGER,
  rating TEXT CHECK (rating IN ('positivo', 'negativo')),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ai_agent_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can insert feedback" ON public.ai_agent_feedback
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Secretaria can view feedback" ON public.ai_agent_feedback
  FOR SELECT TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao');

-- Seed Quick Questions
INSERT INTO public.ai_agent_quick_questions (role, category, question_text, question_icon, description, sort_order) VALUES
('secretaria_educacao', 'Visão Geral', 'Qual o panorama geral da rede hoje?', '📊', 'Total de alunos, escolas, professores, frequência', 1),
('secretaria_educacao', 'Visão Geral', 'Quais escolas estão com frequência abaixo de 75%?', '⚠️', 'Escolas com frequência crítica', 2),
('secretaria_educacao', 'Visão Geral', 'Compare o desempenho das escolas neste bimestre', '📈', 'Ranking por média de notas e frequência', 3),
('secretaria_educacao', 'Evasão', 'Qual a taxa de evasão por escola e por etapa?', '📉', 'Comparativo entre escolas e níveis de ensino', 4),
('secretaria_educacao', 'Evasão', 'Quantos casos de busca ativa estão abertos?', '🔍', 'Status de todos os casos ativos na rede', 5),
('secretaria_educacao', 'Financeiro', 'Qual o percentual de execução dos programas?', '💰', 'Execução por escola e programa', 6),
('secretaria_educacao', 'Professores', 'Quais turmas estão sem professor em alguma disciplina?', '🚨', 'Defasagem de alocação', 7),
('secretaria_educacao', 'Sustentabilidade', 'Qual o score ESG da rede?', '🌍', 'Métricas ambientais, sociais e de governança', 8),
('secretaria_educacao', 'Merenda', 'Quais escolas estão com estoque abaixo do mínimo?', '🍽️', 'Alertas de estoque por escola', 9),
('secretaria_educacao', 'Fardamento', 'Quantos alunos ainda não receberam fardamento?', '👕', 'Pendências de distribuição', 10),
('diretor', 'Visão Geral', 'Como está minha escola hoje?', '🏫', 'Resumo: alunos, frequência, pendências', 1),
('diretor', 'Visão Geral', 'Quais professores não lançaram frequência esta semana?', '⚠️', 'Lista com nome, turma e dias pendentes', 2),
('diretor', 'Frequência', 'Qual a frequência por turma neste mês?', '✅', 'Tabela com % de frequência por turma', 3),
('diretor', 'Frequência', 'Quais alunos têm mais faltas este mês?', '🔴', 'Top 15 alunos com mais faltas', 4),
('diretor', 'Desempenho', 'Qual o rendimento das turmas no último bimestre?', '📊', 'Média de notas por turma e disciplina', 5),
('diretor', 'Desempenho', 'Quais alunos estão abaixo da média em 3+ disciplinas?', '📉', 'Alunos em risco acadêmico', 6),
('diretor', 'Busca Ativa', 'Quantos alunos estão em busca ativa na minha escola?', '🔍', 'Status de cada caso', 7),
('diretor', 'Financeiro', 'Qual o saldo disponível dos programas da escola?', '💰', 'PDDE, PNAE, PNATE com saldo', 8),
('diretor', 'Merenda', 'Qual o estoque de merenda da minha escola?', '🍽️', 'Produtos com quantidade e alertas', 9),
('diretor', 'Merenda', 'Sugira cardápio para esta semana com o estoque disponível', '🌿', 'Cardápio otimizado', 10),
('diretor', 'Fardamento', 'Quais alunos não receberam fardamento na minha escola?', '👕', 'Lista de alunos pendentes', 11),
('secretario_escolar', 'Pendências', 'Quais são minhas pendências hoje?', '📋', 'Matrículas, documentos, dados incompletos', 1),
('secretario_escolar', 'Pendências', 'Quantas matrículas estão pendentes?', '📝', 'Solicitações aguardando', 2),
('secretario_escolar', 'Pendências', 'Quais alunos têm dados cadastrais incompletos?', '⚠️', 'Campos obrigatórios em branco', 3),
('secretario_escolar', 'Vagas', 'Quantas vagas estão disponíveis por série e turno?', '🎓', 'Saldo de vagas por turma', 4),
('secretario_escolar', 'Vagas', 'Quantas pré-matrículas estão na fila?', '👥', 'Solicitações pendentes', 5),
('secretario_escolar', 'Frequência', 'Quantos professores lançaram frequência hoje?', '✅', 'Controle de lançamento', 6),
('professor', 'Minhas Turmas', 'Como estão minhas turmas hoje?', '📚', 'Resumo: aulas, frequência pendente', 1),
('professor', 'Minhas Turmas', 'Quais alunos estão com frequência abaixo de 75%?', '🔴', 'Alunos infrequentes nas suas turmas', 2),
('professor', 'Notas', 'Qual o rendimento da turma no último bimestre?', '📊', 'Média por disciplina', 3),
('professor', 'Notas', 'Quais alunos precisam de recuperação?', '📉', 'Alunos com nota abaixo do mínimo', 4),
('professor', 'Planejamento', 'Sugira habilidades BNCC para trabalhar frações no 4º ano', '📓', 'Sugestão de planejamento', 5),
('professor', 'Frequência', 'Qual o percentual de frequência das minhas turmas?', '✅', 'Frequência consolidada por turma', 6),
('pais', 'Meu Filho', 'Como meu filho está indo na escola?', '🎓', 'Resumo: notas, frequência', 1),
('pais', 'Meu Filho', 'Quais as notas do último bimestre?', '📊', 'Notas por disciplina', 2),
('pais', 'Meu Filho', 'Quantas faltas meu filho teve este mês?', '✅', 'Faltas com datas', 3),
('pais', 'Merenda', 'Qual o cardápio da merenda desta semana?', '🍽️', 'Cardápio de segunda a sexta', 4),
('pais', 'Escola', 'Qual o horário das aulas do meu filho?', '🕐', 'Grade de horários', 5),
('pais', 'Escola', 'Há algum comunicado novo da escola?', '🔔', 'Últimos comunicados', 6);