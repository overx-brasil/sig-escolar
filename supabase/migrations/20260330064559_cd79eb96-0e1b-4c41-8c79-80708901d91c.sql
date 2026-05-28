
CREATE TABLE IF NOT EXISTS public.vaar_action_checklist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conditionality_number INTEGER NOT NULL CHECK (conditionality_number BETWEEN 1 AND 5),
  school_year INTEGER NOT NULL DEFAULT 2026,
  action_key TEXT NOT NULL,
  action_label TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  completed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (conditionality_number, school_year, action_key)
);

ALTER TABLE public.vaar_action_checklist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Master roles full access on vaar_action_checklist"
  ON public.vaar_action_checklist
  FOR ALL
  TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  );

-- Seed default checklist items
INSERT INTO public.vaar_action_checklist (conditionality_number, school_year, action_key, action_label) VALUES
  (1, 2026, 'saeb_eligible_list', 'Lista de alunos elegíveis (5º/9º ano + 3º EM) gerada'),
  (1, 2026, 'saeb_adhesion', 'Termo de adesão ao SAEB registrado no SIMEC'),
  (1, 2026, 'saeb_participation_80', 'Participação ≥80% confirmada'),
  (2, 2026, 'equity_report', 'Relatório de equidade por raça/cor gerado'),
  (2, 2026, 'equity_actions', 'Ações corretivas de equidade registradas'),
  (2, 2026, 'equity_monitoring', 'Monitoramento de disparidades ativo'),
  (3, 2026, 'bncc_coverage_70', '≥70% das turmas com planos vinculados à BNCC'),
  (3, 2026, 'bncc_lesson_plans', 'Planos de aula com habilidades BNCC cadastrados'),
  (3, 2026, 'bncc_teacher_training', 'Formação docente sobre BNCC registrada'),
  (4, 2026, 'budget_published', 'Orçamento publicado no Portal de Transparência'),
  (4, 2026, 'tce_report', 'Relatório TCE gerado e enviado'),
  (4, 2026, 'accountability_approved', 'Prestação de contas aprovada pelo conselho'),
  (5, 2026, 'recovery_program', 'Programa de recomposição documentado'),
  (5, 2026, 'recovery_students', 'Alunos em recuperação identificados'),
  (5, 2026, 'recovery_simec', 'Programa registrado no SIMEC com evidências')
ON CONFLICT DO NOTHING;
