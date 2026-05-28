-- ============================================================================
-- SPRINT SEC: CORREÇÕES DE ROW LEVEL SECURITY (RLS)
-- ============================================================================
-- Correção de isolamento lateral para diretores (Vistorias)
-- Criação de helpers e políticas para acesso Multi-Município de Consultores
-- ============================================================================

BEGIN;

-- 1. CORREÇÃO DE VAZAMENTO LATERAL EM VISTORIAS (facility_checks)
DROP POLICY IF EXISTS "Inspectors can manage checks" ON public.facility_checks;

CREATE POLICY "Inspectors can manage checks" ON public.facility_checks
  FOR ALL TO authenticated USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
    OR (
      public.get_user_role(auth.uid()) = 'diretor' 
      AND school_id = public.get_user_school_id(auth.uid())
    )
  );

-- 2. FUNÇÃO HELPER PARA CONSULTORES
-- Verifica se o usuário autenticado é um consultor que gerencia o municipio_id
CREATE OR REPLACE FUNCTION public.is_consultor_of_municipio(uid UUID, target_municipio_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.partner_profiles pp
    JOIN public.partner_municipios pm ON pm.partner_id = pp.id
    WHERE pp.user_id = uid 
      AND pp.tipo = 'consultor'
      AND pm.municipio_id = target_municipio_id
      AND pp.is_active = true
  );
$$;

-- 3. ATUALIZAÇÃO DE ACESSO PARA CONSULTORES

-- 3.1 Facility Checks (Vistorias)
CREATE POLICY "Consultores podem ver vistorias de sua carteira" ON public.facility_checks
  FOR SELECT TO authenticated USING (
    public.get_user_role(auth.uid()) = 'consultor' AND 
    public.is_consultor_of_municipio(auth.uid(), school_id)
  );

-- 3.2 Lesson Plans (Planejamento Pedagógico)
CREATE POLICY "Consultores podem ver planos de aula de sua carteira" ON public.lesson_plans
  FOR SELECT TO authenticated USING (
    public.get_user_role(auth.uid()) = 'consultor' AND 
    public.is_consultor_of_municipio(auth.uid(), school_id)
  );

-- 3.3 Students (Alunos)
CREATE POLICY "Consultores podem ver alunos de sua carteira" ON public.students
  FOR SELECT TO authenticated USING (
    public.get_user_role(auth.uid()) = 'consultor' AND 
    public.is_consultor_of_municipio(auth.uid(), school_id)
  );

-- 3.4 Schools (Municípios/Escolas)
CREATE POLICY "Consultores podem ver escolas de sua carteira" ON public.schools
  FOR SELECT TO authenticated USING (
    public.get_user_role(auth.uid()) = 'consultor' AND 
    public.is_consultor_of_municipio(auth.uid(), id)
  );

-- 3.5 Profiles (Perfis para gerenciar acessos e auditoria na sua carteira)
CREATE POLICY "Consultores podem ver perfis de sua carteira" ON public.profiles
  FOR SELECT TO authenticated USING (
    public.get_user_role(auth.uid()) = 'consultor' AND 
    public.is_consultor_of_municipio(auth.uid(), school_id)
  );

COMMIT;
