
-- Communications / Announcements table
CREATE TABLE public.communications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL,
  school_id uuid REFERENCES public.schools(id) ON DELETE SET NULL,
  title text NOT NULL,
  message text NOT NULL,
  priority text NOT NULL DEFAULT 'normal',
  target_roles text[] NOT NULL DEFAULT '{}',
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.communications ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Authenticated can view communications"
  ON public.communications FOR SELECT TO authenticated
  USING (
    is_published = true
    AND (
      -- global (no school filter) or user's school
      school_id IS NULL
      OR school_id = get_user_school_id(auth.uid())
      OR get_user_role(auth.uid()) = 'secretaria_educacao'
    )
    AND (
      -- no role filter or user's role matches
      target_roles = '{}'
      OR get_user_role(auth.uid()) = ANY(target_roles)
      OR get_user_role(auth.uid()) = 'secretaria_educacao'
    )
  );

CREATE POLICY "Secretaria can manage all communications"
  ON public.communications FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage school communications"
  ON public.communications FOR ALL TO authenticated
  USING (
    get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar')
    AND (school_id = get_user_school_id(auth.uid()) OR school_id IS NULL)
  )
  WITH CHECK (
    get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar')
    AND (school_id = get_user_school_id(auth.uid()))
  );

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.communications;
