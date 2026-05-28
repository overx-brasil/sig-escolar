
-- Bens Patrimoniais
CREATE TABLE IF NOT EXISTS public.school_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  asset_number TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'moveis',
  acquisition_date DATE,
  acquisition_value NUMERIC(14,2) DEFAULT 0,
  current_value NUMERIC(14,2) DEFAULT 0,
  useful_life_years INT DEFAULT 10,
  depreciation_rate NUMERIC(5,2) DEFAULT 10.0,
  status TEXT DEFAULT 'em_uso',
  location TEXT,
  responsible_name TEXT,
  responsible_role TEXT,
  supplier_name TEXT,
  invoice_number TEXT,
  serial_number TEXT,
  brand TEXT,
  model TEXT,
  condition TEXT DEFAULT 'bom',
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.school_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff manage assets"
  ON public.school_assets FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador','secretario_escolar')
    AND (school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador','secretario_escolar')
  );

-- Transferências de Bens
CREATE TABLE IF NOT EXISTS public.asset_transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID REFERENCES public.school_assets(id) ON DELETE CASCADE NOT NULL,
  from_school_id UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  to_school_id UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  transfer_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reason TEXT,
  authorized_by TEXT,
  status TEXT DEFAULT 'pendente',
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.asset_transfers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff manage asset transfers"
  ON public.asset_transfers FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador')
    AND (
      from_school_id = public.get_user_school_id(auth.uid())
      OR to_school_id = public.get_user_school_id(auth.uid())
      OR public.get_user_role(auth.uid()) = 'secretaria_educacao'
    )
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador')
  );
