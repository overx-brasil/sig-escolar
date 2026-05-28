-- ==========================================
-- MIGRATION: Driver App RLS & Permissions
-- Date: 2026-04-21
-- ==========================================

-- 1. Update RLS for transport_trips
-- Allowing 'monitor' and 'motorista' roles to manage trips (start/end)
DROP POLICY IF EXISTS "transport_trips_write" ON public.transport_trips;
CREATE POLICY "transport_trips_write" ON public.transport_trips FOR ALL TO authenticated
USING (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_transporte', 'monitor', 'motorista']))
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_transporte', 'monitor', 'motorista']));

-- 2. Update RLS for transport_attendance
-- Allowing 'monitor' and 'motorista' roles to mark student presence/boarding
DROP POLICY IF EXISTS "transport_attendance_write" ON public.transport_attendance;
CREATE POLICY "transport_attendance_write" ON public.transport_attendance FOR ALL TO authenticated
USING (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_transporte', 'monitor', 'motorista']))
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_transporte', 'monitor', 'motorista']));

-- 3. Notify Driver Assignments (Add comment for clarify)
COMMENT ON POLICY "transport_trips_write" ON public.transport_trips IS 'Allow drivers and monitors to manage trip status';
