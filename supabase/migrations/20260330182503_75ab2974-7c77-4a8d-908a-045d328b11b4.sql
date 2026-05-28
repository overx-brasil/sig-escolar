-- Tabela de mapeamento SIG ↔ Spot Virtual entities
CREATE TABLE IF NOT EXISTS public.spot_entities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL DEFAULT 'dashboard',
  spot_entity_id text NOT NULL,
  spot_world_id text NOT NULL,
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE,
  class_id uuid REFERENCES public.classes(id) ON DELETE SET NULL,
  label text,
  metadata jsonb DEFAULT '{}',
  is_active boolean DEFAULT true,
  last_synced_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.spot_entities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sec_edu_full_access" ON public.spot_entities
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "diretor_own_school" ON public.spot_entities
  FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'diretor'
    AND school_id = public.get_user_school_id(auth.uid())
  );

CREATE INDEX IF NOT EXISTS idx_spot_entities_school ON public.spot_entities(school_id);
CREATE INDEX IF NOT EXISTS idx_spot_entities_type ON public.spot_entities(entity_type);