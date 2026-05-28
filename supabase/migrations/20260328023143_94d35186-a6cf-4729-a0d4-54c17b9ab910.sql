
CREATE TABLE IF NOT EXISTS public.transport_seat_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID NOT NULL REFERENCES public.transport_routes(id) ON DELETE CASCADE,
  seat_number INTEGER NOT NULL,
  reservation_type TEXT NOT NULL DEFAULT 'monitora',
  occupant_name TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(route_id, seat_number)
);

ALTER TABLE public.transport_seat_reservations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria e coordenador transporte podem ver reservas"
  ON public.transport_seat_reservations FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'coordenador_transporte', 'diretor')
  );

CREATE POLICY "Secretaria e coordenador transporte podem inserir reservas"
  ON public.transport_seat_reservations FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'coordenador_transporte')
  );

CREATE POLICY "Secretaria e coordenador transporte podem atualizar reservas"
  ON public.transport_seat_reservations FOR UPDATE TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'coordenador_transporte')
  );

CREATE POLICY "Secretaria e coordenador transporte podem deletar reservas"
  ON public.transport_seat_reservations FOR DELETE TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'coordenador_transporte')
  );
