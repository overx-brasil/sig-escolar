
-- Migration 1: Tabela bncc_skills + seed
CREATE TABLE IF NOT EXISTS public.bncc_skills (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  education_level TEXT NOT NULL CHECK (education_level IN (
    'Educação Infantil','Ensino Fundamental - Anos Iniciais','Ensino Fundamental - Anos Finais'
  )),
  grade_range TEXT NOT NULL,
  area TEXT NOT NULL,
  component TEXT,
  thematic_unit TEXT,
  knowledge_object TEXT,
  skill_description TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true
);

ALTER TABLE public.bncc_skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read bncc_skills" ON public.bncc_skills FOR SELECT TO authenticated USING (true);
CREATE POLICY "Master roles can manage bncc_skills" ON public.bncc_skills FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

-- Seed Ed. Infantil
INSERT INTO public.bncc_skills (code, education_level, grade_range, area, skill_description) VALUES
('EI03EO01','Educação Infantil','Crianças pequenas (4a-5a11m)','O eu, o outro e o nós','Demonstrar empatia pelos outros, percebendo que as pessoas têm diferentes sentimentos, necessidades e maneiras de pensar e agir'),
('EI03EO02','Educação Infantil','Crianças pequenas (4a-5a11m)','O eu, o outro e o nós','Agir de maneira independente, com confiança em suas capacidades, reconhecendo suas conquistas e limitações'),
('EI03EO04','Educação Infantil','Crianças pequenas (4a-5a11m)','O eu, o outro e o nós','Comunicar suas ideias e sentimentos a pessoas e grupos diversos'),
('EI03CG01','Educação Infantil','Crianças pequenas (4a-5a11m)','Corpo, gestos e movimentos','Criar com o corpo formas diversificadas de expressão de sentimentos, sensações e emoções'),
('EI03CG05','Educação Infantil','Crianças pequenas (4a-5a11m)','Corpo, gestos e movimentos','Coordenar suas habilidades manuais no atendimento adequado a seus interesses e necessidades'),
('EI03TS02','Educação Infantil','Crianças pequenas (4a-5a11m)','Traços, sons, cores e formas','Expressar-se livremente por meio de desenho, pintura, colagem, dobradura e escultura'),
('EI03EF01','Educação Infantil','Crianças pequenas (4a-5a11m)','Escuta, fala, pensamento e imaginação','Expressar ideias, desejos e sentimentos sobre suas vivências, por meio da linguagem oral e escrita'),
('EI03ET01','Educação Infantil','Crianças pequenas (4a-5a11m)','Espaços, tempos, quantidades, relações e transformações','Estabelecer relações de comparação entre objetos, observando suas propriedades'),
('EI03ET07','Educação Infantil','Crianças pequenas (4a-5a11m)','Espaços, tempos, quantidades, relações e transformações','Relacionar números às suas respectivas quantidades e identificar o antes, o depois e o entre')
ON CONFLICT (code) DO NOTHING;

-- Seed Fund. Anos Iniciais
INSERT INTO public.bncc_skills (code, education_level, grade_range, area, component, skill_description) VALUES
('EF01LP01','Ensino Fundamental - Anos Iniciais','1º Ano','Linguagens','Língua Portuguesa','Reconhecer que textos são lidos e escritos da esquerda para a direita e de cima para baixo da página'),
('EF02LP01','Ensino Fundamental - Anos Iniciais','2º Ano','Linguagens','Língua Portuguesa','Utilizar, ao produzir o texto, grafia correta de palavras conhecidas ou com estruturas silábicas já dominadas'),
('EF03LP01','Ensino Fundamental - Anos Iniciais','3º Ano','Linguagens','Língua Portuguesa','Ler e escrever palavras com correspondências regulares contextuais entre grafemas e fonemas'),
('EF01MA01','Ensino Fundamental - Anos Iniciais','1º Ano','Matemática','Matemática','Utilizar números naturais como indicador de quantidade ou de ordem em diferentes situações cotidianas'),
('EF02MA01','Ensino Fundamental - Anos Iniciais','2º Ano','Matemática','Matemática','Comparar e ordenar números naturais até a ordem de centenas pela compreensão de características do sistema de numeração decimal'),
('EF03MA01','Ensino Fundamental - Anos Iniciais','3º Ano','Matemática','Matemática','Ler, escrever e comparar números naturais de até a ordem de unidade de milhar'),
('EF04MA01','Ensino Fundamental - Anos Iniciais','4º Ano','Matemática','Matemática','Ler, escrever e ordenar números naturais até a ordem de dezenas de milhar'),
('EF05MA01','Ensino Fundamental - Anos Iniciais','5º Ano','Matemática','Matemática','Ler, escrever e ordenar números naturais até a ordem das centenas de milhar com compreensão das principais características do sistema de numeração decimal')
ON CONFLICT (code) DO NOTHING;

-- Seed Fund. Anos Finais
INSERT INTO public.bncc_skills (code, education_level, grade_range, area, component, skill_description) VALUES
('EF06MA01','Ensino Fundamental - Anos Finais','6º Ano','Matemática','Matemática','Comparar, ordenar, ler e escrever números naturais e números racionais cuja representação decimal é finita, fazendo uso da reta numérica'),
('EF06LP01','Ensino Fundamental - Anos Finais','6º Ano','Linguagens','Língua Portuguesa','Reconhecer a impossibilidade de uma neutralidade absoluta no relato de fatos e identificar diferentes graus de parcialidade/imparcialidade'),
('EF06CI01','Ensino Fundamental - Anos Finais','6º Ano','Ciências da Natureza','Ciências','Classificar como homogênea ou heterogênea a mistura de dois ou mais materiais'),
('EF06HI01','Ensino Fundamental - Anos Finais','6º Ano','Ciências Humanas','História','Identificar diferentes formas de compreensão da noção de tempo e de periodização dos processos históricos'),
('EF06GE01','Ensino Fundamental - Anos Finais','6º Ano','Ciências Humanas','Geografia','Comparar modificações das paisagens nos lugares de vivência e os usos desses lugares em diferentes tempos')
ON CONFLICT (code) DO NOTHING;

-- Add bncc_skill_ids to lesson_plans for linking to bncc_skills table
ALTER TABLE public.lesson_plans ADD COLUMN IF NOT EXISTS bncc_skill_ids UUID[];
