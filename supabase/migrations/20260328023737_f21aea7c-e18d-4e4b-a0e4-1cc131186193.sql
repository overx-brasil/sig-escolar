
-- Add fuel fields to transport_vehicles
ALTER TABLE public.transport_vehicles 
  ADD COLUMN IF NOT EXISTS fuel_type TEXT DEFAULT 'diesel',
  ADD COLUMN IF NOT EXISTS km_per_liter NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS year INT;

-- Create fuel config table
CREATE TABLE IF NOT EXISTS public.transport_fuel_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  fuel_type TEXT NOT NULL,
  price_per_liter NUMERIC NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.transport_fuel_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "secretaria_educacao full access fuel_config"
  ON public.transport_fuel_config FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'coordenador_transporte'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'coordenador_transporte'));

CREATE POLICY "authenticated read fuel_config"
  ON public.transport_fuel_config FOR SELECT TO authenticated
  USING (true);
