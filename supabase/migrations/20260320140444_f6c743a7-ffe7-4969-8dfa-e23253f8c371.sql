
-- Create meal_stock_movements table
CREATE TABLE public.meal_stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id),
  inventory_item_id uuid NOT NULL REFERENCES public.meal_inventory(id) ON DELETE CASCADE,
  movement_type text NOT NULL DEFAULT 'entrada',
  quantity numeric NOT NULL DEFAULT 0,
  reason text,
  created_by uuid,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.meal_stock_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view meal stock movements"
  ON public.meal_stock_movements FOR SELECT TO authenticated
  USING (school_id = get_user_school_id(auth.uid()));

CREATE POLICY "Diretor can manage school meal stock movements"
  ON public.meal_stock_movements FOR ALL TO authenticated
  USING ((get_user_role(auth.uid()) = ANY (ARRAY['diretor','secretario_escolar'])) AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK ((get_user_role(auth.uid()) = ANY (ARRAY['diretor','secretario_escolar'])) AND school_id = get_user_school_id(auth.uid()));

CREATE POLICY "Secretaria can manage all meal stock movements"
  ON public.meal_stock_movements FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- Add shift column to meal_menu_items
ALTER TABLE public.meal_menu_items ADD COLUMN IF NOT EXISTS shift text DEFAULT 'Matutino';

-- Add shift column to meal_servings
ALTER TABLE public.meal_servings ADD COLUMN IF NOT EXISTS shift text DEFAULT 'Matutino';
