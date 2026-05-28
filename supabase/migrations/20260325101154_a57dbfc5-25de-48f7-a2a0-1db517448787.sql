
-- Log de documentos gerados
CREATE TABLE IF NOT EXISTS public.document_generation_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_name TEXT,
  student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  student_name TEXT NOT NULL,
  school_id UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  document_type TEXT NOT NULL,
  document_label TEXT NOT NULL,
  generated_at TIMESTAMPTZ DEFAULT now(),
  batch_id UUID,
  metadata JSONB DEFAULT '{}'
);

ALTER TABLE public.document_generation_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can insert doc logs"
ON public.document_generation_log FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "Users can view doc logs from their school"
ON public.document_generation_log FOR SELECT TO authenticated
USING (
  public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor')
  OR school_id = public.get_user_school_id(auth.uid())
);

-- Modelos de documento personalizáveis
CREATE TABLE IF NOT EXISTS public.document_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  document_type TEXT NOT NULL,
  label TEXT NOT NULL,
  header_text TEXT,
  body_text TEXT,
  footer_text TEXT,
  signature_lines JSONB DEFAULT '["Diretor(a)","Secretário(a) Escolar"]',
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view templates"
ON public.document_templates FOR SELECT TO authenticated
USING (
  is_default = true
  OR public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor')
  OR school_id = public.get_user_school_id(auth.uid())
);

CREATE POLICY "Admins can manage templates"
ON public.document_templates FOR ALL TO authenticated
USING (
  public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor','diretor','secretario_escolar')
)
WITH CHECK (
  public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor','diretor','secretario_escolar')
);

-- Seed default templates
INSERT INTO public.document_templates (document_type, label, is_default, body_text, signature_lines) VALUES
('declaracao_matricula', 'Declaração de Matrícula', true, 'Declaramos para os devidos fins que o(a) aluno(a) {NOME_ALUNO}, nascido(a) em {DATA_NASCIMENTO}, encontra-se devidamente matriculado(a) nesta unidade de ensino, cursando o(a) {SERIE} do Ensino {NIVEL}, no turno {TURNO}, no ano letivo de {ANO_LETIVO}.', '["Diretor(a)","Secretário(a) Escolar"]'),
('declaracao_frequencia', 'Declaração de Frequência', true, 'Declaramos para os devidos fins que o(a) aluno(a) {NOME_ALUNO}, matriculado(a) no(a) {SERIE}, turno {TURNO}, possui frequência de {FREQUENCIA}% no período letivo de {ANO_LETIVO}, com {TOTAL_AULAS} aulas ministradas, {PRESENCAS} presenças e {FALTAS} faltas.', '["Diretor(a)","Secretário(a) Escolar"]'),
('transferencia', 'Declaração de Transferência', true, 'Declaramos para os devidos fins que o(a) aluno(a) {NOME_ALUNO}, nascido(a) em {DATA_NASCIMENTO}, esteve matriculado(a) nesta unidade de ensino, cursando o(a) {SERIE} do Ensino {NIVEL}, e está sendo transferido(a) a pedido do responsável, nada constando que desabone sua conduta escolar.', '["Diretor(a)","Secretário(a) Escolar"]'),
('atestado_vaga', 'Atestado de Vaga', true, 'Atestamos para os devidos fins que esta unidade de ensino dispõe de vaga para o(a) aluno(a) {NOME_ALUNO}, nascido(a) em {DATA_NASCIMENTO}, no(a) {SERIE} do Ensino {NIVEL}, turno {TURNO}, para o ano letivo de {ANO_LETIVO}.', '["Diretor(a)"]'),
('declaracao_conclusao', 'Declaração de Conclusão', true, 'Declaramos para os devidos fins que o(a) aluno(a) {NOME_ALUNO}, nascido(a) em {DATA_NASCIMENTO}, concluiu o Ensino {NIVEL} nesta unidade de ensino no ano letivo de {ANO_LETIVO}, estando apto(a) a prosseguir seus estudos.', '["Diretor(a)","Secretário(a) Escolar"]'),
('ata_resultado', 'Ata de Resultado Final', true, 'Aos {DIA} dias do mês de {MES} de {ANO_LETIVO}, nesta unidade de ensino, reuniu-se o corpo docente para apuração dos resultados finais do ano letivo, conforme relação anexa de alunos aprovados, reprovados e em dependência.', '["Diretor(a)","Coordenador(a) Pedagógico(a)","Secretário(a) Escolar"]')
ON CONFLICT DO NOTHING;
