
-- AI Credits table for managing consultation credits per user
CREATE TABLE IF NOT EXISTS public.ai_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  credits_total INTEGER NOT NULL DEFAULT 20,
  credits_used INTEGER NOT NULL DEFAULT 0,
  plan_type TEXT NOT NULL DEFAULT 'free',
  period_start DATE NOT NULL DEFAULT date_trunc('month', now())::date,
  period_end DATE NOT NULL DEFAULT (date_trunc('month', now()) + interval '1 month' - interval '1 day')::date,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, period_start)
);

-- Enable RLS
ALTER TABLE public.ai_credits ENABLE ROW LEVEL SECURITY;

-- Users can read their own credits
CREATE POLICY "Users can view own credits"
  ON public.ai_credits FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Desenvolvedor can view all credits (for admin panel)
CREATE POLICY "Dev can view all credits"
  ON public.ai_credits FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'desenvolvedor'
  );

-- Desenvolvedor can update credits (add credits manually)
CREATE POLICY "Dev can update credits"
  ON public.ai_credits FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'desenvolvedor'
  );

-- Desenvolvedor can insert credits
CREATE POLICY "Dev can insert credits"
  ON public.ai_credits FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'desenvolvedor'
  );

-- Service role can do everything (for edge functions)
-- (service role bypasses RLS by default)

-- Trigger to auto-update updated_at
CREATE TRIGGER update_ai_credits_updated_at
  BEFORE UPDATE ON public.ai_credits
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
