
-- Migration 3: communication_reads + columns on communications
CREATE TABLE IF NOT EXISTS public.communication_reads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  communication_id UUID REFERENCES public.communications(id) ON DELETE CASCADE NOT NULL,
  user_id UUID NOT NULL,
  read_at TIMESTAMPTZ DEFAULT now(),
  read_confirmed BOOLEAN DEFAULT false,
  confirmed_at TIMESTAMPTZ,
  CONSTRAINT uq_comm_read UNIQUE(communication_id, user_id)
);

ALTER TABLE public.communication_reads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own reads" ON public.communication_reads FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can insert own reads" ON public.communication_reads FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own reads" ON public.communication_reads FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Master can read all reads" ON public.communication_reads FOR SELECT TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor'));

ALTER TABLE public.communications
  ADD COLUMN IF NOT EXISTS requires_read_confirmation BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS hide_content_until_confirmed BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS content_preview TEXT;
