
-- 1. Create spot_user_mappings table
CREATE TABLE IF NOT EXISTS public.spot_user_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  spot_user_id TEXT NOT NULL,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  spot_world_id TEXT,
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT at_least_one_mapping CHECK (student_id IS NOT NULL OR teacher_id IS NOT NULL),
  CONSTRAINT unique_spot_student UNIQUE (spot_user_id, student_id),
  CONSTRAINT unique_spot_teacher UNIQUE (spot_user_id, teacher_id)
);

-- 2. Enable RLS
ALTER TABLE public.spot_user_mappings ENABLE ROW LEVEL SECURITY;

-- RLS: secretaria_educacao/desenvolvedor see all
CREATE POLICY "Master roles can manage spot_user_mappings"
  ON public.spot_user_mappings
  FOR ALL
  TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  );

-- RLS: diretor sees own school
CREATE POLICY "Diretor can view school spot_user_mappings"
  ON public.spot_user_mappings
  FOR SELECT
  TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'diretor'
    AND school_id = public.get_user_school_id(auth.uid())
  );

-- RLS: professor can view own school
CREATE POLICY "Professor can view school spot_user_mappings"
  ON public.spot_user_mappings
  FOR SELECT
  TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'professor'
    AND school_id = public.get_user_school_id(auth.uid())
  );

-- 3. Add source column to attendance
ALTER TABLE public.attendance ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'manual';
