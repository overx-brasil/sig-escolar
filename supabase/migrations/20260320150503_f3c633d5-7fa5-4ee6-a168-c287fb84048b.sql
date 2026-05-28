-- Fix overly permissive INSERT policies by scoping to authenticated user
DROP POLICY "Authenticated can insert usage log" ON public.ai_agent_usage_log;
CREATE POLICY "Authenticated can insert usage log" ON public.ai_agent_usage_log
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY "Authenticated can insert feedback" ON public.ai_agent_feedback;
CREATE POLICY "Authenticated can insert feedback" ON public.ai_agent_feedback
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.ai_agent_conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid())
  );