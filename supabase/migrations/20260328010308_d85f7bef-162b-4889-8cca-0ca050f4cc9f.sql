
-- Table: asset_maintenance
CREATE TABLE public.asset_maintenance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID REFERENCES public.school_assets(id) ON DELETE CASCADE NOT NULL,
  maintenance_type TEXT NOT NULL DEFAULT 'corretiva',
  description TEXT,
  cost NUMERIC(12,2) DEFAULT 0,
  provider_name TEXT,
  start_date DATE,
  end_date DATE,
  status TEXT DEFAULT 'pendente',
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.asset_maintenance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria sees all maintenance"
  ON public.asset_maintenance FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );

CREATE POLICY "School staff sees own maintenance"
  ON public.asset_maintenance FOR SELECT TO authenticated
  USING (
    asset_id IN (
      SELECT sa.id FROM public.school_assets sa
      WHERE sa.school_id = public.get_user_school_id(auth.uid())
    )
  );

CREATE POLICY "Authenticated can insert maintenance"
  ON public.asset_maintenance FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated can update maintenance"
  ON public.asset_maintenance FOR UPDATE TO authenticated
  USING (true);

-- Table: asset_disposals
CREATE TABLE public.asset_disposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID REFERENCES public.school_assets(id) ON DELETE CASCADE NOT NULL,
  disposal_type TEXT NOT NULL,
  reason TEXT,
  authorization_document TEXT,
  authorized_by TEXT,
  disposal_date DATE DEFAULT CURRENT_DATE,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.asset_disposals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria sees all disposals"
  ON public.asset_disposals FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );

CREATE POLICY "School staff sees own disposals"
  ON public.asset_disposals FOR SELECT TO authenticated
  USING (
    asset_id IN (
      SELECT sa.id FROM public.school_assets sa
      WHERE sa.school_id = public.get_user_school_id(auth.uid())
    )
  );

CREATE POLICY "Authenticated can insert disposals"
  ON public.asset_disposals FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated can update disposals"
  ON public.asset_disposals FOR UPDATE TO authenticated
  USING (true);
