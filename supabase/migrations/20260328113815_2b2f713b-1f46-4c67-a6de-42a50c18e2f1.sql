
-- Fix transport_vehicles USING(true) 
DROP POLICY IF EXISTS "Authenticated can view transport vehicles" ON public.transport_vehicles;
CREATE POLICY "Transport roles can view vehicles"
  ON public.transport_vehicles FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_transporte', 'secretario_escolar')
    OR school_id = public.get_user_school_id(auth.uid())
  );
