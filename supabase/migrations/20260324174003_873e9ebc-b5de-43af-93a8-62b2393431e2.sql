
-- ═══ CIEB AXES (3 eixos) ═══
CREATE TABLE IF NOT EXISTS public.cieb_axes (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  competencies JSONB DEFAULT '[]'
);

ALTER TABLE public.cieb_axes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cieb_axes_select" ON public.cieb_axes FOR SELECT TO authenticated USING (true);
CREATE POLICY "cieb_axes_insert" ON public.cieb_axes FOR INSERT TO authenticated WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));
CREATE POLICY "cieb_axes_update" ON public.cieb_axes FOR UPDATE TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));
CREATE POLICY "cieb_axes_delete" ON public.cieb_axes FOR DELETE TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

INSERT INTO public.cieb_axes (code, name, description, competencies) VALUES
('CD', 'Cultura Digital', 'Compreende as relações humanas mediadas por tecnologias e comunicações digitais. Trabalha letramento digital, cidadania digital e a relação entre tecnologia e sociedade.', '[{"code":"CDEM01","description":"Propor ações criativas que contribuam para a transformação da sociedade, analisando e utilizando as tecnologias de forma crítica, considerando os diferentes tipos de mídia e as relações humanas mediadas por elas."},{"code":"CDEM02","description":"Analisar a relação tecnologia e sociedade, avaliando suas potencialidades e riscos, considerando a ética, a sustentabilidade e o empreendedorismo, a fim de atuar no mundo de forma responsável."}]'::JSONB),
('TD', 'Tecnologia Digital', 'Conjunto de conhecimentos relacionados ao funcionamento dos computadores, suas tecnologias, redes e internet. Inclui hardware, software, representação de dados e comunicação em redes.', '[{"code":"TDEM01","description":"Compreender as bases das tecnologias digitais atuais, como hardware, software, redes e representação de dados, refletindo sobre as tendências tecnológicas e seus impactos na sociedade."},{"code":"TDEM02","description":"Utilizar de forma segura, propositiva e intencional as ferramentas tecnológicas digitais para se expressar em ambientes físicos ou digitais."}]'::JSONB),
('PC', 'Pensamento Computacional', 'Capacidade de resolver problemas considerando conhecimentos e práticas da computação. Compreende sistematizar, representar, analisar e resolver problemas. Considerado pilar fundamental do intelecto humano.', '[{"code":"PCEM01","description":"Representar problemas complexos na forma de problemas menores, reconhecendo os seus detalhes relevantes e projetar soluções na forma de sequências de passos simples, coerentes e não ambíguos capazes de serem executados por computadores."},{"code":"PCEM02","description":"Analisar os dados relevantes de um problema e representá-los em formatos que possam ser inseridos em um computador para serem posteriormente analisados, manipulados e visualizados de modo a se extrair informações, conhecimentos e conclusões."},{"code":"PCEM03","description":"Compreender os processos e tecnologias envolvidas no desenvolvimento de programas para computadores, incluindo computadores pessoais, dispositivos móveis e aplicações na Web, a fim de utilizar estas soluções tecnológicas de maneira segura e responsável, avaliando seus riscos e benefícios."}]'::JSONB)
ON CONFLICT (code) DO NOTHING;

-- ═══ CIEB CONCEPTS (10 conceitos) ═══
CREATE TABLE IF NOT EXISTS public.cieb_concepts (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  axis_code TEXT NOT NULL REFERENCES public.cieb_axes(code),
  name TEXT NOT NULL,
  description TEXT
);

ALTER TABLE public.cieb_concepts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cieb_concepts_select" ON public.cieb_concepts FOR SELECT TO authenticated USING (true);
CREATE POLICY "cieb_concepts_insert" ON public.cieb_concepts FOR INSERT TO authenticated WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));
CREATE POLICY "cieb_concepts_update" ON public.cieb_concepts FOR UPDATE TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));
CREATE POLICY "cieb_concepts_delete" ON public.cieb_concepts FOR DELETE TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

