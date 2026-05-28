
-- Uniform Items catalog
CREATE TABLE public.uniform_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Outro',
  description TEXT,
  available_sizes TEXT[] DEFAULT '{}',
  photo_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Validation trigger for category
CREATE OR REPLACE FUNCTION public.validate_uniform_item_category()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.category NOT IN ('Camisa', 'Calça', 'Short', 'Saia', 'Tênis', 'Meias', 'Agasalho', 'Mochila', 'Kit Escolar', 'Outro') THEN
    RAISE EXCEPTION 'Invalid uniform item category: %', NEW.category;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_uniform_item_category
  BEFORE INSERT OR UPDATE ON public.uniform_items
  FOR EACH ROW EXECUTE FUNCTION public.validate_uniform_item_category();

ALTER TABLE public.uniform_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view uniform_items" ON public.uniform_items
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage uniform_items" ON public.uniform_items
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage uniform_items" ON public.uniform_items
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar'))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar'));

-- Uniform Stock per school
CREATE TABLE public.uniform_stock (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  item_id UUID REFERENCES public.uniform_items(id) NOT NULL,
  school_id UUID REFERENCES public.schools(id),
  size TEXT NOT NULL,
  quantity INTEGER DEFAULT 0,
  min_stock INTEGER DEFAULT 10,
  lot_number TEXT,
  supplier_name TEXT,
  unit_cost DECIMAL(10,2),
  received_date DATE,
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.uniform_stock ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view uniform_stock" ON public.uniform_stock
  FOR SELECT TO authenticated
  USING ((school_id = get_user_school_id(auth.uid())) OR (get_user_role(auth.uid()) = 'secretaria_educacao'));

CREATE POLICY "Secretaria can manage uniform_stock" ON public.uniform_stock
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can manage own uniform_stock" ON public.uniform_stock
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

-- Uniform Distributions
CREATE TABLE public.uniform_distributions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  school_id UUID REFERENCES public.schools(id) NOT NULL,
  item_id UUID REFERENCES public.uniform_items(id) NOT NULL,
  size TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  distribution_date DATE DEFAULT CURRENT_DATE,
  academic_year INTEGER DEFAULT 2026,
  delivered_by UUID,
  received_signature BOOLEAN DEFAULT false,
  observation TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.uniform_distributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view uniform_distributions" ON public.uniform_distributions
  FOR SELECT TO authenticated
  USING ((school_id = get_user_school_id(auth.uid())) OR (get_user_role(auth.uid()) = 'secretaria_educacao'));

CREATE POLICY "Secretaria can manage uniform_distributions" ON public.uniform_distributions
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can manage own uniform_distributions" ON public.uniform_distributions
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

-- Uniform Demand Forecast
CREATE TABLE public.uniform_demand_forecast (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  academic_year INTEGER DEFAULT 2027,
  item_id UUID REFERENCES public.uniform_items(id),
  size TEXT,
  estimated_quantity INTEGER,
  calculation_basis TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.uniform_demand_forecast ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view uniform_demand_forecast" ON public.uniform_demand_forecast
  FOR SELECT TO authenticated
  USING ((school_id = get_user_school_id(auth.uid())) OR (get_user_role(auth.uid()) = 'secretaria_educacao'));

CREATE POLICY "Secretaria can manage uniform_demand_forecast" ON public.uniform_demand_forecast
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can manage own uniform_demand_forecast" ON public.uniform_demand_forecast
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()));
