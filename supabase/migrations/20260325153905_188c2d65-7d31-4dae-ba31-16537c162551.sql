
-- ECA Digital compliance items
CREATE TABLE IF NOT EXISTS public.eca_compliance_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_name text NOT NULL,
  requirement text NOT NULL,
  category text NOT NULL DEFAULT 'privacidade',
  risk_level text NOT NULL DEFAULT 'medio',
  status text NOT NULL DEFAULT 'pendente',
  evidence_notes text,
  responsible_user_id uuid REFERENCES public.profiles(id),
  base_legal text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ECA age verification log (metadata only, no biometrics)
CREATE TABLE IF NOT EXISTS public.eca_age_verification_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_name text NOT NULL,
  action_type text NOT NULL,
  method_used text NOT NULL,
  result text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  user_id uuid REFERENCES public.profiles(id),
  created_at timestamptz DEFAULT now()
);

-- ECA purpose monitor
CREATE TABLE IF NOT EXISTS public.eca_purpose_monitor (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_name text NOT NULL,
  declared_purpose text NOT NULL,
  actual_usage text,
  is_compliant boolean DEFAULT true,
  alert_type text,
  detected_at timestamptz DEFAULT now(),
  resolved_at timestamptz,
  notes text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.eca_compliance_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eca_age_verification_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eca_purpose_monitor ENABLE ROW LEVEL SECURITY;

-- RLS policies for eca_compliance_items
CREATE POLICY "Admin roles can view compliance items" ON public.eca_compliance_items
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "Secretaria can insert compliance items" ON public.eca_compliance_items
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Secretaria can update compliance items" ON public.eca_compliance_items
  FOR UPDATE TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Secretaria can delete compliance items" ON public.eca_compliance_items
  FOR DELETE TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- RLS policies for eca_age_verification_log
CREATE POLICY "Admin roles can view age verification log" ON public.eca_age_verification_log
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "Secretaria can insert age verification log" ON public.eca_age_verification_log
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- RLS policies for eca_purpose_monitor
CREATE POLICY "Admin roles can view purpose monitor" ON public.eca_purpose_monitor
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "Secretaria can insert purpose monitor" ON public.eca_purpose_monitor
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Secretaria can update purpose monitor" ON public.eca_purpose_monitor
  FOR UPDATE TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- Trigger for updated_at on compliance items
CREATE TRIGGER update_eca_compliance_items_updated_at
  BEFORE UPDATE ON public.eca_compliance_items
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
