
-- Contratos
CREATE TABLE IF NOT EXISTS public.contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  contract_number TEXT NOT NULL,
  supplier_name TEXT NOT NULL,
  supplier_cnpj TEXT,
  object TEXT NOT NULL,
  total_value NUMERIC(14,2) DEFAULT 0,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT DEFAULT 'vigente',
  modality TEXT,
  bidding_process_id UUID,
  warranty_end_date DATE,
  payment_terms TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff manage contracts"
  ON public.contracts FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador')
    AND (school_id IS NULL OR school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador')
  );

-- Processos Licitatórios
CREATE TABLE IF NOT EXISTS public.bidding_processes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  process_number TEXT NOT NULL,
  modality TEXT NOT NULL DEFAULT 'pregao_eletronico',
  object TEXT NOT NULL,
  estimated_value NUMERIC(14,2) DEFAULT 0,
  awarded_value NUMERIC(14,2),
  awarded_supplier TEXT,
  awarded_cnpj TEXT,
  status TEXT DEFAULT 'em_elaboracao',
  opening_date DATE,
  judgment_date DATE,
  legal_basis TEXT DEFAULT 'Lei 14.133/2021',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.bidding_processes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff manage bidding processes"
  ON public.bidding_processes FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador')
    AND (school_id IS NULL OR school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador')
  );

-- FK do contrato para licitação
ALTER TABLE public.contracts
  ADD CONSTRAINT contracts_bidding_process_id_fkey
  FOREIGN KEY (bidding_process_id) REFERENCES public.bidding_processes(id) ON DELETE SET NULL;
