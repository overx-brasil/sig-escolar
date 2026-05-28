
-- Knowledge Base Articles table
CREATE TABLE IF NOT EXISTS public.knowledge_base_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Legislação',
  subcategory TEXT,
  content TEXT NOT NULL,
  legal_reference TEXT,
  target_roles TEXT[] DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.knowledge_base_articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read active articles"
  ON public.knowledge_base_articles FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Admin can manage articles"
  ON public.knowledge_base_articles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND role IN ('secretaria_educacao', 'desenvolvedor')
    )
  );

-- QA Test Results table
CREATE TABLE IF NOT EXISTS public.qa_test_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_code TEXT NOT NULL,
  test_name TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente',
  executed_by UUID REFERENCES public.profiles(id),
  executed_at TIMESTAMPTZ,
  notes TEXT,
  evidence_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Validation trigger for qa_test_results status
CREATE OR REPLACE FUNCTION public.validate_qa_test_status()
  RETURNS trigger
  LANGUAGE plpgsql
  SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status NOT IN ('pendente', 'aprovado', 'reprovado', 'bloqueado', 'nao_aplicavel') THEN
    RAISE EXCEPTION 'Invalid qa_test_results status: %', NEW.status;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_qa_test_status
  BEFORE INSERT OR UPDATE ON public.qa_test_results
  FOR EACH ROW EXECUTE FUNCTION public.validate_qa_test_status();

ALTER TABLE public.qa_test_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Devs and admins can manage test results"
  ON public.qa_test_results FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND role IN ('secretaria_educacao', 'desenvolvedor')
    )
  );
