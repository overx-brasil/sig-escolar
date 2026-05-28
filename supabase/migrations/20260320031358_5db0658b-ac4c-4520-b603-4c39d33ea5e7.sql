
-- Fix login_history insert policy to be user-scoped
DROP POLICY "Authenticated can insert login_history" ON public.login_history;
CREATE POLICY "Users can insert own login_history" ON public.login_history FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
