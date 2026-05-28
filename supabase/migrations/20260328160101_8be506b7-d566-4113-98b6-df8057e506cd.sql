
-- 1. Create lesson_modules table
CREATE TABLE IF NOT EXISTS public.lesson_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
  cover_image_url TEXT,
  display_order INT DEFAULT 0,
  is_published BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Create lesson_progress table
CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.remote_lessons(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'not_started',
  watched_seconds INT DEFAULT 0,
  completed_at TIMESTAMPTZ,
  last_accessed_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(student_id, lesson_id)
);

-- 3. Add columns to remote_lessons
ALTER TABLE public.remote_lessons ADD COLUMN IF NOT EXISTS module_id UUID REFERENCES public.lesson_modules(id) ON DELETE SET NULL;
ALTER TABLE public.remote_lessons ADD COLUMN IF NOT EXISTS display_order INT DEFAULT 0;
ALTER TABLE public.remote_lessons ADD COLUMN IF NOT EXISTS duration_minutes INT;
ALTER TABLE public.remote_lessons ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;

-- 4. RLS for lesson_modules
ALTER TABLE public.lesson_modules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lesson_modules_select" ON public.lesson_modules
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "lesson_modules_insert" ON public.lesson_modules
  FOR INSERT TO authenticated WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor','diretor','coordenador_pedagogico','professor')
  );

CREATE POLICY "lesson_modules_update" ON public.lesson_modules
  FOR UPDATE TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor','diretor','coordenador_pedagogico','professor')
  );

CREATE POLICY "lesson_modules_delete" ON public.lesson_modules
  FOR DELETE TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor','diretor','coordenador_pedagogico','professor')
  );

-- 5. RLS for lesson_progress
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lesson_progress_select" ON public.lesson_progress
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "lesson_progress_insert" ON public.lesson_progress
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "lesson_progress_update" ON public.lesson_progress
  FOR UPDATE TO authenticated USING (true);

-- 6. Enable realtime for lesson_progress
ALTER PUBLICATION supabase_realtime ADD TABLE public.lesson_progress;
