
-- Data mapping: which personal data is stored where
CREATE TABLE public.lgpd_data_mapping (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name TEXT NOT NULL,
  column_name TEXT NOT NULL,
  data_category TEXT NOT NULL DEFAULT 'identificacao',
  is_sensitive BOOLEAN DEFAULT false,
  data_subjects TEXT NOT NULL DEFAULT 'alunos',
  legal_basis TEXT NOT NULL DEFAULT 'obrigacao_legal',
  purpose TEXT,
  retention_period TEXT,
  shared_with TEXT,
  protection_measures TEXT,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(table_name, column_name)
);

ALTER TABLE public.lgpd_data_mapping ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria can manage data mapping"
  ON public.lgpd_data_mapping
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));

-- Processing activities register (Art. 37 LGPD)
CREATE TABLE public.lgpd_processing_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_name TEXT NOT NULL,
  description TEXT,
  data_category TEXT NOT NULL DEFAULT 'identificacao',
  data_subjects TEXT NOT NULL DEFAULT 'alunos',
  legal_basis TEXT NOT NULL DEFAULT 'obrigacao_legal',
  purpose TEXT NOT NULL,
  retention_period TEXT,
  shared_with TEXT,
  international_transfer BOOLEAN DEFAULT false,
  risk_level TEXT DEFAULT 'baixo',
  safeguards TEXT,
  dpo_review_date DATE,
  status TEXT DEFAULT 'ativo',
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.lgpd_processing_activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria can manage processing activities"
  ON public.lgpd_processing_activities
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));

-- LGPD incidents log
CREATE TABLE public.lgpd_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_type TEXT NOT NULL DEFAULT 'vazamento',
  severity TEXT NOT NULL DEFAULT 'media',
  description TEXT NOT NULL,
  affected_data TEXT,
  affected_count INTEGER DEFAULT 0,
  detected_at TIMESTAMPTZ DEFAULT now(),
  reported_to_anpd BOOLEAN DEFAULT false,
  reported_at TIMESTAMPTZ,
  mitigation_actions TEXT,
  status TEXT DEFAULT 'aberto',
  closed_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.lgpd_incidents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria can manage incidents"
  ON public.lgpd_incidents
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));
