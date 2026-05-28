-- Blindagem RLS Lote 9: Corrigir 13 políticas vulneráveis

-- === asset_disposals ===
DROP POLICY IF EXISTS "Authenticated can insert disposals" ON public.asset_disposals;
CREATE POLICY "Staff can insert disposals" ON public.asset_disposals
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar'));

DROP POLICY IF EXISTS "Authenticated can update disposals" ON public.asset_disposals;
CREATE POLICY "Staff can update disposals" ON public.asset_disposals
  FOR UPDATE TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar'));

-- === asset_maintenance ===
DROP POLICY IF EXISTS "Authenticated can insert maintenance" ON public.asset_maintenance;
CREATE POLICY "Staff can insert maintenance" ON public.asset_maintenance
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar'));

DROP POLICY IF EXISTS "Authenticated can update maintenance" ON public.asset_maintenance;
CREATE POLICY "Staff can update maintenance" ON public.asset_maintenance
  FOR UPDATE TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar'));

-- === contract_addendums ===
DROP POLICY IF EXISTS "Authenticated users can insert addendums" ON public.contract_addendums;
CREATE POLICY "Admin roles can insert addendums" ON public.contract_addendums
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'contador'));

-- === document_generation_log (user_id column) ===
DROP POLICY IF EXISTS "Authenticated users can insert doc logs" ON public.document_generation_log;
CREATE POLICY "Users can insert own doc logs" ON public.document_generation_log
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- === gov_api_logs ===
DROP POLICY IF EXISTS "Authenticated can insert gov_api_logs" ON public.gov_api_logs;
CREATE POLICY "Users can insert own gov_api_logs" ON public.gov_api_logs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- === library_reservations (no reserved_by, use student_id scope + role) ===
DROP POLICY IF EXISTS "Authenticated users can insert reservations" ON public.library_reservations;
CREATE POLICY "Authenticated staff can insert reservations" ON public.library_reservations
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'bibliotecario', 'professor', 'secretario_escolar'));

DROP POLICY IF EXISTS "Authenticated users can update reservations" ON public.library_reservations;
CREATE POLICY "Staff can update reservations" ON public.library_reservations
  FOR UPDATE TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'bibliotecario'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'bibliotecario'));

DROP POLICY IF EXISTS "Authenticated users can delete reservations" ON public.library_reservations;
CREATE POLICY "Staff can delete reservations" ON public.library_reservations
  FOR DELETE TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'bibliotecario'));

-- === whatsapp_message_queue ===
DROP POLICY IF EXISTS "Authenticated can insert messages" ON public.whatsapp_message_queue;
CREATE POLICY "Communication roles can insert messages" ON public.whatsapp_message_queue
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar', 'coordenador_pedagogico'));

-- === govbr_auth_states (sem RLS) ===
ALTER TABLE IF EXISTS public.govbr_auth_states ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert govbr_auth_states" ON public.govbr_auth_states
  FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "Anyone can select govbr_auth_states" ON public.govbr_auth_states
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Anyone can delete govbr_auth_states" ON public.govbr_auth_states
  FOR DELETE TO anon, authenticated USING (true);