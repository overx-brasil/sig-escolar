
-- Production checklist table
CREATE TABLE public.production_checklist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_key TEXT UNIQUE NOT NULL,
  completed BOOLEAN DEFAULT false,
  completed_by UUID REFERENCES public.profiles(id),
  completed_at TIMESTAMPTZ,
  notes TEXT,
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.production_checklist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Master roles can read production_checklist"
  ON public.production_checklist FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  );

CREATE POLICY "Master roles can insert production_checklist"
  ON public.production_checklist FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  );

CREATE POLICY "Master roles can update production_checklist"
  ON public.production_checklist FOR UPDATE TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  );

-- Trigger for updated_at
CREATE TRIGGER update_production_checklist_updated_at
  BEFORE UPDATE ON public.production_checklist
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
