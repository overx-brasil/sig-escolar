
CREATE TABLE public.alert_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  consecutive_absences_threshold INTEGER NOT NULL DEFAULT 3,
  monthly_absences_threshold INTEGER NOT NULL DEFAULT 5,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.alert_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view alert_configs" ON public.alert_configs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage alert_configs" ON public.alert_configs FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
