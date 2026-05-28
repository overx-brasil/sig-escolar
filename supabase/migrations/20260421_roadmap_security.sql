-- ==========================================
-- RLS: 9 FUNCIONALIDADES CRÍTICAS
-- Data: 2026-04-21
-- ==========================================

-- Habilitar RLS em todas as tabelas novas
ALTER TABLE public.whatsapp_cardapio_sends ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.probation_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.probation_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_inventory_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.facility_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.facility_check_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fire_safety_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.iegm_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_hearings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pme_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_rural_status ENABLE ROW LEVEL SECURITY;

-- 1. WHATSAPP CARDÁPIO
CREATE POLICY "Secretaria can manage all whatsapp_cardapio_sends" ON public.whatsapp_cardapio_sends
  FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can view their whatsapp_cardapio_sends" ON public.whatsapp_cardapio_sends
  FOR SELECT TO authenticated USING (school_id = public.get_user_school_id(auth.uid()));

-- 2. ESTÁGIO PROBATÓRIO (Acesso Restrito ao RH/Secretaria)
CREATE POLICY "Secretaria can manage probation" ON public.probation_schedule
  FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Secretaria can manage evaluations" ON public.probation_evaluations
  FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Teachers can view own probation" ON public.probation_schedule
  FOR SELECT TO authenticated USING (teacher_id = auth.uid());

CREATE POLICY "Teachers can view own evaluations" ON public.probation_evaluations
  FOR SELECT TO authenticated USING (teacher_id = auth.uid());

-- 3. ALERTAS DE ESTOQUE
CREATE POLICY "Users can view alerts of their school" ON public.meal_inventory_alerts
  FOR SELECT TO authenticated USING (school_id = public.get_user_school_id(auth.uid()));

CREATE POLICY "Secretaria can manage alerts" ON public.meal_inventory_alerts
  FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- 4. VISTORIAS
CREATE POLICY "Templates are public for authenticated" ON public.facility_check_templates
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage templates" ON public.facility_check_templates
  FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Staff can view checks of their school" ON public.facility_checks
  FOR SELECT TO authenticated USING (school_id = public.get_user_school_id(auth.uid()));

CREATE POLICY "Inspectors can manage checks" ON public.facility_checks
  FOR ALL TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor')
  );

-- 5. BOMBEIROS (AVCB)
CREATE POLICY "Authenticated can view certificates" ON public.fire_safety_certificates
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage certificates" ON public.fire_safety_certificates
  FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- 6. IEG-M (Dados Geográficos Gerais)
CREATE POLICY "All authenticated can view IEG-M" ON public.iegm_data
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage IEG-M" ON public.iegm_data
  FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- 7. AUDIÊNCIAS PÚBLICAS
CREATE POLICY "Public hearings are viewable by all authenticated" ON public.public_hearings
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage hearings" ON public.public_hearings
  FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- 8. PME/PNE
CREATE POLICY "Staff can view PME goals" ON public.pme_goals
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage PME goals" ON public.pme_goals
  FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- 9. TRANSPORTE RURAL
CREATE POLICY "Staff can view rural status" ON public.school_rural_status
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage rural status" ON public.school_rural_status
  FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');