INSERT INTO public.cieb_concepts (code, axis_code, name, description) VALUES
('LD', 'CD', 'Letramento Digital', 'Modos de ler e escrever informações, códigos e sinais verbais e não verbais com uso do computador e demais dispositivos digitais, abordando o desenvolvimento de habilidades relacionadas ao uso dos equipamentos e seus softwares com proficiência.'),
('CI', 'CD', 'Cidadania Digital', 'Uso da tecnologia de forma responsável. Trata de acesso digital, comunicação digital, direito digital, responsabilidade digital, segurança digital, entre outros.'),
('TS', 'CD', 'Tecnologia e Sociedade', 'Avanços das tecnologias da informação e da comunicação e os novos desafios para os indivíduos. Aborda como a tecnologia transforma as formas de comunicação, trabalho, pensamento e vida.'),
('RD', 'TD', 'Representação de Dados', 'Formas de representar informações utilizadas pelo computador para dados textuais, sons e imagens. Também formas de organização e recuperação de informações em bancos de dados.'),
('HS', 'TD', 'Hardware e Software', 'Compreensão da natureza dos computadores e de seus programas. Funcionamento do computador e de seus componentes, softwares básicos e interfaces de sistemas computacionais.'),
('CR', 'TD', 'Comunicação e Redes', 'Fundamentos sobre redes e internet. Como funcionam as redes, tecnologias envolvidas, importância da segurança da informação e criptografia.'),
('AB', 'PC', 'Abstração', 'Filtragem dos dados e sua classificação, ignorando elementos desnecessários, focando nos relevantes. Formas de organizar informações em estruturas que auxiliem na resolução de problemas.'),
('AL', 'PC', 'Algoritmos', 'Plano, estratégia ou conjunto de instruções claras e necessárias para solução de um problema. Instruções descritas e ordenadas em diagramas, pseudocódigo ou linguagens de programação.'),
('DE', 'PC', 'Decomposição', 'Processo de dividir problemas em partes menores e mais fáceis de resolver. Analisar problemas para identificar partes separáveis e como reconstituí-las para solução global.'),
('RP', 'PC', 'Reconhecimento de Padrões', 'Identificação de características comuns entre problemas e soluções. Encontrar similaridades entre subproblemas para solucioná-los de forma mais eficiente.')
ON CONFLICT (code) DO NOTHING;

-- ═══ CIEB SKILLS (147 habilidades) ═══
CREATE TABLE IF NOT EXISTS public.cieb_skills (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  axis_code TEXT NOT NULL REFERENCES public.cieb_axes(code),
  concept_code TEXT NOT NULL REFERENCES public.cieb_concepts(code),
  education_stage TEXT NOT NULL CHECK (education_stage IN ('Educação Infantil','Ensino Fundamental I','Ensino Fundamental II')),
  grade TEXT NOT NULL,
  skill_description TEXT NOT NULL,
  practices JSONB DEFAULT '[]',
  bncc_general_competencies INTEGER[] DEFAULT '{}',
  bncc_skill_codes TEXT[] DEFAULT '{}',
  assessment_suggestions JSONB DEFAULT '[]',
  reference_materials JSONB DEFAULT '[]',
  school_tech_level TEXT CHECK (school_tech_level IN ('Emergente','Básico','Intermediário','Avançado')),
  teacher_tech_level TEXT CHECK (teacher_tech_level IN ('Básico','Intermediário','Avançado')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.cieb_skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cieb_skills_select" ON public.cieb_skills FOR SELECT TO authenticated USING (true);
CREATE POLICY "cieb_skills_insert" ON public.cieb_skills FOR INSERT TO authenticated WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));
CREATE POLICY "cieb_skills_update" ON public.cieb_skills FOR UPDATE TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));
CREATE POLICY "cieb_skills_delete" ON public.cieb_skills FOR DELETE TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

