
-- BLOCO 7: LGPD + Segurança

-- A: LGPD consent columns on profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS lgpd_accepted BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS lgpd_accepted_at TIMESTAMPTZ;

-- B: Support tickets for LGPD data deletion requests
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL DEFAULT 'Geral',
  subject TEXT NOT NULL,
  description TEXT,
  student_id UUID REFERENCES public.students(id),
  requested_by UUID REFERENCES public.profiles(id),
  status TEXT NOT NULL DEFAULT 'Aberto',
  created_at TIMESTAMPTZ DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES public.profiles(id)
);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- Creator can insert and view own tickets
CREATE POLICY "Users can insert own tickets" ON public.support_tickets
  FOR INSERT TO authenticated
  WITH CHECK (requested_by = auth.uid());

CREATE POLICY "Users can view own tickets" ON public.support_tickets
  FOR SELECT TO authenticated
  USING (requested_by = auth.uid() OR get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Secretaria can manage all tickets" ON public.support_tickets
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
