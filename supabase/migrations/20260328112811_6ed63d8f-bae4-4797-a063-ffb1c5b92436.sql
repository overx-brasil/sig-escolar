
-- Lote 13b — Fix USING(true) on 3 tables

-- 1. council_documents — restrict SELECT to council roles
DROP POLICY IF EXISTS "Authenticated users can view council documents" ON public.council_documents;
CREATE POLICY "Council roles can view council documents"
  ON public.council_documents FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'presidente_cme', 'presidente_cae', 'conselheiro_fundeb')
  );

-- 2. contract_addendums — restrict SELECT to school-scoped via contract
DROP POLICY IF EXISTS "Authenticated users can view contract addendums" ON public.contract_addendums;
CREATE POLICY "School scoped view contract addendums"
  ON public.contract_addendums FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
    OR EXISTS (
      SELECT 1 FROM public.contracts c
      WHERE c.id = contract_addendums.contract_id
      AND c.school_id = public.get_user_school_id(auth.uid())
    )
  );

-- 3. outsourced_kitchens — restrict SELECT to operational roles
DROP POLICY IF EXISTS "Authenticated users can view outsourced kitchens" ON public.outsourced_kitchens;
CREATE POLICY "Operational roles can view outsourced kitchens"
  ON public.outsourced_kitchens FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'nutricionista')
  );