-- Seed 9 habilidades representativas
INSERT INTO public.cieb_skills (code, axis_code, concept_code, education_stage, grade, skill_description, practices, bncc_general_competencies, bncc_skill_codes, assessment_suggestions, reference_materials, school_tech_level, teacher_tech_level) VALUES
('CDEILD01','CD','LD','Educação Infantil','Ed. Infantil','Explorar diferentes recursos tecnológicos e midiáticos','[{"description":"Proporcionar contato com computador, tablet, projetor, câmera fotográfica. Explorar como se liga, desliga, interage com tela sensível ao toque. Usar em atividades de registro com fotos e vídeos.","is_unplugged":false,"estimated_duration":"30 min"}]'::JSONB,'{1,5}','{"EI03TS02","EI03EF01"}','[{"description":"Observar se a criança demonstra curiosidade e interesse ao manusear diferentes recursos tecnológicos"}]'::JSONB,'[{"name":"Jogos online - Fisherprice","url":"https://www.fisherprice.com/pt-br","type":"site"},{"name":"GCompris","url":"https://gcompris.net/","type":"software"}]'::JSONB,'Básico','Básico'),
('CDEICD01','CD','CI','Educação Infantil','Ed. Infantil','Reconhecer comportamentos seguros ao usar tecnologias','[{"description":"Conversar com crianças sobre comportamentos seguros ao utilizar tecnologias: não compartilhar informações pessoais, pedir ajuda de um adulto quando necessário, relatar situações desconfortáveis.","is_unplugged":true,"estimated_duration":"20 min"}]'::JSONB,'{8,9,10}','{"EI03EO07"}','[{"description":"Observar se a criança identifica ao menos uma situação em que precisa pedir ajuda de um adulto ao usar tecnologia"}]'::JSONB,'[{"name":"Guia da Internet para Crianças","url":"","type":"livro"}]'::JSONB,'Emergente','Básico'),
('PCEIAL01','PC','AL','Educação Infantil','Ed. Infantil','Compreender a ideia de algoritmo ao seguir e criar sequências de passos para a realização de tarefas','[{"description":"Brincar de dar instruções para um colega se movimentar pela sala como se fosse um robô: para frente, vire à direita, vire à esquerda, pare.","is_unplugged":true,"estimated_duration":"25 min"},{"description":"Criar sequência de passos para uma receita de bolo: primeiro pegar os ingredientes, depois misturar, depois colocar no forno.","is_unplugged":true,"estimated_duration":"30 min"}]'::JSONB,'{2,5}','{"EI03ET01","EI03CG05"}','[{"description":"Observar se a criança consegue ordenar ao menos 3 passos de uma atividade cotidiana em sequência lógica"}]'::JSONB,'[{"name":"Scratch Jr.","url":"https://www.scratchjr.org/","type":"app"}]'::JSONB,'Emergente','Básico'),
('CD01LD01','CD','LD','Ensino Fundamental I','1º Ano','Reconhecer e explorar tecnologias digitais','[{"description":"Apresentar e explorar diferentes dispositivos: computador, tablet, celular, projetor. Identificar teclas, mouse, tela sensível. Realizar atividades simples como abrir um programa, desenhar.","is_unplugged":false,"estimated_duration":"45 min"}]'::JSONB,'{1,5}','{"EF15AR26"}','[{"description":"Verificar se o aluno liga e desliga o dispositivo, localiza e utiliza o mouse/toque e abre um programa com auxílio mínimo"}]'::JSONB,'[{"name":"GCompris","url":"https://gcompris.net/","type":"software"}]'::JSONB,'Básico','Básico'),
('PC01AL01','PC','AL','Ensino Fundamental I','1º Ano','Compreender a noção de algoritmo como sequência finita e ordenada de passos para resolver um problema','[{"description":"Escrever (desenhar) o passo a passo de uma atividade diária: escovar os dentes, preparar o lanche.","is_unplugged":true,"estimated_duration":"40 min"},{"description":"Usar a plataforma Code.org (Curso 1) para resolver puzzles movimentando personagens com blocos de comandos.","is_unplugged":false,"estimated_duration":"45 min"}]'::JSONB,'{2,5}','{"EF01MA01"}','[{"description":"Verificar se o aluno descreve ao menos 4 passos ordenados para resolver um problema simples do cotidiano"}]'::JSONB,'[{"name":"Code.org","url":"https://code.org/","type":"site"},{"name":"Lightbot","url":"https://lightbot.com/","type":"app"}]'::JSONB,'Básico','Básico'),
('PC03AB01','PC','AB','Ensino Fundamental I','3º Ano','Identificar padrões de comportamento e usar abstração para escrever programas para desenhar formas geométricas','[{"description":"Usar o Scratch para criar programas que desenhem quadrados, triângulos e retângulos usando blocos de repetição e movimentação.","is_unplugged":false,"estimated_duration":"50 min"},{"description":"Atividade desplugada: usar folha quadriculada para dar instruções a um colega que desenhe uma forma geométrica.","is_unplugged":true,"estimated_duration":"40 min"}]'::JSONB,'{1,2,5}','{"EF03MA15","EF03MA16"}','[{"description":"Verificar se o aluno identifica o padrão repetitivo no programa e consegue adaptar o código para desenhar uma forma geométrica diferente"}]'::JSONB,'[{"name":"Scratch","url":"https://scratch.mit.edu/","type":"software"},{"name":"Blockly","url":"https://blockly.games/","type":"site"}]'::JSONB,'Intermediário','Intermediário'),
('TD05RD01','TD','RD','Ensino Fundamental I','5º Ano','Compreender a representação binária de dados pelo computador','[{"description":"Atividade desplugada de representação binária: usar cartões de pontos (1,2,4,8,16) para representar números.","is_unplugged":true,"estimated_duration":"45 min"},{"description":"Explorar como letras são representadas em números usando tabela ASCII simplificada.","is_unplugged":true,"estimated_duration":"40 min"}]'::JSONB,'{1,2,4}','{"EF05MA01"}','[{"description":"Verificar se o aluno converte corretamente ao menos 3 números decimais para representação binária de 5 bits"}]'::JSONB,'[{"name":"Computer Science Illustrated","url":"","type":"livro"}]'::JSONB,'Básico','Intermediário'),
('TD08CR01','TD','CR','Ensino Fundamental II','8º Ano','Compreender o funcionamento básico da internet: protocolos, servidores, DNS','[{"description":"Assistir série de vídeos do NIC.br sobre como funciona a internet. Discutir em grupo: o que acontece quando você digita um endereço no navegador?","is_unplugged":false,"estimated_duration":"50 min"},{"description":"Simular o funcionamento da internet em sala: cada grupo de alunos é um servidor. Um aluno é o cliente que envia um pedido.","is_unplugged":true,"estimated_duration":"45 min"}]'::JSONB,'{1,2,5,7}','{"EF08CI01"}','[{"description":"Verificar se o aluno explica com suas palavras o caminho que uma mensagem percorre na internet, mencionando ao menos: cliente, servidor e DNS"}]'::JSONB,'[{"name":"NICBR: Como funciona a Internet?","url":"","type":"vídeo"}]'::JSONB,'Intermediário','Intermediário'),
('PC09AL01','PC','AL','Ensino Fundamental II','9º Ano','Desenvolver soluções utilizando linguagem de programação textual','[{"description":"Introduzir programação textual com Portugol Studio ou Python. Criar programas com entrada de dados, condições e laços.","is_unplugged":false,"estimated_duration":"60 min"},{"description":"Projeto: criar uma calculadora de IMC em Python/Portugol que receba peso e altura, calcule o IMC e exiba a classificação.","is_unplugged":false,"estimated_duration":"90 min"}]'::JSONB,'{2,5,6}','{"EF09MA05"}','[{"description":"Verificar se o aluno desenvolve um programa funcional com entrada de dados, processamento com condicionais e saída formatada"}]'::JSONB,'[{"name":"Portugol Studio","url":"https://dgadelha.github.io/Portugol-Webstudio/","type":"software"},{"name":"URI Online Judge","url":"https://judge.beecrowd.com/","type":"site"}]'::JSONB,'Avançado','Avançado')
ON CONFLICT (code) DO NOTHING;

-- ═══ ALTER lesson_plans ═══
ALTER TABLE public.lesson_plans ADD COLUMN IF NOT EXISTS cieb_skill_codes TEXT[] DEFAULT '{}';
ALTER TABLE public.lesson_plans ADD COLUMN IF NOT EXISTS bncc_computing_aligned BOOLEAN DEFAULT false;
