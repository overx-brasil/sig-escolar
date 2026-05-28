
-- Lote 13 — School-scoping RLS fixes

-- ============================================
-- 1. enrollment_lottery_entries (ERROR)
-- ============================================
DROP POLICY IF EXISTS "Secretaria e diretor podem gerenciar entries" ON public.enrollment_lottery_entries;

CREATE POLICY "Secretaria can manage lottery entries"
  ON public.enrollment_lottery_entries FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can view own school lottery entries"
  ON public.enrollment_lottery_entries FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'diretor'
    AND (
      school_preference_1 = public.get_user_school_id(auth.uid())
      OR school_preference_2 = public.get_user_school_id(auth.uid())
      OR school_preference_3 = public.get_user_school_id(auth.uid())
      OR result_school_id = public.get_user_school_id(auth.uid())
    )
  );

-- ============================================
-- 2. pre_enrollments (ERROR)
-- ============================================
DROP POLICY IF EXISTS "Secretaria can manage pre_enrollments" ON public.pre_enrollments;

CREATE POLICY "Secretaria can manage all pre_enrollments"
  ON public.pre_enrollments FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can view own school pre_enrollments"
  ON public.pre_enrollments FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar')
    AND desired_school_id = public.get_user_school_id(auth.uid())
  );

CREATE POLICY "School staff can update own school pre_enrollments"
  ON public.pre_enrollments FOR UPDATE TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar')
    AND desired_school_id = public.get_user_school_id(auth.uid())
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar')
    AND desired_school_id = public.get_user_school_id(auth.uid())
  );

-- ============================================
-- 3. user_invitations (WARN)
-- ============================================
DROP POLICY IF EXISTS "Admins can manage invitations" ON public.user_invitations;

CREATE POLICY "Secretaria can manage all invitations"
  ON public.user_invitations FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage own school invitations"
  ON public.user_invitations FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'diretor'
    AND school_id = public.get_user_school_id(auth.uid())
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) = 'diretor'
    AND school_id = public.get_user_school_id(auth.uid())
  );

-- ============================================
-- 4. login_history (WARN)
-- ============================================
DROP POLICY IF EXISTS "Users can view own login_history" ON public.login_history;

CREATE POLICY "Users can view own login_history"
  ON public.login_history FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Secretaria can view all login_history"
  ON public.login_history FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can view school login_history"
  ON public.login_history FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'diretor'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = login_history.user_id
      AND p.school_id = public.get_user_school_id(auth.uid())
    )
  );

-- ============================================
-- 5. whatsapp_message_queue (WARN) — no school_id column, restrict INSERT to secretaria only
-- Non-secretaria roles should use Edge Functions for sending messages
-- ============================================
DROP POLICY IF EXISTS "Communication roles can insert messages" ON public.whatsapp_message_queue;

CREATE POLICY "Secretaria can insert messages"
  ON public.whatsapp_message_queue FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );
