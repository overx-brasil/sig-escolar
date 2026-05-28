
-- Evidências VAAR (uploads e status das 5 condicionalidades)
CREATE TABLE public.vaar_conditionalities (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_year INTEGER NOT NULL DEFAULT 2026,
  conditionality_number INTEGER NOT NULL,
  status TEXT DEFAULT 'nao_cumprida',
  evidence_notes TEXT,
  evidence_documents JSONB DEFAULT '[]',
  simec_registered BOOLEAN DEFAULT false,
  simec_date DATE,
  updated_by UUID,
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(school_year, conditionality_number)
);

-- Programas federais e elegibilidade
CREATE TABLE public.federal_programs_tracking (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  program_name TEXT NOT NULL,
  program_code TEXT,
  category TEXT NOT NULL,
  is_eligible BOOLEAN DEFAULT false,
  has_joined BOOLEAN DEFAULT false,
  estimated_value DECIMAL(15,2) DEFAULT 0,
  deadline DATE,
  status TEXT DEFAULT 'verificar',
  notes TEXT,
  school_year INTEGER DEFAULT 2026,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Bucket para evidências VAAR
INSERT INTO storage.buckets (id, name, public) VALUES ('vaar-evidence', 'vaar-evidence', false) ON CONFLICT (id) DO NOTHING;

-- RLS vaar_conditionalities
ALTER TABLE public.vaar_conditionalities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "vaar_cond_select" ON public.vaar_conditionalities
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "vaar_cond_insert" ON public.vaar_conditionalities
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

CREATE POLICY "vaar_cond_update" ON public.vaar_conditionalities
  FOR UPDATE TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

-- RLS federal_programs_tracking
ALTER TABLE public.federal_programs_tracking ENABLE ROW LEVEL SECURITY;

CREATE POLICY "fed_prog_select" ON public.federal_programs_tracking
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "fed_prog_all" ON public.federal_programs_tracking
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

-- RLS storage vaar-evidence
CREATE POLICY "vaar_evidence_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'vaar-evidence' AND public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "vaar_evidence_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'vaar-evidence' AND public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

-- Seed programas federais
INSERT INTO public.federal_programs_tracking (program_name, program_code, category, is_eligible, has_joined, status) VALUES
('FUNDEB VAAF', 'VAAF', 'FUNDEB', true, true, 'recebendo'),
('FUNDEB VAAT', 'VAAT', 'FUNDEB', true, true, 'recebendo'),
('FUNDEB VAAR', 'VAAR', 'FUNDEB', true, false, 'verificar'),
('PNAE', 'PNAE', 'PNAE', true, true, 'recebendo'),
('PNATE', 'PNATE', 'PNATE', true, true, 'recebendo'),
('Salário-Educação', 'SE', 'Outros', true, true, 'recebendo'),
('PDDE Básico', 'PDDE', 'PDDE', true, false, 'verificar'),
('PDDE Equidade SRM', 'PDDE-SRM', 'PDDE', false, false, 'verificar'),
('PDDE Campo', 'PDDE-CAMPO', 'PDDE', false, false, 'verificar'),
('PDDE Diversidades', 'PDDE-DIV', 'PDDE', false, false, 'verificar'),
('PDDE Escolas Sustentáveis', 'PDDE-ESG', 'PDDE', false, false, 'verificar'),
('Escola em Tempo Integral', 'ETI', 'Outros', false, false, 'verificar'),
('Brasil na Escola', 'BNE', 'Outros', false, false, 'verificar');

-- Seed condicionalidades VAAR 2026
INSERT INTO public.vaar_conditionalities (school_year, conditionality_number, status) VALUES
(2026, 1, 'nao_cumprida'),
(2026, 2, 'nao_cumprida'),
(2026, 3, 'nao_cumprida'),
(2026, 4, 'nao_cumprida'),
(2026, 5, 'nao_cumprida');
