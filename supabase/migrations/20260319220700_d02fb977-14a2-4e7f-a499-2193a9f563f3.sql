
-- Meal menu items (weekly menu)
CREATE TABLE public.meal_menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  week_start_date date NOT NULL,
  day_of_week integer NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  meal_type text NOT NULL DEFAULT 'Almoço',
  description text NOT NULL,
  academic_year integer NOT NULL DEFAULT 2026,
  created_by uuid,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.meal_menu_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view meal menu" ON public.meal_menu_items
  FOR SELECT TO authenticated
  USING (school_id = get_user_school_id(auth.uid()));

CREATE POLICY "Secretaria can manage all meal menus" ON public.meal_menu_items
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage school meal menu" ON public.meal_menu_items
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

-- Meal inventory (stock)
CREATE TABLE public.meal_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  item_name text NOT NULL,
  unit text NOT NULL DEFAULT 'kg',
  quantity numeric NOT NULL DEFAULT 0,
  min_quantity numeric NOT NULL DEFAULT 0,
  expiration_date date,
  category text DEFAULT 'Geral',
  updated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.meal_inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view meal inventory" ON public.meal_inventory
  FOR SELECT TO authenticated
  USING (school_id = get_user_school_id(auth.uid()));

CREATE POLICY "Secretaria can manage all meal inventory" ON public.meal_inventory
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage school meal inventory" ON public.meal_inventory
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

-- Meal servings (daily records)
CREATE TABLE public.meal_servings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  meal_type text NOT NULL DEFAULT 'Almoço',
  students_served integer NOT NULL DEFAULT 0,
  observations text,
  created_by uuid,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.meal_servings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view meal servings" ON public.meal_servings
  FOR SELECT TO authenticated
  USING (school_id = get_user_school_id(auth.uid()));

CREATE POLICY "Secretaria can manage all meal servings" ON public.meal_servings
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage school meal servings" ON public.meal_servings
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()));
