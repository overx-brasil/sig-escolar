
-- Table: student_observations
CREATE TABLE public.student_observations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  teacher_id uuid NOT NULL,
  class_id uuid REFERENCES public.classes(id) ON DELETE CASCADE NOT NULL,
  observation text NOT NULL,
  category text NOT NULL DEFAULT 'Comportamento',
  is_private boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.student_observations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers can manage own observations"
ON public.student_observations FOR ALL TO authenticated
USING (teacher_id = auth.uid())
WITH CHECK (teacher_id = auth.uid());

CREATE POLICY "School staff can view school observations"
ON public.student_observations FOR SELECT TO authenticated
USING (
  (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar', 'secretaria_educacao'))
  AND EXISTS (
    SELECT 1 FROM classes c WHERE c.id = student_observations.class_id AND c.school_id = get_user_school_id(auth.uid())
  )
);

CREATE POLICY "Secretaria can view all observations"
ON public.student_observations FOR SELECT TO authenticated
USING (get_user_role(auth.uid()) = 'secretaria_educacao');

-- Table: teacher_gamification
CREATE TABLE public.teacher_gamification (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_user_id uuid NOT NULL,
  points integer NOT NULL DEFAULT 0,
  level integer NOT NULL DEFAULT 1,
  streak_days integer NOT NULL DEFAULT 0,
  last_activity_date date,
  badges jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(teacher_user_id)
);

ALTER TABLE public.teacher_gamification ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers can view own gamification"
ON public.teacher_gamification FOR SELECT TO authenticated
USING (teacher_user_id = auth.uid());

CREATE POLICY "Teachers can upsert own gamification"
ON public.teacher_gamification FOR INSERT TO authenticated
WITH CHECK (teacher_user_id = auth.uid());

CREATE POLICY "Teachers can update own gamification"
ON public.teacher_gamification FOR UPDATE TO authenticated
USING (teacher_user_id = auth.uid())
WITH CHECK (teacher_user_id = auth.uid());

CREATE POLICY "Secretaria can view all gamification"
ON public.teacher_gamification FOR SELECT TO authenticated
USING (get_user_role(auth.uid()) = 'secretaria_educacao');

-- Storage bucket for student photos
INSERT INTO storage.buckets (id, name, public) VALUES ('student-photos', 'student-photos', true);

CREATE POLICY "Anyone can view student photos"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'student-photos');

CREATE POLICY "Authenticated can upload student photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'student-photos');

CREATE POLICY "Authenticated can update student photos"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'student-photos')
WITH CHECK (bucket_id = 'student-photos');
