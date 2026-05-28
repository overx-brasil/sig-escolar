
-- Fix infinite recursion: create security definer function for role checks
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = _user_id LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_user_school_id(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT school_id FROM public.profiles WHERE id = _user_id LIMIT 1;
$$;

-- Students
CREATE TABLE public.students (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id) NOT NULL,
  enrollment_number TEXT,
  full_name TEXT NOT NULL,
  social_name TEXT,
  birth_date DATE NOT NULL,
  gender TEXT CHECK (gender IN ('M', 'F', 'Outro')),
  marital_status TEXT,
  rg TEXT,
  cpf TEXT,
  birth_certificate_number TEXT,
  birth_certificate_book TEXT,
  birth_certificate_page TEXT,
  birth_certificate_registry TEXT,
  nationality TEXT DEFAULT 'Brasileira',
  naturalness_state TEXT,
  naturalness_city TEXT,
  race_color TEXT CHECK (race_color IN ('Branca', 'Preta', 'Parda', 'Amarela', 'Indígena', 'Não declarada')),
  religion TEXT,
  weight DECIMAL,
  height DECIMAL,
  has_disability BOOLEAN DEFAULT false,
  disability_type TEXT,
  disability_cid TEXT,
  medical_report_url TEXT,
  accessibility_needs TEXT,
  address_cep TEXT,
  address_street TEXT,
  address_number TEXT,
  address_complement TEXT,
  address_neighborhood TEXT,
  address_city TEXT DEFAULT 'Santa Quitéria',
  address_state TEXT DEFAULT 'CE',
  zone TEXT CHECK (zone IN ('Urbana', 'Rural')),
  phone TEXT,
  email TEXT,
  father_name TEXT,
  father_cpf TEXT,
  father_phone TEXT,
  mother_name TEXT,
  mother_cpf TEXT,
  mother_phone TEXT,
  guardian_name TEXT,
  guardian_cpf TEXT,
  guardian_phone TEXT,
  guardian_email TEXT,
  guardian_profession TEXT,
  guardian_workplace TEXT,
  nis_number TEXT,
  receives_bolsa_familia BOOLEAN DEFAULT false,
  receives_uniform BOOLEAN DEFAULT false,
  benefits TEXT,
  photo_url TEXT,
  educacenso_id TEXT,
  situation TEXT DEFAULT 'Ativo' CHECK (situation IN ('Ativo', 'Transferido', 'Evadido', 'Desistente', 'Aprovado', 'Reprovado', 'Aprovado pelo Conselho', 'Classificado', 'Reclassificado')),
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Classes
CREATE TABLE public.classes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id) NOT NULL,
  academic_year INTEGER NOT NULL DEFAULT 2026,
  name TEXT NOT NULL,
  grade TEXT NOT NULL,
  education_level TEXT NOT NULL CHECK (education_level IN ('Creche', 'Pré-escola', 'Fund. 1', 'Fund. 2', 'EJA')),
  shift TEXT NOT NULL CHECK (shift IN ('Matutino', 'Vespertino', 'Noturno', 'Integral')),
  start_time TIME,
  end_time TIME,
  break_time TIME,
  max_students INTEGER DEFAULT 30,
  regente_teacher_id UUID,
  room TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Subjects
CREATE TABLE public.subjects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT,
  education_level TEXT,
  is_active BOOLEAN DEFAULT true
);

-- Enrollments
CREATE TABLE public.enrollments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  class_id UUID REFERENCES public.classes(id) NOT NULL,
  academic_year INTEGER NOT NULL DEFAULT 2026,
  enrollment_date DATE DEFAULT CURRENT_DATE,
  status TEXT DEFAULT 'Matriculado' CHECK (status IN ('Matriculado', 'Transferido', 'Remanejado', 'Desistente', 'Evadido', 'Aprovado', 'Reprovado', 'Aprovado Conselho')),
  sort_order INTEGER,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(student_id, class_id, academic_year)
);

-- Attendance
CREATE TABLE public.attendance (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  class_id UUID REFERENCES public.classes(id) NOT NULL,
  subject_id UUID REFERENCES public.subjects(id),
  date DATE NOT NULL,
  status TEXT DEFAULT 'Presente' CHECK (status IN ('Presente', 'Falta', 'Falta Justificada')),
  justification TEXT,
  teacher_id UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(student_id, class_id, date, subject_id)
);

