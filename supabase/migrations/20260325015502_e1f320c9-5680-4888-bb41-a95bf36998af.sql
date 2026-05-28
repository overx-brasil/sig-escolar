
CREATE TABLE IF NOT EXISTS public.uniform_exchanges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  item_id UUID REFERENCES public.uniform_items(id) ON DELETE CASCADE NOT NULL,
  exchange_type TEXT NOT NULL DEFAULT 'troca',
  old_size TEXT,
  new_size TEXT,
  reason TEXT,
  exchange_date DATE NOT NULL DEFAULT CURRENT_DATE,
  processed_by UUID,
  status TEXT NOT NULL DEFAULT 'pendente',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.uniform_exchanges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view exchanges"
  ON public.uniform_exchanges FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert exchanges"
  ON public.uniform_exchanges FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update exchanges"
  ON public.uniform_exchanges FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
