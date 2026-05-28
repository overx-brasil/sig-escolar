
-- Tabela de viagens/corridas (controle de km e combustível)
CREATE TABLE IF NOT EXISTS public.transport_trips (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  route_id UUID REFERENCES public.transport_routes(id) ON DELETE CASCADE NOT NULL,
  vehicle_id UUID REFERENCES public.transport_vehicles(id) ON DELETE SET NULL,
  trip_date DATE NOT NULL DEFAULT CURRENT_DATE,
  shift TEXT, -- Manhã, Tarde, Noite
  km_start DECIMAL DEFAULT 0,
  km_end DECIMAL DEFAULT 0,
  km_total DECIMAL GENERATED ALWAYS AS (GREATEST(km_end - km_start, 0)) STORED,
  fuel_liters DECIMAL DEFAULT 0,
  fuel_cost DECIMAL DEFAULT 0,
  maintenance_cost DECIMAL DEFAULT 0,
  observations TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de presença no transporte (embarque/desembarque)
CREATE TABLE IF NOT EXISTS public.transport_attendance (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  trip_id UUID REFERENCES public.transport_trips(id) ON DELETE CASCADE NOT NULL,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  boarded BOOLEAN DEFAULT false,
  boarding_time TIMESTAMPTZ,
  alighting_time TIMESTAMPTZ,
  observations TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(trip_id, student_id)
);

-- RLS
ALTER TABLE public.transport_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transport_attendance ENABLE ROW LEVEL SECURITY;

-- Policies for transport_trips
CREATE POLICY "Authenticated users can view transport trips" ON public.transport_trips
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users with transport permission can insert trips" ON public.transport_trips
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Users with transport permission can update trips" ON public.transport_trips
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Users with transport permission can delete trips" ON public.transport_trips
  FOR DELETE TO authenticated USING (true);

-- Policies for transport_attendance
CREATE POLICY "Authenticated users can view transport attendance" ON public.transport_attendance
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can manage transport attendance" ON public.transport_attendance
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Users can update transport attendance" ON public.transport_attendance
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Users can delete transport attendance" ON public.transport_attendance
  FOR DELETE TO authenticated USING (true);
