
ALTER TABLE public.eca_compliance_items ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id);

-- Drop existing policies to recreate
DROP POLICY IF EXISTS "eca_compliance_items_select" ON public.eca_compliance_items;
DROP POLICY IF EXISTS "eca_compliance_items_insert" ON public.eca_compliance_items;
DROP POLICY IF EXISTS "Authenticated users can view compliance items" ON public.eca_compliance_items;
DROP POLICY IF EXISTS "Secretaria can insert compliance items" ON public.eca_compliance_items;
DROP POLICY IF EXISTS "Secretaria can update compliance items" ON public.eca_compliance_items;

-- Select: master sees all, others filter by school
CREATE POLICY "eca_compliance_items_select" ON public.eca_compliance_items
FOR SELECT TO authenticated
USING (
  public.get_user_role(auth.uid()) = 'secretaria_educacao'
  OR school_id = public.get_user_school_id(auth.uid())
);

-- Insert: master or matching school
CREATE POLICY "eca_compliance_items_insert" ON public.eca_compliance_items
FOR INSERT TO authenticated
WITH CHECK (
  public.get_user_role(auth.uid()) = 'secretaria_educacao'
  OR school_id = public.get_user_school_id(auth.uid())
);

-- Update: master or matching school
CREATE POLICY "eca_compliance_items_update" ON public.eca_compliance_items
FOR UPDATE TO authenticated
USING (
  public.get_user_role(auth.uid()) = 'secretaria_educacao'
  OR school_id = public.get_user_school_id(auth.uid())
);
