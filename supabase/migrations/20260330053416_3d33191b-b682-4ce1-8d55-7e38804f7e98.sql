
CREATE TABLE public.mental_health_law_compliance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  law_key TEXT NOT NULL,
  obligation_key TEXT NOT NULL,
  obligation_label TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'nao_iniciado',
  evidence_note TEXT,
  responsible_name TEXT,
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(school_id, law_key, obligation_key)
);

ALTER TABLE public.mental_health_law_compliance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "compliance_select" ON public.mental_health_law_compliance
  FOR SELECT TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
    OR school_id = public.get_user_school_id(auth.uid())
  );

CREATE POLICY "compliance_insert" ON public.mental_health_law_compliance
  FOR INSERT TO authenticated WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
    OR (
      public.get_user_role(auth.uid()) IN ('diretor','coordenador_pedagogico')
      AND school_id = public.get_user_school_id(auth.uid())
    )
  );

CREATE POLICY "compliance_update" ON public.mental_health_law_compliance
  FOR UPDATE TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
    OR (
      public.get_user_role(auth.uid()) IN ('diretor','coordenador_pedagogico')
      AND school_id = public.get_user_school_id(auth.uid())
    )
  );

-- Validation trigger instead of CHECK constraint
CREATE OR REPLACE FUNCTION public.validate_compliance_status()
  RETURNS trigger
  LANGUAGE plpgsql
  SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status NOT IN ('nao_iniciado','em_andamento','implementado','nao_aplicavel') THEN
    RAISE EXCEPTION 'Invalid compliance status: %', NEW.status;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_compliance_status
  BEFORE INSERT OR UPDATE ON public.mental_health_law_compliance
  FOR EACH ROW EXECUTE FUNCTION public.validate_compliance_status();
