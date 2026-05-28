
-- Lote 13d — Remove residual USING(true) policies

-- 1. contract_addendums — remove USING(true) (scoped policy already exists)
DROP POLICY IF EXISTS "Authenticated users can view addendums" ON public.contract_addendums;

-- 2. outsourced_kitchens — remove USING(true) (scoped policy already exists)
DROP POLICY IF EXISTS "Authenticated can read outsourced_kitchens" ON public.outsourced_kitchens;

-- 3. expenses — no school_id; restrict to secretaria + roles that manage finances
DROP POLICY IF EXISTS "Authenticated can view expenses" ON public.expenses;
CREATE POLICY "Finance roles can view expenses"
  ON public.expenses FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'contador', 'conselheiro_fundeb')
  );
