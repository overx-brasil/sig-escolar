
-- Add geo columns to transport_routes
ALTER TABLE public.transport_routes ADD COLUMN IF NOT EXISTS latitude DECIMAL;
ALTER TABLE public.transport_routes ADD COLUMN IF NOT EXISTS longitude DECIMAL;

-- Add geo + seat columns to transport_students
ALTER TABLE public.transport_students ADD COLUMN IF NOT EXISTS boarding_lat DECIMAL;
ALTER TABLE public.transport_students ADD COLUMN IF NOT EXISTS boarding_lng DECIMAL;
ALTER TABLE public.transport_students ADD COLUMN IF NOT EXISTS seat_number INTEGER;

-- Add seat_layout to transport_vehicles
ALTER TABLE public.transport_vehicles ADD COLUMN IF NOT EXISTS seat_layout TEXT DEFAULT 'onibus';