-- Grades
CREATE TABLE public.grades (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  class_id UUID REFERENCES public.classes(id) NOT NULL,
  subject_id UUID REFERENCES public.subjects(id) NOT NULL,
  evaluation_period TEXT NOT NULL,
  grade_value DECIMAL,
  grade_concept TEXT,
  grade_descriptive TEXT,
  recovery_grade DECIMAL,
  final_grade DECIMAL,
  final_status TEXT CHECK (final_status IN ('Aprovado', 'Reprovado', 'Aprovado Conselho', 'Em Curso', 'Recuperação')),
  teacher_id UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Class Schedule
CREATE TABLE public.class_schedule (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  class_id UUID REFERENCES public.classes(id) NOT NULL,
  subject_id UUID REFERENCES public.subjects(id) NOT NULL,
  teacher_id UUID,
  day_of_week INTEGER CHECK (day_of_week BETWEEN 1 AND 6),
  slot_number INTEGER CHECK (slot_number BETWEEN 1 AND 10),
  start_time TIME,
  end_time TIME,
  valid_from DATE,
  valid_until DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_schedule ENABLE ROW LEVEL SECURITY;

-- RLS: Students
CREATE POLICY "Secretaria can manage all students" ON public.students
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can view their students" ON public.students
  FOR SELECT TO authenticated
  USING (school_id = public.get_user_school_id(auth.uid()));

CREATE POLICY "School staff can manage their students" ON public.students
  FOR ALL TO authenticated
  USING (
    school_id = public.get_user_school_id(auth.uid()) AND
    public.get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar')
  )
  WITH CHECK (
    school_id = public.get_user_school_id(auth.uid()) AND
    public.get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar')
  );

-- RLS: Classes
CREATE POLICY "Secretaria can manage all classes" ON public.classes
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can view their classes" ON public.classes
  FOR SELECT TO authenticated
  USING (school_id = public.get_user_school_id(auth.uid()));

CREATE POLICY "School staff can manage their classes" ON public.classes
  FOR ALL TO authenticated
  USING (
    school_id = public.get_user_school_id(auth.uid()) AND
    public.get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar')
  )
  WITH CHECK (
    school_id = public.get_user_school_id(auth.uid()) AND
    public.get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar')
  );

-- RLS: Subjects (read all, manage by secretaria)
CREATE POLICY "All authenticated can view subjects" ON public.subjects
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage subjects" ON public.subjects
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- RLS: Enrollments
CREATE POLICY "Secretaria can manage all enrollments" ON public.enrollments
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can view their enrollments" ON public.enrollments
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = class_id AND c.school_id = public.get_user_school_id(auth.uid())
    )
  );

CREATE POLICY "School staff can manage their enrollments" ON public.enrollments
  FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND
    EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = class_id AND c.school_id = public.get_user_school_id(auth.uid())
    )
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND
    EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = class_id AND c.school_id = public.get_user_school_id(auth.uid())
    )
  );

-- RLS: Attendance
CREATE POLICY "Secretaria can manage all attendance" ON public.attendance
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can view their attendance" ON public.attendance
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = class_id AND c.school_id = public.get_user_school_id(auth.uid())
    )
  );

CREATE POLICY "Teachers can manage attendance" ON public.attendance
  FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('professor', 'diretor', 'secretario_escolar') AND
    EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = class_id AND c.school_id = public.get_user_school_id(auth.uid())
    )
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('professor', 'diretor', 'secretario_escolar') AND
    EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = class_id AND c.school_id = public.get_user_school_id(auth.uid())
    )
  );

-- RLS: Grades
CREATE POLICY "Secretaria can manage all grades" ON public.grades
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can view their grades" ON public.grades
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = class_id AND c.school_id = public.get_user_school_id(auth.uid())
    )
  );

CREATE POLICY "Teachers can manage grades" ON public.grades
  FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('professor', 'diretor', 'secretario_escolar') AND
    EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = class_id AND c.school_id = public.get_user_school_id(auth.uid())
    )
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('professor', 'diretor', 'secretario_escolar') AND
    EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = class_id AND c.school_id = public.get_user_school_id(auth.uid())
    )
  );

-- RLS: Class Schedule
CREATE POLICY "Secretaria can manage all schedules" ON public.class_schedule
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can view their schedules" ON public.class_schedule
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = class_id AND c.school_id = public.get_user_school_id(auth.uid())
    )
  );

-- Also fix existing profiles policies to use security definer functions
DROP POLICY IF EXISTS "Secretaria can view all profiles" ON public.profiles;
CREATE POLICY "Secretaria can view all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

DROP POLICY IF EXISTS "Secretaria can view audit log" ON public.audit_log;
CREATE POLICY "Secretaria can view audit log" ON public.audit_log
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

DROP POLICY IF EXISTS "Secretaria can manage schools" ON public.schools;
CREATE POLICY "Secretaria can manage schools" ON public.schools
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- Updated_at trigger for students
CREATE TRIGGER update_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed subjects
INSERT INTO public.subjects (name, code, education_level) VALUES
  ('Português', 'PORT', 'Fund. 1'),
  ('Matemática', 'MAT', 'Fund. 1'),
  ('Ciências', 'CIE', 'Fund. 1'),
  ('História', 'HIS', 'Fund. 1'),
  ('Geografia', 'GEO', 'Fund. 1'),
  ('Educação Física', 'EDF', 'Fund. 1'),
  ('Artes', 'ART', 'Fund. 1'),
  ('Ensino Religioso', 'REL', 'Fund. 1'),
  ('Inglês', 'ING', 'Fund. 2'),
  ('Português', 'PORT', 'Fund. 2'),
  ('Matemática', 'MAT', 'Fund. 2'),
  ('Ciências', 'CIE', 'Fund. 2'),
  ('História', 'HIS', 'Fund. 2'),
  ('Geografia', 'GEO', 'Fund. 2'),
  ('Educação Física', 'EDF', 'Fund. 2'),
  ('Artes', 'ART', 'Fund. 2');
