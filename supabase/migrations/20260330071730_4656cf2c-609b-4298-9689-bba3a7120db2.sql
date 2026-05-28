
CREATE TABLE public.pdde_adherence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_key TEXT NOT NULL,
  adhered BOOLEAN DEFAULT false,
  academic_year INTEGER DEFAULT 2026,
  updated_at TIMESTAMPTZ DEFAULT now(),
  updated_by UUID REFERENCES public.profiles(id),
  UNIQUE(program_key, academic_year)
);

ALTER TABLE public.pdde_adherence ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read pdde_adherence"
  ON public.pdde_adherence FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert pdde_adherence"
  ON public.pdde_adherence FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update pdde_adherence"
  ON public.pdde_adherence FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
