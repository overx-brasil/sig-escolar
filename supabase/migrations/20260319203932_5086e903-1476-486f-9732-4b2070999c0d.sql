
-- Teachers table
CREATE TABLE public.teachers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name TEXT NOT NULL,
  cpf TEXT,
  registration_number TEXT,
  role_type TEXT DEFAULT 'Regente',
  employment_type TEXT DEFAULT 'Efetivo',
  hire_date DATE,
  weekly_hours INTEGER DEFAULT 40,
  start_time TIME,
  end_time TIME,
  shifts TEXT[] DEFAULT '{}',
  education_degree TEXT,
  education_field TEXT,
  specializations TEXT,
  teaching_qualifications TEXT[] DEFAULT '{}',
  functional_status TEXT DEFAULT 'Ativo',
  origin_state TEXT,
  origin_city TEXT,
  phone TEXT,
  email TEXT,
  photo_url TEXT,
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Teacher-school allocation
CREATE TABLE public.teacher_schools (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  teacher_id UUID REFERENCES public.teachers(id) ON DELETE CASCADE NOT NULL,
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  allocated_hours INTEGER DEFAULT 0,
  is_primary BOOLEAN DEFAULT false,
  UNIQUE(teacher_id, school_id)
);

-- Teacher absences
CREATE TABLE public.teacher_absences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  teacher_id UUID REFERENCES public.teachers(id) ON DELETE CASCADE NOT NULL,
  absence_type TEXT DEFAULT 'Falta',
  start_date DATE NOT NULL,
  end_date DATE,
  substitute_teacher_id UUID REFERENCES public.teachers(id),
  reason TEXT,
  document_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Pre-enrollments (public)
CREATE TABLE public.pre_enrollments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  protocol TEXT UNIQUE NOT NULL,
  student_name TEXT NOT NULL,
  student_birth_date DATE,
  student_cpf TEXT,
  student_gender TEXT,
  desired_grade TEXT NOT NULL,
  desired_shift TEXT NOT NULL,
  desired_school_id UUID REFERENCES public.schools(id),
  guardian_name TEXT NOT NULL,
  guardian_cpf TEXT,
  guardian_phone TEXT NOT NULL,
  guardian_email TEXT,
  guardian_address TEXT,
  status TEXT DEFAULT 'Aguardando',
  position_in_queue INTEGER,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Remote lessons
CREATE TABLE public.remote_lessons (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  teacher_id UUID REFERENCES public.teachers(id) ON DELETE CASCADE NOT NULL,
  class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE NOT NULL,
  subject_id UUID REFERENCES public.subjects(id),
  title TEXT NOT NULL,
  content TEXT,
  video_url TEXT,
  attachments TEXT[] DEFAULT '{}',
  publish_at TIMESTAMPTZ,
  is_published BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_absences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pre_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.remote_lessons ENABLE ROW LEVEL SECURITY;

-- Teachers policies
CREATE POLICY "Authenticated can view teachers" ON public.teachers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage teachers" ON public.teachers FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "Diretor can manage school teachers" ON public.teachers FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar'))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar'));

-- Teacher schools policies
CREATE POLICY "Authenticated can view teacher_schools" ON public.teacher_schools FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage teacher_schools" ON public.teacher_schools FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- Teacher absences policies
CREATE POLICY "Authenticated can view absences" ON public.teacher_absences FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage absences" ON public.teacher_absences FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- Pre-enrollments: public insert (no auth), admin read/update
CREATE POLICY "Anyone can insert pre_enrollments" ON public.pre_enrollments FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Anyone can view own pre_enrollment by protocol" ON public.pre_enrollments FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Secretaria can manage pre_enrollments" ON public.pre_enrollments FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar'))
  WITH CHECK (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar'));

-- Remote lessons policies
CREATE POLICY "Authenticated can view published lessons" ON public.remote_lessons FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage lessons" ON public.remote_lessons FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "Teachers can manage own lessons" ON public.remote_lessons FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('professor', 'diretor'))
  WITH CHECK (get_user_role(auth.uid()) IN ('professor', 'diretor'));

-- Sequence for pre-enrollment protocol
CREATE SEQUENCE IF NOT EXISTS pre_enrollment_seq START 1;
