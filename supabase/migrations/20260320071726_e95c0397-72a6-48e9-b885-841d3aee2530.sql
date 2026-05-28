
CREATE TABLE public.esg_metrics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  metric_date DATE DEFAULT CURRENT_DATE,
  paper_pages_saved INTEGER DEFAULT 0,
  digital_documents_generated INTEGER DEFAULT 0,
  transport_km_saved DECIMAL DEFAULT 0,
  co2_avoided_kg DECIMAL DEFAULT 0,
  energy_consumption_kwh DECIMAL,
  water_consumption_m3 DECIMAL,
  waste_recycled_kg DECIMAL,
  inclusion_students INTEGER DEFAULT 0,
  active_search_resolved INTEGER DEFAULT 0,
  family_engagement_rate DECIMAL DEFAULT 0,
  free_meals_served INTEGER DEFAULT 0,
  audit_compliance_rate DECIMAL DEFAULT 0,
  financial_transparency_rate DECIMAL DEFAULT 0,
  lgpd_compliance_rate DECIMAL DEFAULT 0,
  educacenso_completion_rate DECIMAL DEFAULT 0,
  esg_score_e DECIMAL,
  esg_score_s DECIMAL,
  esg_score_g DECIMAL,
  esg_score_total DECIMAL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.esg_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view esg_metrics" ON public.esg_metrics
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage esg_metrics" ON public.esg_metrics
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage own school esg_metrics" ON public.esg_metrics
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()));

CREATE TABLE public.carbon_footprint (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  month INTEGER,
  year INTEGER DEFAULT 2026,
  paper_co2_saved DECIMAL DEFAULT 0,
  transport_co2_saved DECIMAL DEFAULT 0,
  digital_co2_saved DECIMAL DEFAULT 0,
  remote_learning_co2_saved DECIMAL DEFAULT 0,
  meal_waste_co2_saved DECIMAL DEFAULT 0,
  electricity_co2 DECIMAL DEFAULT 0,
  net_co2_balance DECIMAL DEFAULT 0,
  trees_equivalent DECIMAL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.carbon_footprint ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view carbon_footprint" ON public.carbon_footprint
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage carbon_footprint" ON public.carbon_footprint
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage own school carbon_footprint" ON public.carbon_footprint
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()));

CREATE TABLE public.sustainability_goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ods_number INTEGER,
  ods_name TEXT NOT NULL,
  target_description TEXT,
  current_value DECIMAL DEFAULT 0,
  target_value DECIMAL,
  unit TEXT,
  school_id UUID REFERENCES public.schools(id),
  academic_year INTEGER DEFAULT 2026,
  status TEXT DEFAULT 'Em andamento',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.validate_sustainability_goals()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.ods_number IS NOT NULL AND (NEW.ods_number < 1 OR NEW.ods_number > 17) THEN
    RAISE EXCEPTION 'ods_number must be between 1 and 17';
  END IF;
  IF NEW.status IS NOT NULL AND NEW.status NOT IN ('Em andamento', 'Atingida', 'Não atingida') THEN
    RAISE EXCEPTION 'Invalid status value';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_sustainability_goals
  BEFORE INSERT OR UPDATE ON public.sustainability_goals
  FOR EACH ROW EXECUTE FUNCTION public.validate_sustainability_goals();

ALTER TABLE public.sustainability_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view sustainability_goals" ON public.sustainability_goals
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage sustainability_goals" ON public.sustainability_goals
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage own school sustainability_goals" ON public.sustainability_goals
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()));
