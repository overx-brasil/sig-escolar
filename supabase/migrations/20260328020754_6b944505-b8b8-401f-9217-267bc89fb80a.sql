
CREATE TABLE IF NOT EXISTS public.contract_addendums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  addendum_number INTEGER NOT NULL DEFAULT 1,
  type TEXT NOT NULL DEFAULT 'prazo',
  description TEXT,
  new_end_date DATE,
  value_change NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID
);

ALTER TABLE public.contract_addendums ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view addendums"
  ON public.contract_addendums FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert addendums"
  ON public.contract_addendums FOR INSERT TO authenticated WITH CHECK (true);

ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS fiscal_name TEXT;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS fiscal_cpf TEXT;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS published_pncp BOOLEAN DEFAULT false;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS guarantee_type TEXT;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS guarantee_value NUMERIC DEFAULT 0;
