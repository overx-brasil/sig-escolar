
-- Table: meal_recipes
CREATE TABLE public.meal_recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES public.schools(id),
  name text NOT NULL,
  category text NOT NULL DEFAULT 'Prato Principal',
  servings integer NOT NULL DEFAULT 1,
  preparation_method text,
  observations text,
  total_calories numeric DEFAULT 0,
  total_co2_kg numeric DEFAULT 0,
  created_by uuid,
  created_at timestamptz DEFAULT now(),
  is_active boolean DEFAULT true
);

ALTER TABLE public.meal_recipes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view meal_recipes" ON public.meal_recipes
  FOR SELECT TO authenticated
  USING (school_id IS NULL OR school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Managers can manage meal_recipes" ON public.meal_recipes
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao' OR (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid())))
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao' OR (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid())));

-- Table: meal_recipe_ingredients
CREATE TABLE public.meal_recipe_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid REFERENCES public.meal_recipes(id) ON DELETE CASCADE NOT NULL,
  ingredient_name text NOT NULL,
  quantity numeric NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'kg',
  per_capita_quantity numeric DEFAULT 0,
  calories numeric DEFAULT 0,
  co2_per_kg numeric DEFAULT 0,
  co2_total numeric DEFAULT 0,
  category text DEFAULT 'Geral'
);

ALTER TABLE public.meal_recipe_ingredients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View recipe ingredients" ON public.meal_recipe_ingredients
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.meal_recipes r WHERE r.id = recipe_id AND (r.school_id IS NULL OR r.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));

CREATE POLICY "Manage recipe ingredients" ON public.meal_recipe_ingredients
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.meal_recipes r WHERE r.id = recipe_id AND (get_user_role(auth.uid()) = 'secretaria_educacao' OR (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND r.school_id = get_user_school_id(auth.uid())))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.meal_recipes r WHERE r.id = recipe_id AND (get_user_role(auth.uid()) = 'secretaria_educacao' OR (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND r.school_id = get_user_school_id(auth.uid())))));

-- Table: ingredient_co2_factors
CREATE TABLE public.ingredient_co2_factors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ingredient_name text NOT NULL UNIQUE,
  co2_per_kg numeric NOT NULL DEFAULT 0,
  category text DEFAULT 'Geral'
);

ALTER TABLE public.ingredient_co2_factors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view co2 factors" ON public.ingredient_co2_factors
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage co2 factors" ON public.ingredient_co2_factors
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- Seed CO2 factors
INSERT INTO public.ingredient_co2_factors (ingredient_name, co2_per_kg, category) VALUES
  ('Carne bovina', 27.0, 'Proteína'),
  ('Carne suína', 12.1, 'Proteína'),
  ('Frango', 6.9, 'Proteína'),
  ('Peixe', 3.5, 'Proteína'),
  ('Ovo', 4.8, 'Proteína'),
  ('Leite', 3.2, 'Laticínios'),
  ('Queijo', 13.5, 'Laticínios'),
  ('Manteiga', 11.5, 'Laticínios'),
  ('Iogurte', 2.2, 'Laticínios'),
  ('Arroz', 2.7, 'Grãos'),
  ('Feijão', 0.7, 'Grãos'),
  ('Macarrão', 1.5, 'Grãos'),
  ('Farinha de trigo', 1.4, 'Grãos'),
  ('Pão', 1.6, 'Grãos'),
  ('Batata', 0.5, 'Vegetal'),
  ('Tomate', 1.1, 'Vegetal'),
  ('Cebola', 0.5, 'Vegetal'),
  ('Alho', 0.6, 'Vegetal'),
  ('Cenoura', 0.4, 'Vegetal'),
  ('Alface', 0.3, 'Vegetal'),
  ('Couve', 0.4, 'Vegetal'),
  ('Banana', 0.7, 'Frutas'),
  ('Maçã', 0.4, 'Frutas'),
  ('Laranja', 0.5, 'Frutas'),
  ('Açúcar', 1.3, 'Temperos'),
  ('Sal', 0.2, 'Temperos'),
  ('Óleo de soja', 2.9, 'Temperos'),
  ('Azeite de oliva', 3.2, 'Temperos');
