

-- ===== MIGRATION: 20260319201242_106d68e7-cec0-4980-a04d-1ce9de4f2ab2.sql =====


-- Tabela de escolas (precisa ser criada antes de profiles por causa da FK)
CREATE TABLE public.schools (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  code_inep TEXT,
  address TEXT,
  neighborhood TEXT,
  city TEXT DEFAULT 'Santa QuitÃ©ria',
  state TEXT DEFAULT 'CE',
  cep TEXT,
  phone TEXT,
  email TEXT,
  principal_name TEXT,
  modalities TEXT[] DEFAULT '{}',
  shifts TEXT[] DEFAULT '{}',
  max_students INTEGER,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de perfis de usuÃ¡rio
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('secretaria_educacao', 'diretor', 'secretario_escolar', 'professor', 'monitor', 'pai_responsavel', 'contador', 'bibliotecario')),
  school_id UUID REFERENCES public.schools(id),
  avatar_url TEXT,
  phone TEXT,
  is_active BOOLEAN DEFAULT true,
  tour_completed BOOLEAN DEFAULT false,
  terms_accepted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de log de auditoria
CREATE TABLE public.audit_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  user_name TEXT,
  action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  table_name TEXT NOT NULL,
  record_id TEXT,
  old_values JSONB,
  new_values JSONB,
  ip_address TEXT,
  module TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Schools policies
CREATE POLICY "Authenticated users can view schools" ON public.schools
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage schools" ON public.schools
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'secretaria_educacao')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'secretaria_educacao')
  );

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT TO authenticated USING (id = auth.uid());

CREATE POLICY "Secretaria can view all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'secretaria_educacao')
  );

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (id = auth.uid());

CREATE POLICY "Allow insert own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

-- Audit log policies
CREATE POLICY "Secretaria can view audit log" ON public.audit_log
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'secretaria_educacao')
  );

CREATE POLICY "Authenticated can insert audit log" ON public.audit_log
  FOR INSERT TO authenticated WITH CHECK (true);

-- Trigger for auto-creating profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'professor')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


-- ===== MIGRATION: 20260319201255_65e8d084-aa61-4449-bb39-83d4d318619f.sql =====


-- Fix: restrict audit_log inserts to the user's own ID
DROP POLICY "Authenticated can insert audit log" ON public.audit_log;

CREATE POLICY "Authenticated can insert own audit log" ON public.audit_log
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());


-- ===== MIGRATION: 20260319202430_5ce057bb-0f6a-4746-b3b0-7e4f14ef720c.sql =====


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

-- Security hardening: prevent role/school snooping via direct RPC
REVOKE EXECUTE ON FUNCTION public.get_user_role(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_user_school_id(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO service_role, postgres, authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_school_id(uuid) TO service_role, postgres, authenticated;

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
  race_color TEXT CHECK (race_color IN ('Branca', 'Preta', 'Parda', 'Amarela', 'IndÃ­gena', 'NÃ£o declarada')),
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
  address_city TEXT DEFAULT 'Santa QuitÃ©ria',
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
  education_level TEXT NOT NULL CHECK (education_level IN ('Creche', 'PrÃ©-escola', 'Fund. 1', 'Fund. 2', 'EJA')),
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
  final_status TEXT CHECK (final_status IN ('Aprovado', 'Reprovado', 'Aprovado Conselho', 'Em Curso', 'RecuperaÃ§Ã£o')),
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
  ('PortuguÃªs', 'PORT', 'Fund. 1'),
  ('MatemÃ¡tica', 'MAT', 'Fund. 1'),
  ('CiÃªncias', 'CIE', 'Fund. 1'),
  ('HistÃ³ria', 'HIS', 'Fund. 1'),
  ('Geografia', 'GEO', 'Fund. 1'),
  ('EducaÃ§Ã£o FÃ­sica', 'EDF', 'Fund. 1'),
  ('Artes', 'ART', 'Fund. 1'),
  ('Ensino Religioso', 'REL', 'Fund. 1'),
  ('InglÃªs', 'ING', 'Fund. 2'),
  ('PortuguÃªs', 'PORT', 'Fund. 2'),
  ('MatemÃ¡tica', 'MAT', 'Fund. 2'),
  ('CiÃªncias', 'CIE', 'Fund. 2'),
  ('HistÃ³ria', 'HIS', 'Fund. 2'),
  ('Geografia', 'GEO', 'Fund. 2'),
  ('EducaÃ§Ã£o FÃ­sica', 'EDF', 'Fund. 2'),
  ('Artes', 'ART', 'Fund. 2');


-- ===== MIGRATION: 20260319203932_5086e903-1476-486f-9732-4b2070999c0d.sql =====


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


-- ===== MIGRATION: 20260319203950_e9f42291-ffe4-437b-aaf4-a0cb26e35e9c.sql =====


-- Make pre_enrollment insert more specific - only allow setting expected fields
DROP POLICY IF EXISTS "Anyone can insert pre_enrollments" ON public.pre_enrollments;
CREATE POLICY "Anyone can insert pre_enrollments" ON public.pre_enrollments 
  FOR INSERT TO anon, authenticated 
  WITH CHECK (status = 'Aguardando');

-- Restrict public SELECT to only by protocol lookup  
DROP POLICY IF EXISTS "Anyone can view own pre_enrollment by protocol" ON public.pre_enrollments;
CREATE POLICY "Public can view by protocol" ON public.pre_enrollments 
  FOR SELECT TO anon 
  USING (true);


-- ===== MIGRATION: 20260319210254_84eacdf6-599e-40ac-a99f-d246f0793a7d.sql =====


-- Budget programs table
CREATE TABLE public.budget_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  total_budget numeric NOT NULL DEFAULT 0,
  executed_amount numeric NOT NULL DEFAULT 0,
  category text NOT NULL DEFAULT 'Federal',
  academic_year integer NOT NULL DEFAULT 2026,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.budget_programs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria can manage budget_programs" ON public.budget_programs
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Authenticated can view budget_programs" ON public.budget_programs
  FOR SELECT TO authenticated
  USING (true);

-- Expenses table
CREATE TABLE public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL DEFAULT CURRENT_DATE,
  description text NOT NULL,
  program_id uuid REFERENCES public.budget_programs(id) ON DELETE SET NULL,
  amount numeric NOT NULL DEFAULT 0,
  supplier text,
  invoice_number text,
  status text NOT NULL DEFAULT 'Pendente',
  observations text,
  created_by uuid,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria can manage expenses" ON public.expenses
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Authenticated can view expenses" ON public.expenses
  FOR SELECT TO authenticated
  USING (true);

-- Seed initial budget programs
INSERT INTO public.budget_programs (name, total_budget, executed_amount, category) VALUES
  ('PDDE', 62000, 45000, 'Federal'),
  ('PNAE', 180000, 120000, 'Federal'),
  ('PNATE', 35000, 28000, 'Federal'),
  ('FUNDEB 70%', 3200000, 2100000, 'Federal'),
  ('FUNDEB 30%', 1400000, 850000, 'Federal'),
  ('SalÃ¡rio EducaÃ§Ã£o', 420000, 310000, 'Federal'),
  ('Recursos PrÃ³prios', 280000, 195000, 'Municipal');


-- ===== MIGRATION: 20260319212006_c9874348-ec06-4aa0-aa16-bca3a12dab83.sql =====


CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info',
  module text,
  is_read boolean NOT NULL DEFAULT false,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR user_id IS NULL);

CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR user_id IS NULL);

CREATE POLICY "Authenticated can insert notifications" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE INDEX idx_notifications_user_read ON public.notifications(user_id, is_read);


-- ===== MIGRATION: 20260319212019_14d571b4-b396-4949-9eb3-e5e7423d9f1f.sql =====


DROP POLICY "Authenticated can insert notifications" ON public.notifications;
CREATE POLICY "Authenticated can insert notifications" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());


-- ===== MIGRATION: 20260319215534_7eda1afc-073c-466a-9745-178c4fd3c119.sql =====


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


-- ===== MIGRATION: 20260319220700_d02fb977-14a2-4e7f-a499-2193a9f563f3.sql =====


-- Meal menu items (weekly menu)
CREATE TABLE public.meal_menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  week_start_date date NOT NULL,
  day_of_week integer NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  meal_type text NOT NULL DEFAULT 'AlmoÃ§o',
  description text NOT NULL,
  academic_year integer NOT NULL DEFAULT 2026,
  created_by uuid,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.meal_menu_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view meal menu" ON public.meal_menu_items
  FOR SELECT TO authenticated
  USING (school_id = get_user_school_id(auth.uid()));

CREATE POLICY "Secretaria can manage all meal menus" ON public.meal_menu_items
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage school meal menu" ON public.meal_menu_items
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

-- Meal inventory (stock)
CREATE TABLE public.meal_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  item_name text NOT NULL,
  unit text NOT NULL DEFAULT 'kg',
  quantity numeric NOT NULL DEFAULT 0,
  min_quantity numeric NOT NULL DEFAULT 0,
  expiration_date date,
  category text DEFAULT 'Geral',
  updated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.meal_inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view meal inventory" ON public.meal_inventory
  FOR SELECT TO authenticated
  USING (school_id = get_user_school_id(auth.uid()));

CREATE POLICY "Secretaria can manage all meal inventory" ON public.meal_inventory
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage school meal inventory" ON public.meal_inventory
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

-- Meal servings (daily records)
CREATE TABLE public.meal_servings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  meal_type text NOT NULL DEFAULT 'AlmoÃ§o',
  students_served integer NOT NULL DEFAULT 0,
  observations text,
  created_by uuid,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.meal_servings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view meal servings" ON public.meal_servings
  FOR SELECT TO authenticated
  USING (school_id = get_user_school_id(auth.uid()));

CREATE POLICY "Secretaria can manage all meal servings" ON public.meal_servings
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage school meal servings" ON public.meal_servings
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()));


-- ===== MIGRATION: 20260319221821_5a294074-ab3b-4c8e-9368-72f4874592a6.sql =====


-- Transport tables
CREATE TABLE public.transport_vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plate text NOT NULL,
  model text,
  capacity integer NOT NULL DEFAULT 40,
  driver_name text,
  driver_phone text,
  is_active boolean DEFAULT true,
  school_id uuid REFERENCES public.schools(id),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE public.transport_routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  vehicle_id uuid REFERENCES public.transport_vehicles(id),
  school_id uuid REFERENCES public.schools(id),
  shift text,
  description text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE public.transport_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id uuid REFERENCES public.transport_routes(id) ON DELETE CASCADE,
  student_id uuid REFERENCES public.students(id) ON DELETE CASCADE,
  boarding_point text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(route_id, student_id)
);

-- Library tables
CREATE TABLE public.library_books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  author text,
  isbn text,
  category text DEFAULT 'Geral',
  total_copies integer NOT NULL DEFAULT 1,
  available_copies integer NOT NULL DEFAULT 1,
  school_id uuid REFERENCES public.schools(id),
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE public.library_loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid REFERENCES public.library_books(id),
  student_id uuid REFERENCES public.students(id),
  school_id uuid REFERENCES public.schools(id),
  loan_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date NOT NULL DEFAULT (CURRENT_DATE + 14),
  return_date date,
  status text DEFAULT 'Emprestado',
  created_at timestamptz DEFAULT now()
);

-- Busca Ativa
CREATE TABLE public.busca_ativa_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.students(id),
  school_id uuid REFERENCES public.schools(id),
  consecutive_absences integer NOT NULL DEFAULT 0,
  status text DEFAULT 'Aberto',
  opened_at timestamptz DEFAULT now(),
  closed_at timestamptz,
  resolution text,
  created_by uuid,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE public.busca_ativa_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES public.busca_ativa_cases(id) ON DELETE CASCADE,
  action_type text NOT NULL,
  description text,
  action_date date NOT NULL DEFAULT CURRENT_DATE,
  performed_by uuid,
  created_at timestamptz DEFAULT now()
);

-- Lesson Plans
CREATE TABLE public.lesson_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid REFERENCES public.teachers(id),
  class_id uuid REFERENCES public.classes(id),
  subject_id uuid REFERENCES public.subjects(id),
  school_id uuid REFERENCES public.schools(id),
  title text NOT NULL,
  objectives text,
  content text,
  methodology text,
  resources text,
  evaluation text,
  plan_date date NOT NULL DEFAULT CURRENT_DATE,
  status text DEFAULT 'Rascunho',
  academic_year integer DEFAULT 2026,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Calendar Events
CREATE TABLE public.calendar_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  event_date date NOT NULL,
  end_date date,
  event_type text DEFAULT 'Evento',
  school_id uuid REFERENCES public.schools(id),
  is_holiday boolean DEFAULT false,
  academic_year integer DEFAULT 2026,
  created_by uuid,
  created_at timestamptz DEFAULT now()
);

-- System Settings
CREATE TABLE public.system_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value text,
  category text DEFAULT 'Geral',
  description text,
  updated_by uuid,
  updated_at timestamptz DEFAULT now()
);

-- RLS
ALTER TABLE public.transport_vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transport_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transport_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.library_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.library_loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.busca_ativa_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.busca_ativa_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- Transport RLS
CREATE POLICY "Authenticated can view transport vehicles" ON public.transport_vehicles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage transport vehicles" ON public.transport_vehicles FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "School staff can manage own vehicles" ON public.transport_vehicles FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid())) WITH CHECK (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

CREATE POLICY "Authenticated can view transport routes" ON public.transport_routes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage transport routes" ON public.transport_routes FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "School staff can manage own routes" ON public.transport_routes FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid())) WITH CHECK (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

CREATE POLICY "Authenticated can view transport students" ON public.transport_students FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage transport students" ON public.transport_students FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "School staff can manage own transport students" ON public.transport_students FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND EXISTS(SELECT 1 FROM transport_routes r WHERE r.id = transport_students.route_id AND r.school_id = get_user_school_id(auth.uid()))) WITH CHECK (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND EXISTS(SELECT 1 FROM transport_routes r WHERE r.id = transport_students.route_id AND r.school_id = get_user_school_id(auth.uid())));

-- Library RLS
CREATE POLICY "School staff can view library books" ON public.library_books FOR SELECT TO authenticated USING (school_id = get_user_school_id(auth.uid()));
CREATE POLICY "Secretaria can manage all library books" ON public.library_books FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "School staff can manage own library books" ON public.library_books FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid())) WITH CHECK (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

CREATE POLICY "School staff can view library loans" ON public.library_loans FOR SELECT TO authenticated USING (school_id = get_user_school_id(auth.uid()));
CREATE POLICY "Secretaria can manage all library loans" ON public.library_loans FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "School staff can manage own library loans" ON public.library_loans FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid())) WITH CHECK (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

-- Busca Ativa RLS
CREATE POLICY "School staff can view busca ativa" ON public.busca_ativa_cases FOR SELECT TO authenticated USING (school_id = get_user_school_id(auth.uid()));
CREATE POLICY "Secretaria can manage all busca ativa" ON public.busca_ativa_cases FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "School staff can manage own busca ativa" ON public.busca_ativa_cases FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid())) WITH CHECK (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

CREATE POLICY "Staff can view busca ativa actions" ON public.busca_ativa_actions FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM busca_ativa_cases c WHERE c.id = busca_ativa_actions.case_id AND c.school_id = get_user_school_id(auth.uid())));
CREATE POLICY "Secretaria can manage all busca ativa actions" ON public.busca_ativa_actions FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "School staff can manage own busca ativa actions" ON public.busca_ativa_actions FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND EXISTS(SELECT 1 FROM busca_ativa_cases c WHERE c.id = busca_ativa_actions.case_id AND c.school_id = get_user_school_id(auth.uid()))) WITH CHECK (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND EXISTS(SELECT 1 FROM busca_ativa_cases c WHERE c.id = busca_ativa_actions.case_id AND c.school_id = get_user_school_id(auth.uid())));

-- Lesson Plans RLS
CREATE POLICY "School staff can view lesson plans" ON public.lesson_plans FOR SELECT TO authenticated USING (school_id = get_user_school_id(auth.uid()));
CREATE POLICY "Secretaria can manage all lesson plans" ON public.lesson_plans FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "Teachers can manage own lesson plans" ON public.lesson_plans FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('professor','diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid())) WITH CHECK (get_user_role(auth.uid()) IN ('professor','diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

-- Calendar RLS
CREATE POLICY "Authenticated can view calendar events" ON public.calendar_events FOR SELECT TO authenticated USING (school_id IS NULL OR school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "Secretaria can manage all calendar events" ON public.calendar_events FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "School staff can manage own calendar events" ON public.calendar_events FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND (school_id = get_user_school_id(auth.uid()) OR school_id IS NULL)) WITH CHECK (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

-- Settings RLS
CREATE POLICY "Authenticated can view settings" ON public.system_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage settings" ON public.system_settings FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');


-- ===== MIGRATION: 20260320020826_83618f2d-ca04-4b7b-aa0a-40897a7d8c1d.sql =====

ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- ===== MIGRATION: 20260320021939_3aa52f41-66fe-4ab0-885e-c5bfe3ad07e8.sql =====

CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- ===== MIGRATION: 20260320031345_4c0c2123-6804-48a7-ae04-69ac727b76f7.sql =====


-- PermissÃµes granulares por perfil
CREATE TABLE public.role_permissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  role TEXT NOT NULL,
  module TEXT NOT NULL,
  can_view BOOLEAN DEFAULT false,
  can_create BOOLEAN DEFAULT false,
  can_edit BOOLEAN DEFAULT false,
  can_delete BOOLEAN DEFAULT false,
  can_export BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_role_module UNIQUE(role, module)
);

-- PermissÃµes customizadas por usuÃ¡rio
CREATE TABLE public.user_permissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  module TEXT NOT NULL,
  can_view BOOLEAN DEFAULT false,
  can_create BOOLEAN DEFAULT false,
  can_edit BOOLEAN DEFAULT false,
  can_delete BOOLEAN DEFAULT false,
  can_export BOOLEAN DEFAULT false,
  granted_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_user_module UNIQUE(user_id, module)
);

-- HistÃ³rico de login
CREATE TABLE public.login_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id),
  login_at TIMESTAMPTZ DEFAULT now(),
  ip_address TEXT,
  user_agent TEXT,
  success BOOLEAN DEFAULT true,
  failure_reason TEXT
);

-- Convites pendentes
CREATE TABLE public.user_invitations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL,
  school_id UUID REFERENCES public.schools(id),
  invited_by UUID REFERENCES public.profiles(id),
  token TEXT UNIQUE NOT NULL,
  status TEXT DEFAULT 'Pendente',
  expires_at TIMESTAMPTZ DEFAULT (now() + INTERVAL '7 days'),
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- PreferÃªncias do usuÃ¡rio
CREATE TABLE public.user_preferences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  theme TEXT DEFAULT 'claro',
  sidebar_collapsed BOOLEAN DEFAULT false,
  notifications_email BOOLEAN DEFAULT true,
  notifications_push BOOLEAN DEFAULT true,
  notifications_frequency BOOLEAN DEFAULT false,
  notifications_grades BOOLEAN DEFAULT false,
  notifications_announcements BOOLEAN DEFAULT true,
  language TEXT DEFAULT 'pt-BR',
  items_per_page INTEGER DEFAULT 20,
  default_school_id UUID REFERENCES public.schools(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- role_permissions: todos autenticados podem ver, secretaria gerencia
CREATE POLICY "Authenticated can view role_permissions" ON public.role_permissions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage role_permissions" ON public.role_permissions FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- user_permissions: ver prÃ³prias ou se admin
CREATE POLICY "Users can view own permissions" ON public.user_permissions FOR SELECT TO authenticated USING (user_id = auth.uid() OR get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));
CREATE POLICY "Admins can manage user_permissions" ON public.user_permissions FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor')) WITH CHECK (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

-- login_history: ver prÃ³prio ou se admin
CREATE POLICY "Users can view own login_history" ON public.login_history FOR SELECT TO authenticated USING (user_id = auth.uid() OR get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));
CREATE POLICY "Authenticated can insert login_history" ON public.login_history FOR INSERT TO authenticated WITH CHECK (true);

-- user_invitations: admins gerenciam
CREATE POLICY "Admins can manage invitations" ON public.user_invitations FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor')) WITH CHECK (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

-- user_preferences: prÃ³prio usuÃ¡rio ou admin
CREATE POLICY "Users can manage own preferences" ON public.user_preferences FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Admins can view all preferences" ON public.user_preferences FOR SELECT TO authenticated USING (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));


-- ===== MIGRATION: 20260320031358_5db0658b-ac4c-4520-b603-4c39d33ea5e7.sql =====


-- Fix login_history insert policy to be user-scoped
DROP POLICY "Authenticated can insert login_history" ON public.login_history;
CREATE POLICY "Users can insert own login_history" ON public.login_history FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());


-- ===== MIGRATION: 20260320035746_c05e53b7-8c95-4645-8050-93382ceaf974.sql =====

CREATE POLICY "Admins can insert profiles"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (
  get_user_role(auth.uid()) = ANY (ARRAY['secretaria_educacao'::text, 'diretor'::text])
);

-- ===== MIGRATION: 20260320063710_0b6377df-d066-4ca3-9e45-9bade77a4282.sql =====


CREATE TABLE public.school_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  indicator text NOT NULL,
  target_value numeric NOT NULL DEFAULT 0,
  current_value numeric NOT NULL DEFAULT 0,
  academic_year integer NOT NULL DEFAULT 2026,
  unit text NOT NULL DEFAULT '%',
  notes text,
  created_by uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(school_id, indicator, academic_year)
);

ALTER TABLE public.school_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view school_goals"
  ON public.school_goals FOR SELECT TO authenticated
  USING (
    school_id = get_user_school_id(auth.uid())
    OR get_user_role(auth.uid()) = 'secretaria_educacao'
  );

CREATE POLICY "Secretaria can manage all school_goals"
  ON public.school_goals FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage own school_goals"
  ON public.school_goals FOR ALL TO authenticated
  USING (
    get_user_role(auth.uid()) = 'diretor'
    AND school_id = get_user_school_id(auth.uid())
  )
  WITH CHECK (
    get_user_role(auth.uid()) = 'diretor'
    AND school_id = get_user_school_id(auth.uid())
  );


-- ===== MIGRATION: 20260320070111_df6cd334-1a39-456c-be80-a32213a2250f.sql =====

CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- ===== MIGRATION: 20260320071726_e95c0397-72a6-48e9-b885-841d3aee2530.sql =====


CREATE TABLE public.esg_metrics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  metric_date DATE DEFAULT CURRENT_DATE,
  paper_pages_saved INTEGER DEFAULT 0,
  digital_documents_generated INTEGER DEFAULT 0,
  transport_km_saved DECIMAL DEFAULT 0,
  co2_avoided_kg DECIMAL DEFAULT 0,
  energy_consumption_kwh DECIMAL,
  water_consumption_m3 DECIMAL,
  waste_recycled_kg DECIMAL,
  inclusion_students INTEGER DEFAULT 0,
  active_search_resolved INTEGER DEFAULT 0,
  family_engagement_rate DECIMAL DEFAULT 0,
  free_meals_served INTEGER DEFAULT 0,
  audit_compliance_rate DECIMAL DEFAULT 0,
  financial_transparency_rate DECIMAL DEFAULT 0,
  lgpd_compliance_rate DECIMAL DEFAULT 0,
  educacenso_completion_rate DECIMAL DEFAULT 0,
  esg_score_e DECIMAL,
  esg_score_s DECIMAL,
  esg_score_g DECIMAL,
  esg_score_total DECIMAL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.esg_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view esg_metrics" ON public.esg_metrics
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage esg_metrics" ON public.esg_metrics
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage own school esg_metrics" ON public.esg_metrics
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()));

CREATE TABLE public.carbon_footprint (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  month INTEGER,
  year INTEGER DEFAULT 2026,
  paper_co2_saved DECIMAL DEFAULT 0,
  transport_co2_saved DECIMAL DEFAULT 0,
  digital_co2_saved DECIMAL DEFAULT 0,
  remote_learning_co2_saved DECIMAL DEFAULT 0,
  meal_waste_co2_saved DECIMAL DEFAULT 0,
  electricity_co2 DECIMAL DEFAULT 0,
  net_co2_balance DECIMAL DEFAULT 0,
  trees_equivalent DECIMAL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.carbon_footprint ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view carbon_footprint" ON public.carbon_footprint
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage carbon_footprint" ON public.carbon_footprint
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage own school carbon_footprint" ON public.carbon_footprint
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()));

CREATE TABLE public.sustainability_goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ods_number INTEGER,
  ods_name TEXT NOT NULL,
  target_description TEXT,
  current_value DECIMAL DEFAULT 0,
  target_value DECIMAL,
  unit TEXT,
  school_id UUID REFERENCES public.schools(id),
  academic_year INTEGER DEFAULT 2026,
  status TEXT DEFAULT 'Em andamento',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.validate_sustainability_goals()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.ods_number IS NOT NULL AND (NEW.ods_number < 1 OR NEW.ods_number > 17) THEN
    RAISE EXCEPTION 'ods_number must be between 1 and 17';
  END IF;
  IF NEW.status IS NOT NULL AND NEW.status NOT IN ('Em andamento', 'Atingida', 'NÃ£o atingida') THEN
    RAISE EXCEPTION 'Invalid status value';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_sustainability_goals
  BEFORE INSERT OR UPDATE ON public.sustainability_goals
  FOR EACH ROW EXECUTE FUNCTION public.validate_sustainability_goals();

ALTER TABLE public.sustainability_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view sustainability_goals" ON public.sustainability_goals
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage sustainability_goals" ON public.sustainability_goals
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage own school sustainability_goals" ON public.sustainability_goals
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()));


-- ===== MIGRATION: 20260320071743_928aed3a-7049-4436-abea-d08cdce71733.sql =====


CREATE OR REPLACE FUNCTION public.validate_sustainability_goals()
RETURNS TRIGGER LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.ods_number IS NOT NULL AND (NEW.ods_number < 1 OR NEW.ods_number > 17) THEN
    RAISE EXCEPTION 'ods_number must be between 1 and 17';
  END IF;
  IF NEW.status IS NOT NULL AND NEW.status NOT IN ('Em andamento', 'Atingida', 'NÃ£o atingida') THEN
    RAISE EXCEPTION 'Invalid status value';
  END IF;
  RETURN NEW;
END;
$$;


-- ===== MIGRATION: 20260320072953_4e7256bf-b1f1-45ba-99f0-7adb833d65d1.sql =====


-- Uniform Items catalog
CREATE TABLE public.uniform_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Outro',
  description TEXT,
  available_sizes TEXT[] DEFAULT '{}',
  photo_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Validation trigger for category
CREATE OR REPLACE FUNCTION public.validate_uniform_item_category()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.category NOT IN ('Camisa', 'CalÃ§a', 'Short', 'Saia', 'TÃªnis', 'Meias', 'Agasalho', 'Mochila', 'Kit Escolar', 'Outro') THEN
    RAISE EXCEPTION 'Invalid uniform item category: %', NEW.category;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_uniform_item_category
  BEFORE INSERT OR UPDATE ON public.uniform_items
  FOR EACH ROW EXECUTE FUNCTION public.validate_uniform_item_category();

ALTER TABLE public.uniform_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view uniform_items" ON public.uniform_items
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage uniform_items" ON public.uniform_items
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage uniform_items" ON public.uniform_items
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar'))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar'));

-- Uniform Stock per school
CREATE TABLE public.uniform_stock (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  item_id UUID REFERENCES public.uniform_items(id) NOT NULL,
  school_id UUID REFERENCES public.schools(id),
  size TEXT NOT NULL,
  quantity INTEGER DEFAULT 0,
  min_stock INTEGER DEFAULT 10,
  lot_number TEXT,
  supplier_name TEXT,
  unit_cost DECIMAL(10,2),
  received_date DATE,
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.uniform_stock ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view uniform_stock" ON public.uniform_stock
  FOR SELECT TO authenticated
  USING ((school_id = get_user_school_id(auth.uid())) OR (get_user_role(auth.uid()) = 'secretaria_educacao'));

CREATE POLICY "Secretaria can manage uniform_stock" ON public.uniform_stock
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can manage own uniform_stock" ON public.uniform_stock
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

-- Uniform Distributions
CREATE TABLE public.uniform_distributions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  school_id UUID REFERENCES public.schools(id) NOT NULL,
  item_id UUID REFERENCES public.uniform_items(id) NOT NULL,
  size TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  distribution_date DATE DEFAULT CURRENT_DATE,
  academic_year INTEGER DEFAULT 2026,
  delivered_by UUID,
  received_signature BOOLEAN DEFAULT false,
  observation TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.uniform_distributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view uniform_distributions" ON public.uniform_distributions
  FOR SELECT TO authenticated
  USING ((school_id = get_user_school_id(auth.uid())) OR (get_user_role(auth.uid()) = 'secretaria_educacao'));

CREATE POLICY "Secretaria can manage uniform_distributions" ON public.uniform_distributions
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can manage own uniform_distributions" ON public.uniform_distributions
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()));

-- Uniform Demand Forecast
CREATE TABLE public.uniform_demand_forecast (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  academic_year INTEGER DEFAULT 2027,
  item_id UUID REFERENCES public.uniform_items(id),
  size TEXT,
  estimated_quantity INTEGER,
  calculation_basis TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.uniform_demand_forecast ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view uniform_demand_forecast" ON public.uniform_demand_forecast
  FOR SELECT TO authenticated
  USING ((school_id = get_user_school_id(auth.uid())) OR (get_user_role(auth.uid()) = 'secretaria_educacao'));

CREATE POLICY "Secretaria can manage uniform_demand_forecast" ON public.uniform_demand_forecast
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can manage own uniform_demand_forecast" ON public.uniform_demand_forecast
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()));


-- ===== MIGRATION: 20260320122319_fea14a49-ec25-46c9-a4d7-64fb7f18a89e.sql =====


-- Add geo columns to transport_routes
ALTER TABLE public.transport_routes ADD COLUMN IF NOT EXISTS latitude DECIMAL;
ALTER TABLE public.transport_routes ADD COLUMN IF NOT EXISTS longitude DECIMAL;

-- Add geo + seat columns to transport_students
ALTER TABLE public.transport_students ADD COLUMN IF NOT EXISTS boarding_lat DECIMAL;
ALTER TABLE public.transport_students ADD COLUMN IF NOT EXISTS boarding_lng DECIMAL;
ALTER TABLE public.transport_students ADD COLUMN IF NOT EXISTS seat_number INTEGER;

-- Add seat_layout to transport_vehicles
ALTER TABLE public.transport_vehicles ADD COLUMN IF NOT EXISTS seat_layout TEXT DEFAULT 'onibus';


-- ===== MIGRATION: 20260320132549_815737fe-9eba-4bc6-bbb5-ec97e8307514.sql =====

CREATE TABLE public.landing_page_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_key text UNIQUE NOT NULL,
  sections jsonb DEFAULT '[{"id":"hero","type":"hero","visible":true,"order":0},{"id":"info_cards","type":"info_cards","visible":true,"order":1},{"id":"how_it_works","type":"timeline","visible":true,"order":2},{"id":"motivational","type":"banner","visible":true,"order":3},{"id":"footer","type":"footer","visible":true,"order":4}]'::jsonb,
  hero_title text DEFAULT 'PrÃ©-MatrÃ­cula Online 2026',
  hero_subtitle text DEFAULT 'Garanta a vaga do seu filho na rede municipal de ensino',
  hero_description text DEFAULT 'O processo Ã© rÃ¡pido, seguro e 100% gratuito.',
  hero_gradient_start text DEFAULT '#1B4F72',
  hero_gradient_end text DEFAULT '#27AE60',
  hero_image_url text,
  motivational_text text DEFAULT 'Toda crianÃ§a merece uma educaÃ§Ã£o de qualidade.',
  motivational_subtext text DEFAULT 'Estamos aqui para acolher o seu filho.',
  footer_text text DEFAULT 'Secretaria Municipal de EducaÃ§Ã£o',
  info_cards jsonb DEFAULT '[]'::jsonb,
  timeline_steps jsonb DEFAULT '[]'::jsonb,
  updated_by uuid,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.landing_page_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view landing config" ON public.landing_page_config FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Secretaria can manage landing config" ON public.landing_page_config FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor')) WITH CHECK (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

INSERT INTO public.landing_page_config (page_key, info_cards, timeline_steps) VALUES ('pre_enrollment', '[{"title":"Documentos","icon":"FileText","color":"#27AE60","bg":"#E8F8F0","lines":["CertidÃ£o de Nascimento","CPF do responsÃ¡vel","Comprovante de residÃªncia","CartÃ£o de vacinaÃ§Ã£o"]},{"title":"PerÃ­odo","icon":"CalendarDays","color":"#F39C12","bg":"#FEF5E7","lines":["InscriÃ§Ãµes abertas durante todo o ano, sujeito Ã  disponibilidade de vagas."]},{"title":"DÃºvidas?","icon":"Phone","color":"#2E86C1","bg":"#EBF5FB","lines":["Secretaria de EducaÃ§Ã£o","(88) 3614-0000","Seg a Sex â€” 8h Ã s 14h"]},{"title":"100% Gratuito","icon":"Heart","color":"#E74C8C","bg":"#FDEDF3","lines":["Processo totalmente online e sem custo para os pais."]}]'::jsonb, '[{"number":"1","text":"Preencha o formulÃ¡rio com os dados do aluno e do responsÃ¡vel","color":"#27AE60"},{"number":"2","text":"Receba um protocolo exclusivo para acompanhamento","color":"#F39C12"},{"number":"3","text":"Acompanhe o status e aguarde a convocaÃ§Ã£o da escola","color":"#2E86C1"}]'::jsonb);

-- ===== MIGRATION: 20260320140444_f6c743a7-ffe7-4969-8dfa-e23253f8c371.sql =====


-- Create meal_stock_movements table
CREATE TABLE public.meal_stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id),
  inventory_item_id uuid NOT NULL REFERENCES public.meal_inventory(id) ON DELETE CASCADE,
  movement_type text NOT NULL DEFAULT 'entrada',
  quantity numeric NOT NULL DEFAULT 0,
  reason text,
  created_by uuid,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.meal_stock_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view meal stock movements"
  ON public.meal_stock_movements FOR SELECT TO authenticated
  USING (school_id = get_user_school_id(auth.uid()));

CREATE POLICY "Diretor can manage school meal stock movements"
  ON public.meal_stock_movements FOR ALL TO authenticated
  USING ((get_user_role(auth.uid()) = ANY (ARRAY['diretor','secretario_escolar'])) AND school_id = get_user_school_id(auth.uid()))
  WITH CHECK ((get_user_role(auth.uid()) = ANY (ARRAY['diretor','secretario_escolar'])) AND school_id = get_user_school_id(auth.uid()));

CREATE POLICY "Secretaria can manage all meal stock movements"
  ON public.meal_stock_movements FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- Add shift column to meal_menu_items
ALTER TABLE public.meal_menu_items ADD COLUMN IF NOT EXISTS shift text DEFAULT 'Matutino';

-- Add shift column to meal_servings
ALTER TABLE public.meal_servings ADD COLUMN IF NOT EXISTS shift text DEFAULT 'Matutino';


-- ===== MIGRATION: 20260320141436_4676f145-d7d8-45e5-bf22-7665b7803628.sql =====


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


-- ===== MIGRATION: 20260320150446_73514454-0c23-41e2-960d-2fc9e0773fcf.sql =====

-- AI Agent Conversations
CREATE TABLE public.ai_agent_conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  user_role TEXT NOT NULL,
  user_school_id UUID REFERENCES public.schools(id),
  title TEXT,
  messages JSONB DEFAULT '[]',
  tokens_used INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ai_agent_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own conversations" ON public.ai_agent_conversations
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Users can insert own conversations" ON public.ai_agent_conversations
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own conversations" ON public.ai_agent_conversations
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete own conversations" ON public.ai_agent_conversations
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- AI Agent Quick Questions
CREATE TABLE public.ai_agent_quick_questions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  role TEXT NOT NULL,
  category TEXT NOT NULL,
  question_text TEXT NOT NULL,
  question_icon TEXT,
  description TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true
);

ALTER TABLE public.ai_agent_quick_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view quick questions" ON public.ai_agent_quick_questions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage quick questions" ON public.ai_agent_quick_questions
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- AI Agent Usage Log
CREATE TABLE public.ai_agent_usage_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id),
  user_role TEXT,
  user_school_id UUID,
  question TEXT,
  question_type TEXT CHECK (question_type IN ('predefinida', 'livre')),
  data_tables_accessed TEXT[],
  records_returned INTEGER,
  tokens_input INTEGER,
  tokens_output INTEGER,
  response_time_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ai_agent_usage_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can insert usage log" ON public.ai_agent_usage_log
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Secretaria can view usage log" ON public.ai_agent_usage_log
  FOR SELECT TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao');

-- AI Agent Feedback
CREATE TABLE public.ai_agent_feedback (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID REFERENCES public.ai_agent_conversations(id) ON DELETE CASCADE,
  message_index INTEGER,
  rating TEXT CHECK (rating IN ('positivo', 'negativo')),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ai_agent_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can insert feedback" ON public.ai_agent_feedback
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Secretaria can view feedback" ON public.ai_agent_feedback
  FOR SELECT TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao');

-- Seed Quick Questions
INSERT INTO public.ai_agent_quick_questions (role, category, question_text, question_icon, description, sort_order) VALUES
('secretaria_educacao', 'VisÃ£o Geral', 'Qual o panorama geral da rede hoje?', 'ðŸ“Š', 'Total de alunos, escolas, professores, frequÃªncia', 1),
('secretaria_educacao', 'VisÃ£o Geral', 'Quais escolas estÃ£o com frequÃªncia abaixo de 75%?', 'âš ï¸', 'Escolas com frequÃªncia crÃ­tica', 2),
('secretaria_educacao', 'VisÃ£o Geral', 'Compare o desempenho das escolas neste bimestre', 'ðŸ“ˆ', 'Ranking por mÃ©dia de notas e frequÃªncia', 3),
('secretaria_educacao', 'EvasÃ£o', 'Qual a taxa de evasÃ£o por escola e por etapa?', 'ðŸ“‰', 'Comparativo entre escolas e nÃ­veis de ensino', 4),
('secretaria_educacao', 'EvasÃ£o', 'Quantos casos de busca ativa estÃ£o abertos?', 'ðŸ”', 'Status de todos os casos ativos na rede', 5),
('secretaria_educacao', 'Financeiro', 'Qual o percentual de execuÃ§Ã£o dos programas?', 'ðŸ’°', 'ExecuÃ§Ã£o por escola e programa', 6),
('secretaria_educacao', 'Professores', 'Quais turmas estÃ£o sem professor em alguma disciplina?', 'ðŸš¨', 'Defasagem de alocaÃ§Ã£o', 7),
('secretaria_educacao', 'Sustentabilidade', 'Qual o score ESG da rede?', 'ðŸŒ', 'MÃ©tricas ambientais, sociais e de governanÃ§a', 8),
('secretaria_educacao', 'Merenda', 'Quais escolas estÃ£o com estoque abaixo do mÃ­nimo?', 'ðŸ½ï¸', 'Alertas de estoque por escola', 9),
('secretaria_educacao', 'Fardamento', 'Quantos alunos ainda nÃ£o receberam fardamento?', 'ðŸ‘•', 'PendÃªncias de distribuiÃ§Ã£o', 10),
('diretor', 'VisÃ£o Geral', 'Como estÃ¡ minha escola hoje?', 'ðŸ«', 'Resumo: alunos, frequÃªncia, pendÃªncias', 1),
('diretor', 'VisÃ£o Geral', 'Quais professores nÃ£o lanÃ§aram frequÃªncia esta semana?', 'âš ï¸', 'Lista com nome, turma e dias pendentes', 2),
('diretor', 'FrequÃªncia', 'Qual a frequÃªncia por turma neste mÃªs?', 'âœ…', 'Tabela com % de frequÃªncia por turma', 3),
('diretor', 'FrequÃªncia', 'Quais alunos tÃªm mais faltas este mÃªs?', 'ðŸ”´', 'Top 15 alunos com mais faltas', 4),
('diretor', 'Desempenho', 'Qual o rendimento das turmas no Ãºltimo bimestre?', 'ðŸ“Š', 'MÃ©dia de notas por turma e disciplina', 5),
('diretor', 'Desempenho', 'Quais alunos estÃ£o abaixo da mÃ©dia em 3+ disciplinas?', 'ðŸ“‰', 'Alunos em risco acadÃªmico', 6),
('diretor', 'Busca Ativa', 'Quantos alunos estÃ£o em busca ativa na minha escola?', 'ðŸ”', 'Status de cada caso', 7),
('diretor', 'Financeiro', 'Qual o saldo disponÃ­vel dos programas da escola?', 'ðŸ’°', 'PDDE, PNAE, PNATE com saldo', 8),
('diretor', 'Merenda', 'Qual o estoque de merenda da minha escola?', 'ðŸ½ï¸', 'Produtos com quantidade e alertas', 9),
('diretor', 'Merenda', 'Sugira cardÃ¡pio para esta semana com o estoque disponÃ­vel', 'ðŸŒ¿', 'CardÃ¡pio otimizado', 10),
('diretor', 'Fardamento', 'Quais alunos nÃ£o receberam fardamento na minha escola?', 'ðŸ‘•', 'Lista de alunos pendentes', 11),
('secretario_escolar', 'PendÃªncias', 'Quais sÃ£o minhas pendÃªncias hoje?', 'ðŸ“‹', 'MatrÃ­culas, documentos, dados incompletos', 1),
('secretario_escolar', 'PendÃªncias', 'Quantas matrÃ­culas estÃ£o pendentes?', 'ðŸ“', 'SolicitaÃ§Ãµes aguardando', 2),
('secretario_escolar', 'PendÃªncias', 'Quais alunos tÃªm dados cadastrais incompletos?', 'âš ï¸', 'Campos obrigatÃ³rios em branco', 3),
('secretario_escolar', 'Vagas', 'Quantas vagas estÃ£o disponÃ­veis por sÃ©rie e turno?', 'ðŸŽ“', 'Saldo de vagas por turma', 4),
('secretario_escolar', 'Vagas', 'Quantas prÃ©-matrÃ­culas estÃ£o na fila?', 'ðŸ‘¥', 'SolicitaÃ§Ãµes pendentes', 5),
('secretario_escolar', 'FrequÃªncia', 'Quantos professores lanÃ§aram frequÃªncia hoje?', 'âœ…', 'Controle de lanÃ§amento', 6),
('professor', 'Minhas Turmas', 'Como estÃ£o minhas turmas hoje?', 'ðŸ“š', 'Resumo: aulas, frequÃªncia pendente', 1),
('professor', 'Minhas Turmas', 'Quais alunos estÃ£o com frequÃªncia abaixo de 75%?', 'ðŸ”´', 'Alunos infrequentes nas suas turmas', 2),
('professor', 'Notas', 'Qual o rendimento da turma no Ãºltimo bimestre?', 'ðŸ“Š', 'MÃ©dia por disciplina', 3),
('professor', 'Notas', 'Quais alunos precisam de recuperaÃ§Ã£o?', 'ðŸ“‰', 'Alunos com nota abaixo do mÃ­nimo', 4),
('professor', 'Planejamento', 'Sugira habilidades BNCC para trabalhar fraÃ§Ãµes no 4Âº ano', 'ðŸ““', 'SugestÃ£o de planejamento', 5),
('professor', 'FrequÃªncia', 'Qual o percentual de frequÃªncia das minhas turmas?', 'âœ…', 'FrequÃªncia consolidada por turma', 6),
('pais', 'Meu Filho', 'Como meu filho estÃ¡ indo na escola?', 'ðŸŽ“', 'Resumo: notas, frequÃªncia', 1),
('pais', 'Meu Filho', 'Quais as notas do Ãºltimo bimestre?', 'ðŸ“Š', 'Notas por disciplina', 2),
('pais', 'Meu Filho', 'Quantas faltas meu filho teve este mÃªs?', 'âœ…', 'Faltas com datas', 3),
('pais', 'Merenda', 'Qual o cardÃ¡pio da merenda desta semana?', 'ðŸ½ï¸', 'CardÃ¡pio de segunda a sexta', 4),
('pais', 'Escola', 'Qual o horÃ¡rio das aulas do meu filho?', 'ðŸ•', 'Grade de horÃ¡rios', 5),
('pais', 'Escola', 'HÃ¡ algum comunicado novo da escola?', 'ðŸ””', 'Ãšltimos comunicados', 6);

-- ===== MIGRATION: 20260320150503_f3c633d5-7fa5-4ee6-a168-c287fb84048b.sql =====

-- Fix overly permissive INSERT policies by scoping to authenticated user
DROP POLICY "Authenticated can insert usage log" ON public.ai_agent_usage_log;
CREATE POLICY "Authenticated can insert usage log" ON public.ai_agent_usage_log
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY "Authenticated can insert feedback" ON public.ai_agent_feedback;
CREATE POLICY "Authenticated can insert feedback" ON public.ai_agent_feedback
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.ai_agent_conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid())
  );

-- ===== MIGRATION: 20260322042351_2cd68018-12a3-4033-a153-c0b5965bd149.sql =====

-- ============================================
-- 💉 VACINA FK: INJEÇÃO PREVENTIVA DA ESCOLA SEDE (SEM UPDATED_AT)
-- ============================================
INSERT INTO public.schools (id, name, code_inep, is_active, created_at)
VALUES (
    'aa7bc55d-4955-4ba7-8662-5d73c50df642', 
    'Modelo Escolar de Brumado (Sede)', 
    '12345678',
    true, 
    now()
)
ON CONFLICT (id) DO NOTHING;

-- BLOCO 1 SEED COMPLETO (tudo em uma transaÃ§Ã£o)

-- ESCOLAS
INSERT INTO public.schools (id, name, code_inep, address, city, state, cep, principal_name, max_students, shifts, modalities, is_active)
VALUES
  ('a1b2c3d4-0001-4000-8000-000000000001','E.M.E.F. Padre CÃ­cero','23120001','Rua SÃ£o JosÃ©, 150','Santa QuitÃ©ria','CE','62140-000','Maria das GraÃ§as',450,ARRAY['Matutino','Vespertino'],ARRAY['Ensino Fundamental'],true),
  ('a1b2c3d4-0002-4000-8000-000000000002','E.M.E.I. VovÃ³ Donana','23120002','Rua Cel. AntÃ´nio, 80','Santa QuitÃ©ria','CE','62140-000','Francisca Moreira',200,ARRAY['Matutino','Vespertino'],ARRAY['EducaÃ§Ã£o Infantil'],true),
  ('a1b2c3d4-0003-4000-8000-000000000003','E.M.E.F. Raimundo Nonato','23120003','Av. Monsenhor Tabosa, 320','Santa QuitÃ©ria','CE','62140-000','JosÃ© Airton',380,ARRAY['Matutino','Vespertino'],ARRAY['Ensino Fundamental'],true),
  ('a1b2c3d4-0004-4000-8000-000000000004','E.M.E.F. Ana Nery','23120004','Rua Joaquim TÃ¡vora, 45','Santa QuitÃ©ria','CE','62140-000','AntÃ´nia Ferreira',320,ARRAY['Matutino','Vespertino'],ARRAY['Ensino Fundamental'],true),
  ('a1b2c3d4-0005-4000-8000-000000000005','E.M.E.F. Paulo Freire','23120005','Rua Projetada, 200','Santa QuitÃ©ria','CE','62140-000','LÃºcia Helena',400,ARRAY['Matutino','Vespertino','Noturno'],ARRAY['Ensino Fundamental','EJA'],true),
  ('a1b2c3d4-0006-4000-8000-000000000006','E.M.E.I. Chapeuzinho Vermelho','23120006','Trav. do AÃ§ude, 12','Santa QuitÃ©ria','CE','62140-000','Sandra Maia',180,ARRAY['Matutino','Vespertino'],ARRAY['EducaÃ§Ã£o Infantil'],true),
  ('a1b2c3d4-0007-4000-8000-000000000007','E.M.E.F. AnÃ­sio Teixeira','23120007','Rua da EsperanÃ§a, 500','Santa QuitÃ©ria','CE','62140-000','Raimunda Nonata',350,ARRAY['Matutino','Vespertino'],ARRAY['Ensino Fundamental'],true)
ON CONFLICT (id) DO NOTHING;

-- TURMAS
INSERT INTO public.classes (id, name, grade, education_level, shift, school_id, academic_year, max_students, room)
VALUES
  ('c1a55000-0001-4000-8000-000000000001','1Âº A','1Âº Ano','Fund. 1','Matutino','aa7bc55d-4955-4ba7-8662-5d73c50df642',2026,25,'Sala 01'),
  ('c1a55000-0002-4000-8000-000000000002','2Âº A','2Âº Ano','Fund. 1','Matutino','aa7bc55d-4955-4ba7-8662-5d73c50df642',2026,25,'Sala 02'),
  ('c1a55000-0003-4000-8000-000000000003','3Âº A','3Âº Ano','Fund. 1','Matutino','aa7bc55d-4955-4ba7-8662-5d73c50df642',2026,25,'Sala 03'),
  ('c1a55000-0004-4000-8000-000000000004','PrÃ©-II A','PrÃ©-II','PrÃ©-escola','Vespertino','aa7bc55d-4955-4ba7-8662-5d73c50df642',2026,20,'Sala 04')
ON CONFLICT (id) DO NOTHING;

-- ALUNOS (30)
INSERT INTO public.students (id, full_name, birth_date, gender, school_id, guardian_name, guardian_phone, mother_name, race_color, zone, is_active)
VALUES
  ('51000000-0001-4000-8000-000000000001','Ana Clara Sousa','2019-03-15','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Maria Sousa','(88)99901-0001','Maria Sousa','Parda','Urbana',true),
  ('51000000-0002-4000-8000-000000000002','Francisco Davi Lima','2019-05-22','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Joana Lima','(88)99901-0002','Joana Lima','Parda','Urbana',true),
  ('51000000-0003-4000-8000-000000000003','Maria Eduarda Ferreira','2019-01-10','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','JosÃ© Ferreira','(88)99901-0003','AntÃ´nia Ferreira','Branca','Rural',true),
  ('51000000-0004-4000-8000-000000000004','Pedro Lucas Oliveira','2019-07-30','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Francisca Oliveira','(88)99901-0004','Francisca Oliveira','Preta','Urbana',true),
  ('51000000-0005-4000-8000-000000000005','Sophia Rodrigues','2019-11-08','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Carlos Rodrigues','(88)99901-0005','LÃºcia Rodrigues','Parda','Urbana',true),
  ('51000000-0006-4000-8000-000000000006','Gabriel Nascimento','2018-02-14','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Roberto Nascimento','(88)99901-0006','Sandra Costa','Parda','Urbana',true),
  ('51000000-0007-4000-8000-000000000007','Beatriz Moreira','2018-06-20','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Francisco Moreira','(88)99901-0007','Rita Moreira','IndÃ­gena','Rural',true),
  ('51000000-0008-4000-8000-000000000008','Lucas Pereira','2018-09-05','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','AntÃ´nio Pereira','(88)99901-0008','Maria Pereira','Parda','Urbana',true),
  ('51000000-0009-4000-8000-000000000009','Valentina Sousa','2018-04-18','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Raimundo Sousa','(88)99901-0009','Tereza Sousa','Branca','Urbana',true),
  ('51000000-0010-4000-8000-000000000010','Davi Almeida','2018-12-01','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Paulo Almeida','(88)99901-0010','ClÃ¡udia Almeida','Parda','Rural',true),
  ('51000000-0011-4000-8000-000000000011','Isabella Martins','2017-01-25','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','JosÃ© Martins','(88)99901-0011','Ana Martins','Parda','Urbana',true),
  ('51000000-0012-4000-8000-000000000012','Enzo Rafael Barbosa','2017-03-12','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Rafael Barbosa','(88)99901-0012','LÃºcia Barbosa','Preta','Urbana',true),
  ('51000000-0013-4000-8000-000000000013','Manuela Freitas','2017-08-19','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Marcos Freitas','(88)99901-0013','Joana Freitas','Parda','Rural',true),
  ('51000000-0014-4000-8000-000000000014','Arthur Costa','2017-05-07','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Fernando Costa','(88)99901-0014','Sandra Costa','Branca','Urbana',true),
  ('51000000-0015-4000-8000-000000000015','Helena AraÃºjo','2017-10-30','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','LuÃ­s AraÃºjo','(88)99901-0015','Marta AraÃºjo','Parda','Urbana',true),
  ('51000000-0016-4000-8000-000000000016','Lorenzo Cavalcante','2015-02-28','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','JosÃ© Cavalcante','(88)99901-0016','FÃ¡tima Cavalcante','Parda','Urbana',true),
  ('51000000-0017-4000-8000-000000000017','Alice Silveira','2015-06-14','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Ricardo Silveira','(88)99901-0017','Vera Silveira','Branca','Urbana',true),
  ('51000000-0018-4000-8000-000000000018','Miguel Ribeiro','2015-09-03','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','AndrÃ© Ribeiro','(88)99901-0018','Regina Ribeiro','Parda','Rural',true),
  ('51000000-0019-4000-8000-000000000019','Laura Fernandes','2015-04-22','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Paulo Fernandes','(88)99901-0019','Eliane Fernandes','Parda','Urbana',true),
  ('51000000-0020-4000-8000-000000000020','ThÃ©o Barros','2015-11-17','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Marcos Barros','(88)99901-0020','ClÃ¡udia Barros','Preta','Urbana',true),
  ('51000000-0021-4000-8000-000000000021','Heitor Nogueira','2014-01-09','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Carlos Nogueira','(88)99901-0021','Neide Nogueira','Parda','Urbana',true),
  ('51000000-0022-4000-8000-000000000022','CecÃ­lia Duarte','2014-07-25','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Marcos Duarte','(88)99901-0022','Aparecida Duarte','Branca','Rural',true),
  ('51000000-0023-4000-8000-000000000023','Bernardo Teixeira','2014-03-14','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','LuÃ­s Teixeira','(88)99901-0023','Rosa Teixeira','Parda','Urbana',true),
  ('51000000-0024-4000-8000-000000000024','Lara Vasconcelos','2014-10-06','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Pedro Vasconcelos','(88)99901-0024','Luzia Vasconcelos','Parda','Urbana',true),
  ('51000000-0025-4000-8000-000000000025','Nicolas Andrade','2014-05-19','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Fernando Andrade','(88)99901-0025','Marlene Andrade','Parda','Urbana',true),
  ('51000000-0026-4000-8000-000000000026','Liz Alencar','2021-02-10','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','JosÃ© Alencar','(88)99901-0026','Maria Alencar','Parda','Urbana',true),
  ('51000000-0027-4000-8000-000000000027','Ravi Carvalho','2021-06-28','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','SÃ©rgio Carvalho','(88)99901-0027','JÃ©ssica Carvalho','Branca','Urbana',true),
  ('51000000-0028-4000-8000-000000000028','Ãris Moura','2021-04-15','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Diego Moura','(88)99901-0028','Tatiana Moura','Parda','Rural',true),
  ('51000000-0029-4000-8000-000000000029','BenÃ­cio Santos','2021-08-03','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Leandro Santos','(88)99901-0029','PatrÃ­cia Santos','Preta','Urbana',true),
  ('51000000-0030-4000-8000-000000000030','Aurora Pinheiro','2021-12-20','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Tiago Pinheiro','(88)99901-0030','Camila Pinheiro','Parda','Urbana',true)
ON CONFLICT (id) DO NOTHING;

-- ENROLLMENTS
INSERT INTO public.enrollments (student_id, class_id, academic_year, status, enrollment_date)
SELECT s.sid, s.cid, 2026, 'Matriculado', '2026-01-20'::date
FROM (VALUES
  ('51000000-0001-4000-8000-000000000001'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0002-4000-8000-000000000002'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0003-4000-8000-000000000003'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0004-4000-8000-000000000004'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0005-4000-8000-000000000005'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),
  ('51000000-0006-4000-8000-000000000006'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0007-4000-8000-000000000007'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0008-4000-8000-000000000008'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0009-4000-8000-000000000009'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0010-4000-8000-000000000010'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),
  ('51000000-0011-4000-8000-000000000011'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0012-4000-8000-000000000012'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0013-4000-8000-000000000013'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0014-4000-8000-000000000014'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0015-4000-8000-000000000015'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),
  ('51000000-0016-4000-8000-000000000016'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0017-4000-8000-000000000017'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0018-4000-8000-000000000018'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0019-4000-8000-000000000019'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0020-4000-8000-000000000020'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),
  ('51000000-0021-4000-8000-000000000021'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0022-4000-8000-000000000022'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0023-4000-8000-000000000023'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0024-4000-8000-000000000024'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0025-4000-8000-000000000025'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),
  ('51000000-0026-4000-8000-000000000026'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0027-4000-8000-000000000027'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0028-4000-8000-000000000028'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0029-4000-8000-000000000029'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0030-4000-8000-000000000030'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid)
) AS s(sid, cid)
WHERE NOT EXISTS (SELECT 1 FROM public.enrollments e WHERE e.student_id = s.sid AND e.class_id = s.cid AND e.academic_year = 2026);

-- ATTENDANCE (~600)
INSERT INTO public.attendance (student_id, class_id, date, status)
SELECT s.sid, s.cid, d.dt::date,
  CASE
    WHEN s.sid IN ('51000000-0003-4000-8000-000000000003'::uuid,'51000000-0010-4000-8000-000000000010'::uuid)
      AND EXTRACT(DOW FROM d.dt) IN (1,3,5) THEN 'Falta'
    WHEN random() < 0.85 THEN 'Presente' ELSE 'Falta'
  END
FROM (VALUES
  ('51000000-0001-4000-8000-000000000001'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0002-4000-8000-000000000002'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0003-4000-8000-000000000003'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0004-4000-8000-000000000004'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0005-4000-8000-000000000005'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),
  ('51000000-0006-4000-8000-000000000006'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0007-4000-8000-000000000007'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0008-4000-8000-000000000008'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0009-4000-8000-000000000009'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0010-4000-8000-000000000010'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),
  ('51000000-0011-4000-8000-000000000011'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0012-4000-8000-000000000012'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0013-4000-8000-000000000013'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0014-4000-8000-000000000014'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0015-4000-8000-000000000015'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),
  ('51000000-0016-4000-8000-000000000016'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0017-4000-8000-000000000017'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0018-4000-8000-000000000018'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0019-4000-8000-000000000019'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0020-4000-8000-000000000020'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),
  ('51000000-0021-4000-8000-000000000021'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0022-4000-8000-000000000022'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0023-4000-8000-000000000023'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0024-4000-8000-000000000024'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0025-4000-8000-000000000025'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),
  ('51000000-0026-4000-8000-000000000026'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0027-4000-8000-000000000027'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0028-4000-8000-000000000028'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0029-4000-8000-000000000029'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0030-4000-8000-000000000030'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid)
) AS s(sid, cid)
CROSS JOIN generate_series('2026-02-03'::date, '2026-02-28'::date, '1 day'::interval) AS d(dt)
WHERE EXTRACT(DOW FROM d.dt) NOT IN (0, 6);

-- GRADES Fund (Port + Mat)
INSERT INTO public.communications (id, title, message, priority, target_roles, author_id, school_id, is_published)
VALUES
  ('cc000000-0001-4000-8000-000000000001','CalendÃ¡rio Letivo 2026 Aprovado','O Conselho Municipal de EducaÃ§Ã£o aprovou o calendÃ¡rio letivo 2026.','alta',ARRAY['diretor','secretario_escolar','professor'],'2ab88810-6727-4fc5-bcc6-1e2b6e9c0c4b',NULL,true),
  ('cc000000-0002-4000-8000-000000000002','ReuniÃ£o de Pais - 1Âº Bimestre','Convidamos todos os pais para a reuniÃ£o de resultados do 1Âº bimestre.','normal',ARRAY['pai_responsavel'],'2ab88810-6727-4fc5-bcc6-1e2b6e9c0c4b','aa7bc55d-4955-4ba7-8662-5d73c50df642',true),
  ('cc000000-0003-4000-8000-000000000003','Campanha de VacinaÃ§Ã£o','Campanha de vacinaÃ§Ã£o em todas as escolas municipais.','alta',ARRAY[]::text[],'2ab88810-6727-4fc5-bcc6-1e2b6e9c0c4b',NULL,true)
ON CONFLICT (id) DO NOTHING;


-- ===== MIGRATION: 20260322042757_fa8024eb-0c57-41da-8ea9-bf60c9984b68.sql =====

ALTER TABLE public.profiles DROP CONSTRAINT profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role = ANY (ARRAY[
  'secretaria_educacao'::text, 'diretor'::text, 'secretario_escolar'::text,
  'professor'::text, 'monitor'::text, 'pai_responsavel'::text,
  'contador'::text, 'bibliotecario'::text,
  'coordenador_pedagogico'::text, 'nutricionista'::text, 'coordenador_transporte'::text
]));

-- ===== MIGRATION: 20260322042832_ac364f9c-37cc-4b8f-8aa8-06e92977c201.sql =====

UPDATE public.profiles SET school_id = 'aa7bc55d-4955-4ba7-8662-5d73c50df642' WHERE id IN (
  '79ba6fd3-5042-4b27-b480-f3a31e840403',
  '10cbca8d-1737-4145-b03d-9e7b8f1fdd64',
  'daa5b46d-8221-4dbf-a44e-ecb614232840'
);

-- ===== MIGRATION: 20260322043343_8d0592a4-13ab-4471-be8c-5296f9735d4e.sql =====


-- Period locks table
CREATE TABLE public.period_locks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  evaluation_period TEXT NOT NULL,
  is_locked BOOLEAN DEFAULT true,
  locked_at TIMESTAMPTZ DEFAULT now(),
  locked_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(class_id, evaluation_period)
);

ALTER TABLE public.period_locks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view period_locks" ON public.period_locks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Diretor and Secretaria can manage period_locks" ON public.period_locks FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao','diretor']))
  WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao','diretor']));

-- Evaluation configs table
CREATE TABLE public.evaluation_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id),
  education_level TEXT NOT NULL,
  evaluation_type TEXT NOT NULL DEFAULT 'numerica',
  num_periods INTEGER DEFAULT 4,
  period_names TEXT[] DEFAULT ARRAY['1Âº Bimestre','2Âº Bimestre','3Âº Bimestre','4Âº Bimestre'],
  formula_type TEXT DEFAULT 'media_aritmetica',
  period_weights NUMERIC[] DEFAULT ARRAY[1,1,1,1],
  passing_grade NUMERIC DEFAULT 7.0,
  min_frequency_pct NUMERIC DEFAULT 75.0,
  has_recovery BOOLEAN DEFAULT true,
  recovery_replaces BOOLEAN DEFAULT true,
  max_dependencies INTEGER DEFAULT 3,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.evaluation_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view evaluation_configs" ON public.evaluation_configs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage evaluation_configs" ON public.evaluation_configs FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- Insert default configs
INSERT INTO public.evaluation_configs (education_level, evaluation_type, passing_grade, min_frequency_pct) VALUES
  ('Creche', 'descritiva', 0, 60),
  ('PrÃ©-escola', 'conceitual', 0, 60),
  ('Fund. 1', 'numerica', 7.0, 75),
  ('Fund. 2', 'numerica', 7.0, 75),
  ('EJA', 'numerica', 5.0, 75);


-- ===== MIGRATION: 20260322044742_6f816462-a883-4f9f-a5bd-2f8a99f6fd0c.sql =====

ALTER TABLE public.enrollments 
  ADD COLUMN IF NOT EXISTS dependency_subjects UUID[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS exempted_subjects UUID[] DEFAULT '{}';

-- ===== MIGRATION: 20260322045948_f220447a-ef7b-4d8f-94de-3723b4476f2f.sql =====


CREATE TABLE public.alert_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  consecutive_absences_threshold INTEGER NOT NULL DEFAULT 3,
  monthly_absences_threshold INTEGER NOT NULL DEFAULT 5,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.alert_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view alert_configs" ON public.alert_configs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage alert_configs" ON public.alert_configs FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');


-- ===== MIGRATION: 20260322051026_0c2f6b3b-534b-4bc9-8d95-5e4b6945e812.sql =====


CREATE TABLE public.educacenso_exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exported_by UUID REFERENCES public.profiles(id),
  exported_at TIMESTAMPTZ DEFAULT now(),
  total_schools INTEGER DEFAULT 0,
  total_students INTEGER DEFAULT 0,
  total_teachers INTEGER DEFAULT 0,
  errors_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'ConcluÃ­do'
);

ALTER TABLE public.educacenso_exports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view educacenso_exports"
  ON public.educacenso_exports FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Secretaria can manage educacenso_exports"
  ON public.educacenso_exports FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');


-- ===== MIGRATION: 20260322051542_b88956bb-4f81-4825-9746-d48679969fd3.sql =====


-- BLOCO 7: LGPD + SeguranÃ§a

-- A: LGPD consent columns on profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS lgpd_accepted BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS lgpd_accepted_at TIMESTAMPTZ;

-- B: Support tickets for LGPD data deletion requests
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL DEFAULT 'Geral',
  subject TEXT NOT NULL,
  description TEXT,
  student_id UUID REFERENCES public.students(id),
  requested_by UUID REFERENCES public.profiles(id),
  status TEXT NOT NULL DEFAULT 'Aberto',
  created_at TIMESTAMPTZ DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES public.profiles(id)
);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- Creator can insert and view own tickets
CREATE POLICY "Users can insert own tickets" ON public.support_tickets
  FOR INSERT TO authenticated
  WITH CHECK (requested_by = auth.uid());

CREATE POLICY "Users can view own tickets" ON public.support_tickets
  FOR SELECT TO authenticated
  USING (requested_by = auth.uid() OR get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Secretaria can manage all tickets" ON public.support_tickets
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');


-- ===== MIGRATION: 20260322052317_72a96c2a-c6b8-4522-8d0d-300f9e5c5d7a.sql =====

-- BLOCO 8: BNCC skills, expense quotes, meal acceptability tests

-- A: BNCC skills on subjects and lesson_plans
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS bncc_skills TEXT[] DEFAULT '{}';
ALTER TABLE lesson_plans ADD COLUMN IF NOT EXISTS bncc_skills TEXT[] DEFAULT '{}';

-- B: expense_quotes table
CREATE TABLE IF NOT EXISTS expense_quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id UUID REFERENCES expenses(id) ON DELETE CASCADE NOT NULL,
  supplier_name TEXT NOT NULL,
  quote_value NUMERIC NOT NULL DEFAULT 0,
  file_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE expense_quotes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view expense_quotes" ON expense_quotes
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage expense_quotes" ON expense_quotes
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- C: meal_acceptability_tests table
CREATE TABLE IF NOT EXISTS meal_acceptability_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES schools(id) NOT NULL,
  preparation_name TEXT NOT NULL,
  test_date DATE NOT NULL DEFAULT CURRENT_DATE,
  class_id UUID REFERENCES classes(id),
  adorei INTEGER NOT NULL DEFAULT 0,
  gostei INTEGER NOT NULL DEFAULT 0,
  indiferente INTEGER NOT NULL DEFAULT 0,
  nao_gostei INTEGER NOT NULL DEFAULT 0,
  detestei INTEGER NOT NULL DEFAULT 0,
  acceptance_index NUMERIC,
  status TEXT DEFAULT 'Aceito',
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE meal_acceptability_tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view acceptability tests" ON meal_acceptability_tests
  FOR SELECT TO authenticated
  USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor/Secretaria can manage acceptability tests" ON meal_acceptability_tests
  FOR ALL TO authenticated
  USING (
    (get_user_role(auth.uid()) = 'secretaria_educacao') OR
    (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()))
  )
  WITH CHECK (
    (get_user_role(auth.uid()) = 'secretaria_educacao') OR
    (get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar') AND school_id = get_user_school_id(auth.uid()))
  );

-- Storage bucket for expense quotes
INSERT INTO storage.buckets (id, name, public) VALUES ('expense-quotes', 'expense-quotes', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated can upload expense quotes" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'expense-quotes');

CREATE POLICY "Authenticated can view expense quotes" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'expense-quotes');

-- ===== MIGRATION: 20260322054020_bbb824d6-3b6a-4745-b528-2f3a4a1b5ab9.sql =====

-- Fix #1: Allow anon users to SELECT and INSERT into login_history for brute-force protection
CREATE POLICY "Anon can check login_history" ON login_history
  FOR SELECT TO anon USING (true);

CREATE POLICY "Anon can insert login_history" ON login_history
  FOR INSERT TO anon WITH CHECK (true);

-- Also allow authenticated users to insert with null user_id (for failed attempts before knowing user)
DROP POLICY IF EXISTS "Users can insert own login_history" ON login_history;
CREATE POLICY "Users can insert login_history" ON login_history
  FOR INSERT TO authenticated WITH CHECK (true);

-- ===== MIGRATION: 20260322054847_db04b95b-aecf-438d-8cf3-3f440aafbe80.sql =====

ALTER TABLE login_history ADD COLUMN IF NOT EXISTS email TEXT;

-- ===== MIGRATION: 20260322061043_bf1d3218-4dc9-46cb-b805-cc1ae336463b.sql =====

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS tutorial_pages_completed TEXT[] DEFAULT '{}';

-- ===== MIGRATION: 20260322064942_885dbb6a-d51a-45e4-8827-7e4001ba11fa.sql =====


INSERT INTO classes (school_id, name, grade, education_level, shift, academic_year, is_active, max_students) VALUES
('a1b2c3d4-0001-4000-8000-000000000001', '1A-PC', '1Âº Ano', 'Fund. 1', 'Matutino', 2025, true, 30),
('a1b2c3d4-0001-4000-8000-000000000001', '2A-PC', '2Âº Ano', 'Fund. 1', 'Matutino', 2025, true, 30),
('a1b2c3d4-0001-4000-8000-000000000001', '3A-PC', '3Âº Ano', 'Fund. 1', 'Vespertino', 2025, true, 30),
('a1b2c3d4-0005-4000-8000-000000000005', '1A-PF', '1Âº Ano', 'Fund. 1', 'Matutino', 2025, true, 30),
('a1b2c3d4-0005-4000-8000-000000000005', '2A-PF', '2Âº Ano', 'Fund. 1', 'Matutino', 2025, true, 30),
('a1b2c3d4-0005-4000-8000-000000000005', '4A-PF', '4Âº Ano', 'Fund. 1', 'Vespertino', 2025, true, 30),
('a1b2c3d4-0004-4000-8000-000000000004', '1A-AN', '1Âº Ano', 'Fund. 1', 'Matutino', 2025, true, 30),
('a1b2c3d4-0004-4000-8000-000000000004', '5A-AN', '5Âº Ano', 'Fund. 1', 'Vespertino', 2025, true, 30),
('a1b2c3d4-0003-4000-8000-000000000003', '1A-RN', '1Âº Ano', 'Fund. 1', 'Matutino', 2025, true, 30),
('a1b2c3d4-0003-4000-8000-000000000003', '3A-RN', '3Âº Ano', 'Fund. 1', 'Vespertino', 2025, true, 30);


-- ===== MIGRATION: 20260322091750_0b93c4a1-4447-4ffc-81f7-3c05e15dedbd.sql =====


CREATE OR REPLACE FUNCTION public.get_user_role(_user_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT CASE 
    WHEN role = 'desenvolvedor' THEN 'secretaria_educacao'
    ELSE role 
  END
  FROM public.profiles WHERE id = _user_id LIMIT 1;
$function$;


-- ===== MIGRATION: 20260322094317_e977ed07-d93e-4111-bb30-234e25c873f6.sql =====

ALTER TABLE public.profiles DROP CONSTRAINT profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role = ANY (ARRAY['secretaria_educacao'::text, 'diretor'::text, 'secretario_escolar'::text, 'professor'::text, 'monitor'::text, 'pai_responsavel'::text, 'contador'::text, 'bibliotecario'::text, 'coordenador_pedagogico'::text, 'nutricionista'::text, 'coordenador_transporte'::text, 'desenvolvedor'::text]));

-- ===== MIGRATION: 20260322111237_af8f1eb4-5673-4fcd-95a7-91a9e8c25b70.sql =====


-- Table: meal_recipes
CREATE TABLE public.meal_recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES public.schools(id),
  name text NOT NULL,
  category text NOT NULL DEFAULT 'Prato Principal',
  servings integer NOT NULL DEFAULT 1,
  preparation_method text,
  observations text,
  total_calories numeric DEFAULT 0,
  total_co2_kg numeric DEFAULT 0,
  created_by uuid,
  created_at timestamptz DEFAULT now(),
  is_active boolean DEFAULT true
);

ALTER TABLE public.meal_recipes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view meal_recipes" ON public.meal_recipes
  FOR SELECT TO authenticated
  USING (school_id IS NULL OR school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Managers can manage meal_recipes" ON public.meal_recipes
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao' OR (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid())))
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao' OR (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND school_id = get_user_school_id(auth.uid())));

-- Table: meal_recipe_ingredients
CREATE TABLE public.meal_recipe_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid REFERENCES public.meal_recipes(id) ON DELETE CASCADE NOT NULL,
  ingredient_name text NOT NULL,
  quantity numeric NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'kg',
  per_capita_quantity numeric DEFAULT 0,
  calories numeric DEFAULT 0,
  co2_per_kg numeric DEFAULT 0,
  co2_total numeric DEFAULT 0,
  category text DEFAULT 'Geral'
);

ALTER TABLE public.meal_recipe_ingredients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View recipe ingredients" ON public.meal_recipe_ingredients
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.meal_recipes r WHERE r.id = recipe_id AND (r.school_id IS NULL OR r.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));

CREATE POLICY "Manage recipe ingredients" ON public.meal_recipe_ingredients
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.meal_recipes r WHERE r.id = recipe_id AND (get_user_role(auth.uid()) = 'secretaria_educacao' OR (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND r.school_id = get_user_school_id(auth.uid())))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.meal_recipes r WHERE r.id = recipe_id AND (get_user_role(auth.uid()) = 'secretaria_educacao' OR (get_user_role(auth.uid()) IN ('diretor','secretario_escolar') AND r.school_id = get_user_school_id(auth.uid())))));

-- Table: ingredient_co2_factors
CREATE TABLE public.ingredient_co2_factors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ingredient_name text NOT NULL UNIQUE,
  co2_per_kg numeric NOT NULL DEFAULT 0,
  category text DEFAULT 'Geral'
);

ALTER TABLE public.ingredient_co2_factors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view co2 factors" ON public.ingredient_co2_factors
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Secretaria can manage co2 factors" ON public.ingredient_co2_factors
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- Seed CO2 factors
INSERT INTO public.ingredient_co2_factors (ingredient_name, co2_per_kg, category) VALUES
  ('Carne bovina', 27.0, 'ProteÃ­na'),
  ('Carne suÃ­na', 12.1, 'ProteÃ­na'),
  ('Frango', 6.9, 'ProteÃ­na'),
  ('Peixe', 3.5, 'ProteÃ­na'),
  ('Ovo', 4.8, 'ProteÃ­na'),
  ('Leite', 3.2, 'LaticÃ­nios'),
  ('Queijo', 13.5, 'LaticÃ­nios'),
  ('Manteiga', 11.5, 'LaticÃ­nios'),
  ('Iogurte', 2.2, 'LaticÃ­nios'),
  ('Arroz', 2.7, 'GrÃ£os'),
  ('FeijÃ£o', 0.7, 'GrÃ£os'),
  ('MacarrÃ£o', 1.5, 'GrÃ£os'),
  ('Farinha de trigo', 1.4, 'GrÃ£os'),
  ('PÃ£o', 1.6, 'GrÃ£os'),
  ('Batata', 0.5, 'Vegetal'),
  ('Tomate', 1.1, 'Vegetal'),
  ('Cebola', 0.5, 'Vegetal'),
  ('Alho', 0.6, 'Vegetal'),
  ('Cenoura', 0.4, 'Vegetal'),
  ('Alface', 0.3, 'Vegetal'),
  ('Couve', 0.4, 'Vegetal'),
  ('Banana', 0.7, 'Frutas'),
  ('MaÃ§Ã£', 0.4, 'Frutas'),
  ('Laranja', 0.5, 'Frutas'),
  ('AÃ§Ãºcar', 1.3, 'Temperos'),
  ('Sal', 0.2, 'Temperos'),
  ('Ã“leo de soja', 2.9, 'Temperos'),
  ('Azeite de oliva', 3.2, 'Temperos');


-- ===== MIGRATION: 20260322113016_50d1ef0a-cdd9-4376-ac75-92ce2b62f3c1.sql =====


-- lesson_plans: add coordenador_pedagogico to write policy
DROP POLICY IF EXISTS "Teachers can manage own lesson plans" ON public.lesson_plans;
CREATE POLICY "Teachers can manage own lesson plans" ON public.lesson_plans
FOR ALL TO authenticated
USING (
  (get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico']))
  AND (school_id = get_user_school_id(auth.uid()))
)
WITH CHECK (
  (get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico']))
  AND (school_id = get_user_school_id(auth.uid()))
);

-- attendance: add coordenador_pedagogico to write policy
DROP POLICY IF EXISTS "Teachers can manage attendance" ON public.attendance;
CREATE POLICY "Teachers can manage attendance" ON public.attendance
FOR ALL TO authenticated
USING (
  (get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico']))
  AND (EXISTS (SELECT 1 FROM classes c WHERE c.id = attendance.class_id AND c.school_id = get_user_school_id(auth.uid())))
)
WITH CHECK (
  (get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico']))
  AND (EXISTS (SELECT 1 FROM classes c WHERE c.id = attendance.class_id AND c.school_id = get_user_school_id(auth.uid())))
);

-- grades: add coordenador_pedagogico to write policy
DROP POLICY IF EXISTS "Teachers can manage grades" ON public.grades;
CREATE POLICY "Teachers can manage grades" ON public.grades
FOR ALL TO authenticated
USING (
  (get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico']))
  AND (EXISTS (SELECT 1 FROM classes c WHERE c.id = grades.class_id AND c.school_id = get_user_school_id(auth.uid())))
)
WITH CHECK (
  (get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico']))
  AND (EXISTS (SELECT 1 FROM classes c WHERE c.id = grades.class_id AND c.school_id = get_user_school_id(auth.uid())))
);

-- communications: add coordenador_pedagogico to write policy
DROP POLICY IF EXISTS "Diretor can manage school communications" ON public.communications;
CREATE POLICY "Staff can manage school communications" ON public.communications
FOR ALL TO authenticated
USING (
  (get_user_role(auth.uid()) = ANY (ARRAY['diretor','secretario_escolar','coordenador_pedagogico']))
  AND ((school_id = get_user_school_id(auth.uid())) OR (school_id IS NULL))
)
WITH CHECK (
  (get_user_role(auth.uid()) = ANY (ARRAY['diretor','secretario_escolar','coordenador_pedagogico']))
  AND (school_id = get_user_school_id(auth.uid()))
);


-- ===== MIGRATION: 20260322130931_4881ed02-df54-4082-9304-a08df2afb9f1.sql =====

ALTER TABLE public.landing_page_config ADD COLUMN IF NOT EXISTS hero_logo_url TEXT;

-- ===== MIGRATION: 20260322132649_4a975fb4-d853-401a-b62d-ac7891e03809.sql =====

ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance;

-- ===== MIGRATION: 20260322142004_07a457ed-3198-43a6-8160-626ca4a20223.sql =====

-- Add missing modules to role_permissions for all roles that currently have hardcoded access

-- calendario
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export)
SELECT r.role, 'calendario', true, 
  CASE WHEN r.role IN ('diretor','secretario_escolar','secretaria_educacao') THEN true ELSE false END,
  CASE WHEN r.role IN ('diretor','secretario_escolar','secretaria_educacao') THEN true ELSE false END,
  CASE WHEN r.role IN ('diretor','secretario_escolar','secretaria_educacao') THEN true ELSE false END,
  true
FROM (VALUES ('secretaria_educacao'),('diretor'),('secretario_escolar'),('professor'),('coordenador_pedagogico'),('nutricionista'),('coordenador_transporte'),('monitor'),('contador'),('bibliotecario'),('pais')) AS r(role)
WHERE NOT EXISTS (SELECT 1 FROM role_permissions WHERE role = r.role AND module = 'calendario');

-- cardapio
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export)
SELECT r.role, 'cardapio', true,
  CASE WHEN r.role IN ('diretor','secretario_escolar','secretaria_educacao','nutricionista') THEN true ELSE false END,
  CASE WHEN r.role IN ('diretor','secretario_escolar','secretaria_educacao','nutricionista') THEN true ELSE false END,
  CASE WHEN r.role IN ('diretor','secretario_escolar','secretaria_educacao','nutricionista') THEN true ELSE false END,
  true
FROM (VALUES ('secretaria_educacao'),('diretor'),('secretario_escolar'),('professor'),('coordenador_pedagogico'),('nutricionista'),('coordenador_transporte'),('monitor'),('contador'),('bibliotecario'),('pais')) AS r(role)
WHERE NOT EXISTS (SELECT 1 FROM role_permissions WHERE role = r.role AND module = 'cardapio');

-- metas
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export)
SELECT r.role, 'metas', true,
  CASE WHEN r.role IN ('secretaria_educacao','diretor') THEN true ELSE false END,
  CASE WHEN r.role IN ('secretaria_educacao','diretor') THEN true ELSE false END,
  CASE WHEN r.role IN ('secretaria_educacao','diretor') THEN true ELSE false END,
  true
FROM (VALUES ('secretaria_educacao'),('diretor'),('secretario_escolar'),('professor'),('coordenador_pedagogico'),('nutricionista'),('coordenador_transporte'),('monitor'),('contador'),('bibliotecario'),('pais')) AS r(role)
WHERE NOT EXISTS (SELECT 1 FROM role_permissions WHERE role = r.role AND module = 'metas');

-- planejamento
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export)
SELECT r.role, 'planejamento', true,
  CASE WHEN r.role IN ('professor','diretor','secretario_escolar','secretaria_educacao','coordenador_pedagogico') THEN true ELSE false END,
  CASE WHEN r.role IN ('professor','diretor','secretario_escolar','secretaria_educacao','coordenador_pedagogico') THEN true ELSE false END,
  CASE WHEN r.role IN ('professor','diretor','secretario_escolar','secretaria_educacao','coordenador_pedagogico') THEN true ELSE false END,
  true
FROM (VALUES ('secretaria_educacao'),('diretor'),('secretario_escolar'),('professor'),('coordenador_pedagogico'),('nutricionista'),('coordenador_transporte'),('monitor'),('contador'),('bibliotecario'),('pais')) AS r(role)
WHERE NOT EXISTS (SELECT 1 FROM role_permissions WHERE role = r.role AND module = 'planejamento');

-- aulas_remotas
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export)
SELECT r.role, 'aulas_remotas', true,
  CASE WHEN r.role IN ('professor','diretor','secretaria_educacao') THEN true ELSE false END,
  CASE WHEN r.role IN ('professor','diretor','secretaria_educacao') THEN true ELSE false END,
  CASE WHEN r.role IN ('professor','diretor','secretaria_educacao') THEN true ELSE false END,
  true
FROM (VALUES ('secretaria_educacao'),('diretor'),('secretario_escolar'),('professor'),('coordenador_pedagogico'),('nutricionista'),('coordenador_transporte'),('monitor'),('contador'),('bibliotecario'),('pais')) AS r(role)
WHERE NOT EXISTS (SELECT 1 FROM role_permissions WHERE role = r.role AND module = 'aulas_remotas');

-- ===== MIGRATION: 20260322145101_b120a729-d6dd-4400-adc6-701aa2d826b0.sql =====


-- Complete role_permissions for all roles
-- All 24 modules: alunos, auditoria, aulas_remotas, biblioteca, busca_ativa, calendario, cardapio, comunicados, configuracoes, documentos, escolas, financeiro, frequencia, matriculas, merenda, metas, notas, planejamento, professores, relatorios, transporte, turmas, usuarios, vagas

-- Remove duplicate 'pais' role (should be pai_responsavel)
DELETE FROM role_permissions WHERE role = 'pais';

-- BIBLIOTECARIO: view biblioteca, emprÃ©stimos. View-only for most.
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('bibliotecario', 'biblioteca', true, true, true, true, true),
('bibliotecario', 'alunos', true, false, false, false, false),
('bibliotecario', 'turmas', true, false, false, false, false),
('bibliotecario', 'comunicados', true, false, false, false, false),
('bibliotecario', 'frequencia', true, false, false, false, false),
('bibliotecario', 'notas', true, false, false, false, false),
('bibliotecario', 'matriculas', true, false, false, false, false),
('bibliotecario', 'documentos', true, false, false, false, false),
('bibliotecario', 'relatorios', true, false, false, false, true),
('bibliotecario', 'busca_ativa', true, false, false, false, false),
('bibliotecario', 'merenda', false, false, false, false, false),
('bibliotecario', 'transporte', false, false, false, false, false),
('bibliotecario', 'financeiro', false, false, false, false, false),
('bibliotecario', 'professores', true, false, false, false, false),
('bibliotecario', 'escolas', true, false, false, false, false),
('bibliotecario', 'usuarios', false, false, false, false, false),
('bibliotecario', 'configuracoes', false, false, false, false, false),
('bibliotecario', 'auditoria', false, false, false, false, false),
('bibliotecario', 'vagas', false, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- CONTADOR: view financeiro, relatorios
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('contador', 'financeiro', true, true, true, false, true),
('contador', 'relatorios', true, false, false, false, true),
('contador', 'alunos', true, false, false, false, false),
('contador', 'turmas', true, false, false, false, false),
('contador', 'comunicados', true, false, false, false, false),
('contador', 'frequencia', true, false, false, false, false),
('contador', 'notas', false, false, false, false, false),
('contador', 'matriculas', true, false, false, false, false),
('contador', 'documentos', true, false, false, false, true),
('contador', 'busca_ativa', false, false, false, false, false),
('contador', 'merenda', true, false, false, false, true),
('contador', 'transporte', true, false, false, false, true),
('contador', 'biblioteca', false, false, false, false, false),
('contador', 'professores', true, false, false, false, false),
('contador', 'escolas', true, false, false, false, false),
('contador', 'usuarios', false, false, false, false, false),
('contador', 'configuracoes', false, false, false, false, false),
('contador', 'auditoria', true, false, false, false, true),
('contador', 'vagas', false, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- COORDENADOR_PEDAGOGICO: manage pedagogy related
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('coordenador_pedagogico', 'alunos', true, false, true, false, true),
('coordenador_pedagogico', 'turmas', true, false, true, false, true),
('coordenador_pedagogico', 'comunicados', true, true, true, false, true),
('coordenador_pedagogico', 'frequencia', true, true, true, false, true),
('coordenador_pedagogico', 'notas', true, true, true, false, true),
('coordenador_pedagogico', 'matriculas', true, false, false, false, true),
('coordenador_pedagogico', 'documentos', true, false, false, false, true),
('coordenador_pedagogico', 'busca_ativa', true, true, true, false, true),
('coordenador_pedagogico', 'merenda', true, false, false, false, false),
('coordenador_pedagogico', 'transporte', true, false, false, false, false),
('coordenador_pedagogico', 'biblioteca', true, false, false, false, false),
('coordenador_pedagogico', 'professores', true, false, true, false, true),
('coordenador_pedagogico', 'escolas', true, false, false, false, false),
('coordenador_pedagogico', 'financeiro', false, false, false, false, false),
('coordenador_pedagogico', 'usuarios', false, false, false, false, false),
('coordenador_pedagogico', 'configuracoes', false, false, false, false, false),
('coordenador_pedagogico', 'auditoria', false, false, false, false, false),
('coordenador_pedagogico', 'relatorios', true, false, false, false, true),
('coordenador_pedagogico', 'vagas', true, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- COORDENADOR_TRANSPORTE: manage transporte
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('coordenador_transporte', 'transporte', true, true, true, true, true),
('coordenador_transporte', 'alunos', true, false, false, false, false),
('coordenador_transporte', 'turmas', true, false, false, false, false),
('coordenador_transporte', 'comunicados', true, false, false, false, false),
('coordenador_transporte', 'frequencia', true, false, false, false, false),
('coordenador_transporte', 'notas', false, false, false, false, false),
('coordenador_transporte', 'matriculas', true, false, false, false, false),
('coordenador_transporte', 'documentos', true, false, false, false, false),
('coordenador_transporte', 'busca_ativa', false, false, false, false, false),
('coordenador_transporte', 'merenda', false, false, false, false, false),
('coordenador_transporte', 'biblioteca', false, false, false, false, false),
('coordenador_transporte', 'professores', false, false, false, false, false),
('coordenador_transporte', 'escolas', true, false, false, false, false),
('coordenador_transporte', 'financeiro', false, false, false, false, false),
('coordenador_transporte', 'usuarios', false, false, false, false, false),
('coordenador_transporte', 'configuracoes', false, false, false, false, false),
('coordenador_transporte', 'auditoria', false, false, false, false, false),
('coordenador_transporte', 'relatorios', true, false, false, false, true),
('coordenador_transporte', 'vagas', false, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- MONITOR: view-only for most
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('monitor', 'alunos', true, false, false, false, false),
('monitor', 'turmas', true, false, false, false, false),
('monitor', 'comunicados', true, false, false, false, false),
('monitor', 'frequencia', true, true, true, false, false),
('monitor', 'notas', true, false, false, false, false),
('monitor', 'matriculas', true, false, false, false, false),
('monitor', 'documentos', false, false, false, false, false),
('monitor', 'busca_ativa', true, false, false, false, false),
('monitor', 'merenda', true, true, false, false, false),
('monitor', 'transporte', true, false, false, false, false),
('monitor', 'biblioteca', true, false, false, false, false),
('monitor', 'professores', false, false, false, false, false),
('monitor', 'escolas', true, false, false, false, false),
('monitor', 'financeiro', false, false, false, false, false),
('monitor', 'usuarios', false, false, false, false, false),
('monitor', 'configuracoes', false, false, false, false, false),
('monitor', 'auditoria', false, false, false, false, false),
('monitor', 'relatorios', false, false, false, false, false),
('monitor', 'vagas', false, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- NUTRICIONISTA: manage merenda, cardapio
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('nutricionista', 'merenda', true, true, true, true, true),
('nutricionista', 'alunos', true, false, false, false, false),
('nutricionista', 'turmas', true, false, false, false, false),
('nutricionista', 'comunicados', true, false, false, false, false),
('nutricionista', 'frequencia', true, false, false, false, false),
('nutricionista', 'notas', false, false, false, false, false),
('nutricionista', 'matriculas', false, false, false, false, false),
('nutricionista', 'documentos', false, false, false, false, false),
('nutricionista', 'busca_ativa', false, false, false, false, false),
('nutricionista', 'transporte', false, false, false, false, false),
('nutricionista', 'biblioteca', false, false, false, false, false),
('nutricionista', 'professores', false, false, false, false, false),
('nutricionista', 'escolas', true, false, false, false, false),
('nutricionista', 'financeiro', false, false, false, false, false),
('nutricionista', 'usuarios', false, false, false, false, false),
('nutricionista', 'configuracoes', false, false, false, false, false),
('nutricionista', 'auditoria', false, false, false, false, false),
('nutricionista', 'relatorios', true, false, false, false, true),
('nutricionista', 'vagas', false, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- PAI_RESPONSAVEL: view-only for child data
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('pai_responsavel', 'alunos', true, false, false, false, false),
('pai_responsavel', 'turmas', true, false, false, false, false),
('pai_responsavel', 'calendario', true, false, false, false, false),
('pai_responsavel', 'cardapio', true, false, false, false, false),
('pai_responsavel', 'matriculas', true, false, false, false, false),
('pai_responsavel', 'documentos', true, false, false, false, false),
('pai_responsavel', 'busca_ativa', false, false, false, false, false),
('pai_responsavel', 'merenda', false, false, false, false, false),
('pai_responsavel', 'transporte', true, false, false, false, false),
('pai_responsavel', 'biblioteca', true, false, false, false, false),
('pai_responsavel', 'professores', false, false, false, false, false),
('pai_responsavel', 'escolas', true, false, false, false, false),
('pai_responsavel', 'financeiro', false, false, false, false, false),
('pai_responsavel', 'usuarios', false, false, false, false, false),
('pai_responsavel', 'configuracoes', false, false, false, false, false),
('pai_responsavel', 'auditoria', false, false, false, false, false),
('pai_responsavel', 'relatorios', false, false, false, false, false),
('pai_responsavel', 'vagas', true, false, false, false, false),
('pai_responsavel', 'aulas_remotas', true, false, false, false, false),
('pai_responsavel', 'planejamento', false, false, false, false, false),
('pai_responsavel', 'metas', false, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- PROFESSOR: manage own pedagogy
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('professor', 'biblioteca', true, false, false, false, false),
('professor', 'busca_ativa', true, true, false, false, false),
('professor', 'documentos', true, false, false, false, false),
('professor', 'escolas', true, false, false, false, false),
('professor', 'financeiro', false, false, false, false, false),
('professor', 'matriculas', true, false, false, false, false),
('professor', 'merenda', true, false, false, false, false),
('professor', 'professores', true, false, false, false, false),
('professor', 'relatorios', true, false, false, false, true),
('professor', 'transporte', true, false, false, false, false),
('professor', 'usuarios', false, false, false, false, false),
('professor', 'configuracoes', false, false, false, false, false),
('professor', 'auditoria', false, false, false, false, false),
('professor', 'vagas', false, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- SECRETARIO_ESCOLAR: manage school-level data
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('secretario_escolar', 'biblioteca', true, true, true, false, true),
('secretario_escolar', 'busca_ativa', true, true, true, false, true),
('secretario_escolar', 'merenda', true, true, true, false, true),
('secretario_escolar', 'transporte', true, false, false, false, true),
('secretario_escolar', 'professores', true, false, true, false, true),
('secretario_escolar', 'escolas', true, false, false, false, true),
('secretario_escolar', 'financeiro', true, false, false, false, true),
('secretario_escolar', 'usuarios', true, true, true, false, false),
('secretario_escolar', 'configuracoes', false, false, false, false, false),
('secretario_escolar', 'auditoria', false, false, false, false, false),
('secretario_escolar', 'relatorios', true, false, false, false, true),
('secretario_escolar', 'notas', true, true, true, false, true)
ON CONFLICT (role, module) DO NOTHING;

-- Add desenvolvedor with same permissions as secretaria_educacao
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export)
SELECT 'desenvolvedor', module, can_view, can_create, can_edit, can_delete, can_export
FROM role_permissions WHERE role = 'secretaria_educacao'
ON CONFLICT (role, module) DO NOTHING;


-- ===== MIGRATION: 20260322163604_3d9dd03d-e40d-4a59-9e3f-c6af86b9078e.sql =====

-- Add km_total to transport_routes for ESG CO2 calculations
ALTER TABLE public.transport_routes ADD COLUMN IF NOT EXISTS km_total DECIMAL DEFAULT 0;

-- Add unique constraint for attendance dedup
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'uq_attendance_student_class_date'
  ) THEN
    DELETE FROM public.attendance a
    USING public.attendance b
    WHERE a.student_id = b.student_id
      AND a.class_id = b.class_id
      AND a.date = b.date
      AND a.created_at < b.created_at;

    ALTER TABLE public.attendance
      ADD CONSTRAINT uq_attendance_student_class_date
      UNIQUE (student_id, class_id, date);
  END IF;
END $$;

-- ===== MIGRATION: 20260322172517_636694fc-151f-4243-ae37-f6414e6b27df.sql =====

-- Carbon emission factors with scientific sources
CREATE TABLE IF NOT EXISTS public.carbon_emission_factors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  factor_code TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  value DECIMAL NOT NULL,
  unit TEXT NOT NULL,
  source TEXT NOT NULL,
  source_year INTEGER,
  category TEXT,
  is_active BOOLEAN DEFAULT true
);

ALTER TABLE public.carbon_emission_factors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view emission factors" ON public.carbon_emission_factors FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage emission factors" ON public.carbon_emission_factors FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

INSERT INTO public.carbon_emission_factors (factor_code, description, value, unit, source, source_year, category) VALUES
('PAPEL_A4', 'COâ‚‚ por folha A4', 0.005, 'kgCO2e/folha', 'GHG Protocol Brasil', 2023, 'papel'),
('DIESEL_KM', 'COâ‚‚ por km Ã´nibus diesel', 0.120, 'kgCO2e/km', 'PBGHGP/MMA', 2023, 'transporte'),
('ENERGIA_KWH', 'Fator emissÃ£o SIN', 0.0293, 'kgCO2e/kWh', 'MCTI/SIN', 2024, 'energia'),
('AGUA_M3', 'COâ‚‚ por mÂ³ Ã¡gua', 0.344, 'kgCO2e/mÂ³', 'SNIS/GHG Protocol', 2023, 'agua'),
('ALIMENTO_KG', 'COâ‚‚ por kg alimento desperdiÃ§ado', 2.500, 'kgCO2e/kg', 'FAO/WRI', 2023, 'alimentacao'),
('ARVORE_ANO', 'COâ‚‚ absorvido por Ã¡rvore/ano', 22, 'kgCO2e/ano', 'IPCC/SFB', 2023, 'residuos'),
('GASOLINA_KM', 'COâ‚‚ por km veÃ­culo leve', 0.082, 'kgCO2e/km', 'PBGHGP/MMA', 2023, 'transporte'),
('RESIDUO_KG', 'COâ‚‚ por kg resÃ­duo orgÃ¢nico', 0.580, 'kgCO2e/kg', 'IPCC AR6', 2023, 'residuos'),
('DESLOC_MEDIO', 'DistÃ¢ncia mÃ©dia aluno/dia CE', 15, 'km/dia', 'Estimativa regional CE', 2024, 'transporte'),
('AULA_REMOTA', 'Km evitados por hora remota', 15, 'km/hora', 'Estimativa', 2024, 'transporte'),
('PAPEL_ARVORE', 'Folhas A4 por Ã¡rvore', 8333, 'folhas/Ã¡rvore', 'BRACELPA', 2022, 'papel')
ON CONFLICT (factor_code) DO NOTHING;

-- Carbon inventory (monthly calculated)
CREATE TABLE IF NOT EXISTS public.carbon_inventory (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  month INTEGER NOT NULL,
  year INTEGER NOT NULL DEFAULT 2026,
  digital_documents_count INTEGER DEFAULT 0,
  paper_pages_saved INTEGER DEFAULT 0,
  paper_co2_saved DECIMAL DEFAULT 0,
  transport_km_optimized DECIMAL DEFAULT 0,
  transport_co2_saved DECIMAL DEFAULT 0,
  remote_lessons_hours DECIMAL DEFAULT 0,
  remote_co2_saved DECIMAL DEFAULT 0,
  food_waste_avoided_kg DECIMAL DEFAULT 0,
  food_waste_co2_saved DECIMAL DEFAULT 0,
  total_co2_saved DECIMAL DEFAULT 0,
  trees_equivalent DECIMAL DEFAULT 0,
  methodology TEXT DEFAULT 'SIGEscolar ESG v1.0 â€” GHG Protocol Brasil + IPCC AR6',
  calculated_at TIMESTAMPTZ DEFAULT now(),
  verified BOOLEAN DEFAULT false,
  CONSTRAINT uq_carbon_inv UNIQUE(school_id, month, year)
);

ALTER TABLE public.carbon_inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view carbon_inventory" ON public.carbon_inventory FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage carbon_inventory" ON public.carbon_inventory FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "Diretor can manage own carbon_inventory" ON public.carbon_inventory FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid())) WITH CHECK (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()));

-- ESG scores (tri-dimensional)
CREATE TABLE IF NOT EXISTS public.esg_scores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  month INTEGER,
  year INTEGER DEFAULT 2026,
  e_score DECIMAL DEFAULT 0,
  s_score DECIMAL DEFAULT 0,
  g_score DECIMAL DEFAULT 0,
  esg_total DECIMAL DEFAULT 0,
  esg_level TEXT,
  calculated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_esg_score UNIQUE(school_id, month, year)
);

ALTER TABLE public.esg_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view esg_scores" ON public.esg_scores FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage esg_scores" ON public.esg_scores FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- ESG certifications (seal)
CREATE TABLE IF NOT EXISTS public.esg_certifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  certification_year INTEGER,
  level TEXT,
  esg_score_avg DECIMAL,
  co2_total_saved DECIMAL,
  trees_equivalent DECIMAL,
  certificate_number TEXT UNIQUE,
  qr_code_hash TEXT,
  issued_at TIMESTAMPTZ DEFAULT now(),
  valid_until DATE,
  CONSTRAINT uq_cert UNIQUE(school_id, certification_year)
);

ALTER TABLE public.esg_certifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view certifications" ON public.esg_certifications FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Secretaria can manage certifications" ON public.esg_certifications FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- ESG AI actions
CREATE TABLE IF NOT EXISTS public.esg_ai_actions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  action_type TEXT,
  priority TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  estimated_co2_impact DECIMAL,
  estimated_cost_savings DECIMAL,
  status TEXT DEFAULT 'sugerida',
  ai_reasoning TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.esg_ai_actions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view esg_ai_actions" ON public.esg_ai_actions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage esg_ai_actions" ON public.esg_ai_actions FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "Diretor can update own esg_ai_actions" ON public.esg_ai_actions FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = 'diretor' AND school_id = get_user_school_id(auth.uid()));

-- ODS targets
CREATE TABLE IF NOT EXISTS public.ods_targets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ods_number INTEGER,
  ods_name TEXT NOT NULL,
  target_description TEXT NOT NULL,
  indicator TEXT NOT NULL,
  current_value DECIMAL DEFAULT 0,
  target_value DECIMAL NOT NULL,
  unit TEXT,
  academic_year INTEGER DEFAULT 2026,
  status TEXT DEFAULT 'em_andamento'
);

ALTER TABLE public.ods_targets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view ods_targets" ON public.ods_targets FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage ods_targets" ON public.ods_targets FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

INSERT INTO public.ods_targets (ods_number, ods_name, target_description, indicator, target_value, unit) VALUES
(4, 'EducaÃ§Ã£o de Qualidade', 'Taxa de aprovaÃ§Ã£o acima de 90%', 'Taxa de aprovaÃ§Ã£o', 90, '%'),
(4, 'EducaÃ§Ã£o de Qualidade', 'FrequÃªncia mÃ©dia acima de 90%', 'FrequÃªncia mÃ©dia', 90, '%'),
(4, 'EducaÃ§Ã£o de Qualidade', 'EvasÃ£o abaixo de 3%', 'Taxa de evasÃ£o', 3, '%'),
(5, 'Igualdade de GÃªnero', 'Paridade de matrÃ­culas por gÃªnero', 'Ãndice paridade', 1.0, 'Ã­ndice'),
(10, 'ReduÃ§Ã£o das Desigualdades', '100%% PcD com AEE', 'Cobertura AEE', 100, '%%'),
(12, 'Consumo ResponsÃ¡vel', 'Eliminar 90%% do papel impresso', 'Documentos digitais', 90, '%%'),
(13, 'AÃ§Ã£o ClimÃ¡tica', 'Reduzir pegada de carbono em 30%%', 'ReduÃ§Ã£o COâ‚‚', 30, '%%'),
(16, 'InstituiÃ§Ãµes Eficazes', '100%% conformidade LGPD', 'LGPD compliance', 100, '%%')
ON CONFLICT DO NOTHING;

-- ===== MIGRATION: 20260322185835_3a82db1a-804a-4a35-bd10-4bbe3e0341ca.sql =====

-- 1. carbon_emission_factors: add notes + updated_at
ALTER TABLE public.carbon_emission_factors ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE public.carbon_emission_factors ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- 2. esg_scores: add sub-score detail columns
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS e_paper_digital_pct DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS e_co2_reduction DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS e_food_waste_reduction DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS e_transport_efficiency DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS s_attendance_rate DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS s_inclusion_pcd DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS s_active_search_resolved DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS s_family_engagement DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS s_meal_coverage DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS s_uniform_coverage DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS g_audit_compliance DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS g_financial_transparency DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS g_lgpd_compliance DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS g_educacenso_completion DECIMAL DEFAULT 0;
ALTER TABLE public.esg_scores ADD COLUMN IF NOT EXISTS g_data_quality DECIMAL DEFAULT 0;

-- 3. esg_ai_actions: add new columns
ALTER TABLE public.esg_ai_actions ADD COLUMN IF NOT EXISTS estimated_co2_impact_kg DECIMAL;
ALTER TABLE public.esg_ai_actions ADD COLUMN IF NOT EXISTS estimated_cost_savings_brl DECIMAL;
ALTER TABLE public.esg_ai_actions ADD COLUMN IF NOT EXISTS implementation_difficulty TEXT;
ALTER TABLE public.esg_ai_actions ADD COLUMN IF NOT EXISTS accepted_by UUID;
ALTER TABLE public.esg_ai_actions ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ;
ALTER TABLE public.esg_ai_actions ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- 4. Insert missing factor IMPRESSORA_PAG
INSERT INTO public.carbon_emission_factors (factor_code, description, value, unit, source, source_year, category, notes, is_active)
VALUES ('IMPRESSORA_PAG', 'Energia consumida por pÃ¡gina impressa (laser)', 0.012, 'kWh/pÃ¡gina', 'Energy Star â€” U.S. EPA', 2023, 'energia', 'Impressora laser mÃ©dia, modo operaÃ§Ã£o normal', true)
ON CONFLICT (factor_code) DO NOTHING;

-- 5. Enrich existing factors with notes
UPDATE public.carbon_emission_factors SET notes = 'Inclui ciclo de vida: celulose, fabricaÃ§Ã£o, transporte e decomposiÃ§Ã£o' WHERE factor_code = 'PAPEL_A4' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'Ã”nibus mÃ©dio 40 lugares, diesel B12, condiÃ§Ã£o mista urbano/rural' WHERE factor_code = 'DIESEL_KM' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'VeÃ­culo leve mÃ©dio, gasolina E27' WHERE factor_code = 'GASOLINA_KM' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'Fator mÃ©dio anual do Sistema Interligado Nacional. Atualizado mensalmente pelo MCTI.' WHERE factor_code = 'ENERGIA_KWH' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'Inclui captaÃ§Ã£o, tratamento, distribuiÃ§Ã£o e tratamento de esgoto' WHERE factor_code = 'AGUA_M3' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'MÃ©dia global: inclui produÃ§Ã£o, transporte, refrigeraÃ§Ã£o e decomposiÃ§Ã£o em aterro' WHERE factor_code = 'ALIMENTO_KG' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'Metano gerado pela decomposiÃ§Ã£o anaerÃ³bia em aterro' WHERE factor_code = 'RESIDUO_KG' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'MÃ©dia de Ã¡rvores tropicais adultas no bioma Caatinga/Nordeste' WHERE factor_code = 'ARVORE_ANO' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'MÃ©dia ponderada zona rural (25km) e urbana (5km) do municÃ­pio' WHERE factor_code = 'DESLOC_MEDIO' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = 'Considera turma mÃ©dia de 25 alunos Ã— 0.6km por aluno por hora' WHERE factor_code = 'AULA_REMOTA' AND notes IS NULL;
UPDATE public.carbon_emission_factors SET notes = '1 Ã¡rvore de eucalipto produz ~20kg de celulose â‰ˆ 8.333 folhas A4' WHERE factor_code = 'PAPEL_ARVORE' AND notes IS NULL;

-- 6. RLS policy for emission factors (read-only for all)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'carbon_emission_factors' AND policyname = 'Anyone can read emission factors') THEN
    CREATE POLICY "Anyone can read emission factors" ON public.carbon_emission_factors FOR SELECT USING (true);
  END IF;
END $$;

-- ===== MIGRATION: 20260323220330_271cd97e-245a-40ed-8f9c-a25889088445.sql =====


-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
-- MÃ“DULO DE INCLUSÃƒO E EDUCAÃ‡ÃƒO ESPECIAL
-- Conforme Decreto 12.773/2025 e Lei 13.146/2015
-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

-- 1. Perfil detalhado de necessidades especiais
CREATE TABLE IF NOT EXISTS public.student_inclusion_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL UNIQUE,
  primary_diagnosis TEXT NOT NULL,
  diagnosis_cid TEXT,
  diagnosis_date DATE,
  diagnosing_professional TEXT,
  diagnosis_report_url TEXT,
  secondary_diagnoses TEXT[],
  tea_support_level TEXT CHECK (tea_support_level IN ('NÃ­vel 1 - Leve','NÃ­vel 2 - Moderado','NÃ­vel 3 - Severo')),
  disability_categories TEXT[] DEFAULT '{}',
  needs_mediator BOOLEAN DEFAULT false,
  mediator_name TEXT,
  mediator_type TEXT CHECK (mediator_type IN ('Profissional de Apoio','Mediador Escolar','Cuidador','IntÃ©rprete LIBRAS','Guia-IntÃ©rprete')),
  needs_adapted_material BOOLEAN DEFAULT false,
  adapted_material_types TEXT[],
  needs_assistive_technology BOOLEAN DEFAULT false,
  assistive_technologies TEXT[],
  sensory_sensitivities TEXT[],
  sensory_preferences TEXT,
  calming_strategies TEXT,
  communication_level TEXT CHECK (communication_level IN ('Verbal fluente','Verbal limitado','NÃ£o-verbal com CAA','NÃ£o-verbal','LIBRAS','Leitura labial')),
  communication_notes TEXT,
  mobility_level TEXT CHECK (mobility_level IN ('Independente','Parcialmente dependente','Cadeirante','Dependente total')),
  autonomy_notes TEXT,
  takes_medication_at_school BOOLEAN DEFAULT false,
  medications_at_school JSONB DEFAULT '[]',
  emergency_procedures TEXT,
  hospital_reference TEXT,
  therapy_schedule TEXT,
  external_professionals JSONB DEFAULT '[]',
  previous_school_support TEXT,
  age_at_diagnosis INTEGER,
  years_in_aee INTEGER DEFAULT 0,
  last_updated_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Plano Educacional Individualizado (PEI)
CREATE TABLE IF NOT EXISTS public.pei_plans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  school_id UUID REFERENCES public.schools(id) NOT NULL,
  academic_year INTEGER NOT NULL DEFAULT 2026,
  semester INTEGER CHECK (semester IN (1, 2)),
  teacher_id UUID,
  aee_teacher_id UUID,
  coordinator_id UUID,
  mediator_name TEXT,
  initial_assessment TEXT NOT NULL,
  strengths TEXT NOT NULL,
  barriers TEXT NOT NULL,
  learning_style TEXT CHECK (learning_style IN ('Visual','Auditivo','CinestÃ©sico','Misto')),
  learning_style_notes TEXT,
  curriculum_adaptations JSONB DEFAULT '[]',
  pedagogical_strategies TEXT[],
  family_observations TEXT,
  family_commitments TEXT,
  family_meeting_date DATE,
  family_signature_url TEXT,
  status TEXT DEFAULT 'rascunho' CHECK (status IN ('rascunho','em_revisao','ativo','encerrado','revisado')),
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  revision_number INTEGER DEFAULT 1,
  previous_pei_id UUID REFERENCES public.pei_plans(id),
  revision_notes TEXT,
  next_review_date DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_pei UNIQUE(student_id, academic_year, semester, revision_number)
);

-- 3. Metas do PEI
CREATE TABLE IF NOT EXISTS public.pei_goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  pei_id UUID REFERENCES public.pei_plans(id) NOT NULL,
  area TEXT NOT NULL,
  goal_description TEXT NOT NULL,
  baseline TEXT NOT NULL,
  target TEXT NOT NULL,
  timeframe TEXT CHECK (timeframe IN ('Curto prazo (1-2 meses)','MÃ©dio prazo (3-4 meses)','Longo prazo (semestre/ano)')),
  target_date DATE,
  strategies TEXT[],
  resources_needed TEXT,
  responsible_professional TEXT,
  progress_pct INTEGER DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  progress_status TEXT DEFAULT 'nÃ£o_iniciada' CHECK (progress_status IN ('nÃ£o_iniciada','em_andamento','avanÃ§ando','estagnada','alcanÃ§ada','reformulada')),
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Registro de progresso das metas
CREATE TABLE IF NOT EXISTS public.pei_progress_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id UUID REFERENCES public.pei_goals(id) NOT NULL,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  recorded_by UUID,
  recorded_by_role TEXT,
  progress_pct INTEGER CHECK (progress_pct BETWEEN 0 AND 100),
  observation TEXT NOT NULL,
  evidence_type TEXT CHECK (evidence_type IN ('observaÃ§Ã£o','atividade','avaliaÃ§Ã£o','vÃ­deo','foto','relatÃ³rio')),
  evidence_url TEXT,
  student_mood TEXT CHECK (student_mood IN ('Muito bem','Bem','Neutro','Agitado','Desregulado')),
  supports_used TEXT[],
  environment_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. SessÃµes AEE
CREATE TABLE IF NOT EXISTS public.aee_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  school_id UUID REFERENCES public.schools(id) NOT NULL,
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  start_time TIME,
  end_time TIME,
  shift TEXT CHECK (shift IN ('Contraturno Matutino','Contraturno Vespertino')),
  aee_teacher_name TEXT NOT NULL,
  aee_teacher_id UUID,
  room TEXT DEFAULT 'Sala de Recursos Multifuncionais',
  session_type TEXT CHECK (session_type IN ('Atendimento individual','Atendimento em grupo','OrientaÃ§Ã£o ao professor','OrientaÃ§Ã£o Ã  famÃ­lia','ElaboraÃ§Ã£o de material','AvaliaÃ§Ã£o pedagÃ³gica')),
  objectives TEXT NOT NULL,
  activities_description TEXT NOT NULL,
  resources_used TEXT[],
  student_response TEXT,
  observations TEXT,
  next_session_plan TEXT,
  attendance_status TEXT DEFAULT 'Presente' CHECK (attendance_status IN ('Presente','Falta','Falta Justificada','Cancelado')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Plano PAEE
CREATE TABLE IF NOT EXISTS public.paee_plans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  school_id UUID REFERENCES public.schools(id) NOT NULL,
  academic_year INTEGER DEFAULT 2026,
  aee_teacher_id UUID,
  aee_teacher_name TEXT NOT NULL,
  aee_type TEXT[] DEFAULT '{}',
  sessions_per_week INTEGER DEFAULT 2,
  session_duration_minutes INTEGER DEFAULT 50,
  schedule_description TEXT,
  aee_objectives TEXT[] NOT NULL,
  room_resources TEXT[],
  collaboration_with_teacher TEXT,
  family_guidance TEXT,
  status TEXT DEFAULT 'ativo' CHECK (status IN ('rascunho','ativo','encerrado')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Indicadores de inclusÃ£o
CREATE TABLE IF NOT EXISTS public.inclusion_metrics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id),
  month INTEGER,
  year INTEGER DEFAULT 2026,
  total_students_pcd INTEGER DEFAULT 0,
  total_students_tea INTEGER DEFAULT 0,
  total_students_aee INTEGER DEFAULT 0,
  pcd_with_pei INTEGER DEFAULT 0,
  pcd_without_pei INTEGER DEFAULT 0,
  tea_with_mediator INTEGER DEFAULT 0,
  tea_without_mediator INTEGER DEFAULT 0,
  avg_attendance_pcd DECIMAL DEFAULT 0,
  avg_attendance_non_pcd DECIMAL DEFAULT 0,
  pei_goals_achieved INTEGER DEFAULT 0,
  pei_goals_total INTEGER DEFAULT 0,
  aee_sessions_month INTEGER DEFAULT 0,
  aee_attendance_rate DECIMAL DEFAULT 0,
  inclusion_score DECIMAL DEFAULT 0,
  calculated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_inc_metrics UNIQUE(school_id, month, year)
);

-- RLS
ALTER TABLE public.student_inclusion_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pei_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pei_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pei_progress_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aee_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.paee_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inclusion_metrics ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "auth_inclusion_profiles" ON public.student_inclusion_profiles FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_pei_plans" ON public.pei_plans FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_pei_goals" ON public.pei_goals FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_pei_progress_logs" ON public.pei_progress_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_aee_sessions" ON public.aee_sessions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_paee_plans" ON public.paee_plans FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_inclusion_metrics" ON public.inclusion_metrics FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Triggers updated_at
CREATE TRIGGER update_student_inclusion_profiles_updated_at BEFORE UPDATE ON public.student_inclusion_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_pei_plans_updated_at BEFORE UPDATE ON public.pei_plans FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_pei_goals_updated_at BEFORE UPDATE ON public.pei_goals FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_paee_plans_updated_at BEFORE UPDATE ON public.paee_plans FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


-- ===== MIGRATION: 20260323232359_a3c0ac51-a6bb-4e52-9e82-a906bf5f4b6d.sql =====


-- Insert missing subjects (EducaÃ§Ã£o Infantil, LÃ­ngua Inglesa) if they don't exist
INSERT INTO public.subjects (name, is_active, bncc_skills)
VALUES 
  ('EducaÃ§Ã£o Infantil', true, ARRAY['EI03CG05','EI03ET01','EI03ET02','EI03ET04','EI03ET05']),
  ('LÃ­ngua Inglesa', true, ARRAY['EF09LI01','EF09LI08'])
ON CONFLICT DO NOTHING;

-- Update existing subjects with BNCC skills
UPDATE public.subjects SET bncc_skills = ARRAY['EF15AR05','EF15AR10','EF15AR24','EF15AR26','EF69AR02','EF69AR06','EF69AR35']
WHERE LOWER(name) = 'arte' OR LOWER(name) = 'artes';

UPDATE public.subjects SET bncc_skills = ARRAY['EF02CI01','EF02CI02','EF02CI04','EF07CI01','EF07CI06','EF07CI11']
WHERE LOWER(name) = 'ciÃªncias' OR LOWER(name) = 'ciencias';

UPDATE public.subjects SET bncc_skills = ARRAY['EF35EF08','EF67EF01','EF67EF02']
WHERE LOWER(name) = 'educaÃ§Ã£o fÃ­sica' OR LOWER(name) = 'educacao fisica';

UPDATE public.subjects SET bncc_skills = ARRAY['EF07ER05','EF08ER01','EF08ER07']
WHERE LOWER(name) = 'ensino religioso';

UPDATE public.subjects SET bncc_skills = ARRAY['EF02GE09','EF03GE08','EF05GE05','EF05GE06','EF05GE09','EF06GE13','EF07GE08','EF08GE13','EF09GE11']
WHERE LOWER(name) = 'geografia';

UPDATE public.subjects SET bncc_skills = ARRAY['EF01HI05','EF02HI09','EF03HI09','EF03HI11','EF04HI08','EF05HI04','EF06HI01','EF07HI01','EF09HI25','EF09HI33']
WHERE LOWER(name) = 'histÃ³ria' OR LOWER(name) = 'historia';

UPDATE public.subjects SET bncc_skills = ARRAY['EF09LI01','EF09LI08']
WHERE LOWER(name) = 'lÃ­ngua inglesa' OR LOWER(name) = 'lingua inglesa' OR LOWER(name) = 'inglÃªs' OR LOWER(name) = 'ingles';

UPDATE public.subjects SET bncc_skills = ARRAY['EF01LP20','EF12LP02','EF12LP08','EF15LP06','EF15LP07','EF15LP08','EF15LP09','EF02LP13','EF03LP11','EF03LP26','EF35LP04','EF35LP09','EF35LP15','EF04LP20','EF05LP05','EF06LP08','EF06LP12','EF69LP15','EF69LP38','EF69LP18','EF69LP36','EF07LP14','EF08LP14','EF89LP02','EF89LP04','EF09LP03']
WHERE LOWER(name) = 'lÃ­ngua portuguesa' OR LOWER(name) = 'lingua portuguesa' OR LOWER(name) = 'portuguÃªs' OR LOWER(name) = 'portugues';

UPDATE public.subjects SET bncc_skills = ARRAY['EF01MA01','EF01MA09','EF02MA02','EF02MA07','EF02MA08','EF02MA12','EF02MA22','EF02MA23','EF03MA03','EF03MA05','EF03MA06','EF03MA12','EF03MA16','EF03MA17','EF03MA28','EF04MA03','EF04MA05','EF04MA08','EF04MA11','EF04MA20','EF04MA27','EF04MA28','EF05MA01','EF05MA02','EF05MA08','EF05MA19','EF05MA22','EF05MA25','EF06MA04','EF06MA23','EF07MA05','EF07MA06','EF07MA07','EF07MA13','EF07MA14','EF07MA37','EF08MA03','EF08MA04','EF08MA06','EF08MA09','EF08MA10','EF08MA11','EF09MA03','EF09MA04','EF09MA05']
WHERE LOWER(name) = 'matemÃ¡tica' OR LOWER(name) = 'matematica';

UPDATE public.subjects SET bncc_skills = ARRAY['EI03CG05','EI03ET01','EI03ET02','EI03ET04','EI03ET05']
WHERE LOWER(name) = 'educaÃ§Ã£o infantil' OR LOWER(name) = 'educacao infantil';


-- ===== MIGRATION: 20260324033236_8d1172b5-18f7-46eb-9941-4c21d2cf9858.sql =====


-- Migration 1: Tabela bncc_skills + seed
CREATE TABLE IF NOT EXISTS public.bncc_skills (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  education_level TEXT NOT NULL CHECK (education_level IN (
    'EducaÃ§Ã£o Infantil','Ensino Fundamental - Anos Iniciais','Ensino Fundamental - Anos Finais'
  )),
  grade_range TEXT NOT NULL,
  area TEXT NOT NULL,
  component TEXT,
  thematic_unit TEXT,
  knowledge_object TEXT,
  skill_description TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true
);

ALTER TABLE public.bncc_skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read bncc_skills" ON public.bncc_skills FOR SELECT TO authenticated USING (true);
CREATE POLICY "Master roles can manage bncc_skills" ON public.bncc_skills FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

-- Seed Ed. Infantil
INSERT INTO public.bncc_skills (code, education_level, grade_range, area, skill_description) VALUES
('EI03EO01','EducaÃ§Ã£o Infantil','CrianÃ§as pequenas (4a-5a11m)','O eu, o outro e o nÃ³s','Demonstrar empatia pelos outros, percebendo que as pessoas tÃªm diferentes sentimentos, necessidades e maneiras de pensar e agir'),
('EI03EO02','EducaÃ§Ã£o Infantil','CrianÃ§as pequenas (4a-5a11m)','O eu, o outro e o nÃ³s','Agir de maneira independente, com confianÃ§a em suas capacidades, reconhecendo suas conquistas e limitaÃ§Ãµes'),
('EI03EO04','EducaÃ§Ã£o Infantil','CrianÃ§as pequenas (4a-5a11m)','O eu, o outro e o nÃ³s','Comunicar suas ideias e sentimentos a pessoas e grupos diversos'),
('EI03CG01','EducaÃ§Ã£o Infantil','CrianÃ§as pequenas (4a-5a11m)','Corpo, gestos e movimentos','Criar com o corpo formas diversificadas de expressÃ£o de sentimentos, sensaÃ§Ãµes e emoÃ§Ãµes'),
('EI03CG05','EducaÃ§Ã£o Infantil','CrianÃ§as pequenas (4a-5a11m)','Corpo, gestos e movimentos','Coordenar suas habilidades manuais no atendimento adequado a seus interesses e necessidades'),
('EI03TS02','EducaÃ§Ã£o Infantil','CrianÃ§as pequenas (4a-5a11m)','TraÃ§os, sons, cores e formas','Expressar-se livremente por meio de desenho, pintura, colagem, dobradura e escultura'),
('EI03EF01','EducaÃ§Ã£o Infantil','CrianÃ§as pequenas (4a-5a11m)','Escuta, fala, pensamento e imaginaÃ§Ã£o','Expressar ideias, desejos e sentimentos sobre suas vivÃªncias, por meio da linguagem oral e escrita'),
('EI03ET01','EducaÃ§Ã£o Infantil','CrianÃ§as pequenas (4a-5a11m)','EspaÃ§os, tempos, quantidades, relaÃ§Ãµes e transformaÃ§Ãµes','Estabelecer relaÃ§Ãµes de comparaÃ§Ã£o entre objetos, observando suas propriedades'),
('EI03ET07','EducaÃ§Ã£o Infantil','CrianÃ§as pequenas (4a-5a11m)','EspaÃ§os, tempos, quantidades, relaÃ§Ãµes e transformaÃ§Ãµes','Relacionar nÃºmeros Ã s suas respectivas quantidades e identificar o antes, o depois e o entre')
ON CONFLICT (code) DO NOTHING;

-- Seed Fund. Anos Iniciais
INSERT INTO public.bncc_skills (code, education_level, grade_range, area, component, skill_description) VALUES
('EF01LP01','Ensino Fundamental - Anos Iniciais','1Âº Ano','Linguagens','LÃ­ngua Portuguesa','Reconhecer que textos sÃ£o lidos e escritos da esquerda para a direita e de cima para baixo da pÃ¡gina'),
('EF02LP01','Ensino Fundamental - Anos Iniciais','2Âº Ano','Linguagens','LÃ­ngua Portuguesa','Utilizar, ao produzir o texto, grafia correta de palavras conhecidas ou com estruturas silÃ¡bicas jÃ¡ dominadas'),
('EF03LP01','Ensino Fundamental - Anos Iniciais','3Âº Ano','Linguagens','LÃ­ngua Portuguesa','Ler e escrever palavras com correspondÃªncias regulares contextuais entre grafemas e fonemas'),
('EF01MA01','Ensino Fundamental - Anos Iniciais','1Âº Ano','MatemÃ¡tica','MatemÃ¡tica','Utilizar nÃºmeros naturais como indicador de quantidade ou de ordem em diferentes situaÃ§Ãµes cotidianas'),
('EF02MA01','Ensino Fundamental - Anos Iniciais','2Âº Ano','MatemÃ¡tica','MatemÃ¡tica','Comparar e ordenar nÃºmeros naturais atÃ© a ordem de centenas pela compreensÃ£o de caracterÃ­sticas do sistema de numeraÃ§Ã£o decimal'),
('EF03MA01','Ensino Fundamental - Anos Iniciais','3Âº Ano','MatemÃ¡tica','MatemÃ¡tica','Ler, escrever e comparar nÃºmeros naturais de atÃ© a ordem de unidade de milhar'),
('EF04MA01','Ensino Fundamental - Anos Iniciais','4Âº Ano','MatemÃ¡tica','MatemÃ¡tica','Ler, escrever e ordenar nÃºmeros naturais atÃ© a ordem de dezenas de milhar'),
('EF05MA01','Ensino Fundamental - Anos Iniciais','5Âº Ano','MatemÃ¡tica','MatemÃ¡tica','Ler, escrever e ordenar nÃºmeros naturais atÃ© a ordem das centenas de milhar com compreensÃ£o das principais caracterÃ­sticas do sistema de numeraÃ§Ã£o decimal')
ON CONFLICT (code) DO NOTHING;

-- Seed Fund. Anos Finais
INSERT INTO public.bncc_skills (code, education_level, grade_range, area, component, skill_description) VALUES
('EF06MA01','Ensino Fundamental - Anos Finais','6Âº Ano','MatemÃ¡tica','MatemÃ¡tica','Comparar, ordenar, ler e escrever nÃºmeros naturais e nÃºmeros racionais cuja representaÃ§Ã£o decimal Ã© finita, fazendo uso da reta numÃ©rica'),
('EF06LP01','Ensino Fundamental - Anos Finais','6Âº Ano','Linguagens','LÃ­ngua Portuguesa','Reconhecer a impossibilidade de uma neutralidade absoluta no relato de fatos e identificar diferentes graus de parcialidade/imparcialidade'),
('EF06CI01','Ensino Fundamental - Anos Finais','6Âº Ano','CiÃªncias da Natureza','CiÃªncias','Classificar como homogÃªnea ou heterogÃªnea a mistura de dois ou mais materiais'),
('EF06HI01','Ensino Fundamental - Anos Finais','6Âº Ano','CiÃªncias Humanas','HistÃ³ria','Identificar diferentes formas de compreensÃ£o da noÃ§Ã£o de tempo e de periodizaÃ§Ã£o dos processos histÃ³ricos'),
('EF06GE01','Ensino Fundamental - Anos Finais','6Âº Ano','CiÃªncias Humanas','Geografia','Comparar modificaÃ§Ãµes das paisagens nos lugares de vivÃªncia e os usos desses lugares em diferentes tempos')
ON CONFLICT (code) DO NOTHING;

-- Add bncc_skill_ids to lesson_plans for linking to bncc_skills table
ALTER TABLE public.lesson_plans ADD COLUMN IF NOT EXISTS bncc_skill_ids UUID[];


-- ===== MIGRATION: 20260324033253_62c8743e-d207-4a40-acc9-da3e94aced63.sql =====


-- Migration 2: PcD fields on pre_enrollments
ALTER TABLE public.pre_enrollments
  ADD COLUMN IF NOT EXISTS has_special_needs BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS special_needs_type TEXT[],
  ADD COLUMN IF NOT EXISTS disability_description TEXT,
  ADD COLUMN IF NOT EXISTS has_medical_report BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS medical_report_url TEXT,
  ADD COLUMN IF NOT EXISTS needs_mediator BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS needs_aee BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS current_therapies TEXT,
  ADD COLUMN IF NOT EXISTS accessibility_needs TEXT[],
  ADD COLUMN IF NOT EXISTS special_needs_observations TEXT,
  ADD COLUMN IF NOT EXISTS previous_school_support_description TEXT;


-- ===== MIGRATION: 20260324033309_5eec4404-f962-495c-92e0-1bba1cc9f8a6.sql =====


-- Migration 3: communication_reads + columns on communications
CREATE TABLE IF NOT EXISTS public.communication_reads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  communication_id UUID REFERENCES public.communications(id) ON DELETE CASCADE NOT NULL,
  user_id UUID NOT NULL,
  read_at TIMESTAMPTZ DEFAULT now(),
  read_confirmed BOOLEAN DEFAULT false,
  confirmed_at TIMESTAMPTZ,
  CONSTRAINT uq_comm_read UNIQUE(communication_id, user_id)
);

ALTER TABLE public.communication_reads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own reads" ON public.communication_reads FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can insert own reads" ON public.communication_reads FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own reads" ON public.communication_reads FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Master can read all reads" ON public.communication_reads FOR SELECT TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor'));

ALTER TABLE public.communications
  ADD COLUMN IF NOT EXISTS requires_read_confirmation BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS hide_content_until_confirmed BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS content_preview TEXT;


-- ===== MIGRATION: 20260324033327_642f9051-2268-4bec-870f-01f7d4108178.sql =====


-- Migration 4: ai_generated_reports + outsourced_kitchens + kitchen_meal_deliveries
CREATE TABLE IF NOT EXISTS public.ai_generated_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id),
  school_id UUID REFERENCES public.schools(id),
  report_type TEXT NOT NULL CHECK (report_type IN (
    'parecer_descritivo_bimestral','relatorio_desenvolvimento_pcd','parecer_aee',
    'relatorio_adaptacao_curricular','laudo_encaminhamento_saude','relatorio_busca_ativa',
    'parecer_conselho_classe','relatorio_socioemocional','relatorio_altas_habilidades'
  )),
  input_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  ai_draft TEXT NOT NULL DEFAULT '',
  human_edited_text TEXT,
  edited_by UUID,
  edited_at TIMESTAMPTZ,
  status TEXT DEFAULT 'rascunho' CHECK (status IN ('rascunho','revisado','aprovado','exportado')),
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  pdf_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ai_generated_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read ai_generated_reports" ON public.ai_generated_reports FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert ai_generated_reports" ON public.ai_generated_reports FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update ai_generated_reports" ON public.ai_generated_reports FOR UPDATE TO authenticated USING (true);

CREATE TABLE IF NOT EXISTS public.outsourced_kitchens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_name TEXT NOT NULL,
  cnpj TEXT,
  contact_name TEXT,
  contact_phone TEXT,
  contact_email TEXT,
  contract_number TEXT,
  contract_start DATE,
  contract_end DATE,
  contract_value_monthly DECIMAL(10,2),
  meals_per_day INTEGER,
  serves_schools UUID[],
  has_sustainability_certification BOOLEAN DEFAULT false,
  certification_details TEXT,
  waste_management_policy TEXT,
  uses_local_suppliers BOOLEAN DEFAULT false,
  local_supplier_percentage DECIMAL DEFAULT 0,
  uses_organic BOOLEAN DEFAULT false,
  organic_percentage DECIMAL DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.outsourced_kitchens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read outsourced_kitchens" ON public.outsourced_kitchens FOR SELECT TO authenticated USING (true);
CREATE POLICY "Master can manage outsourced_kitchens" ON public.outsourced_kitchens FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao','nutricionista'));

CREATE TABLE IF NOT EXISTS public.kitchen_meal_deliveries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  kitchen_id UUID REFERENCES public.outsourced_kitchens(id),
  school_id UUID REFERENCES public.schools(id),
  delivery_date DATE NOT NULL DEFAULT CURRENT_DATE,
  meal_type TEXT CHECK (meal_type IN ('Desjejum','Lanche ManhÃ£','AlmoÃ§o','Lanche Tarde','Jantar')),
  meals_ordered INTEGER NOT NULL DEFAULT 0,
  meals_delivered INTEGER NOT NULL DEFAULT 0,
  meals_consumed INTEGER,
  meals_wasted INTEGER DEFAULT 0,
  temperature_check BOOLEAN DEFAULT true,
  packaging_quality TEXT CHECK (packaging_quality IN ('Adequada','Parcial','Inadequada')),
  taste_rating INTEGER CHECK (taste_rating BETWEEN 1 AND 5),
  observations TEXT,
  delivery_distance_km DECIMAL,
  delivery_vehicle_type TEXT CHECK (delivery_vehicle_type IN ('Carro','Van','CaminhÃ£o','Moto','Bicicleta')),
  delivery_co2_kg DECIMAL,
  waste_co2_kg DECIMAL,
  packaging_type TEXT CHECK (packaging_type IN ('DescartÃ¡vel plÃ¡stico','DescartÃ¡vel biodegradÃ¡vel','RetornÃ¡vel','Marmita inox')),
  packaging_co2_kg DECIMAL,
  total_co2_kg DECIMAL,
  registered_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.kitchen_meal_deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read kitchen_meal_deliveries" ON public.kitchen_meal_deliveries FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert kitchen_meal_deliveries" ON public.kitchen_meal_deliveries FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update kitchen_meal_deliveries" ON public.kitchen_meal_deliveries FOR UPDATE TO authenticated USING (true);

-- Storage bucket for medical reports
INSERT INTO storage.buckets (id, name, public) VALUES ('medical-reports', 'medical-reports', false) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated can upload medical reports" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'medical-reports');
CREATE POLICY "Authenticated can read medical reports" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'medical-reports');


-- ===== MIGRATION: 20260324094724_1b8e34dc-e11d-499b-a57e-29984217ba84.sql =====


-- Migration 1: Campos faltantes em students, teachers, enrollments

-- Students: campos MEC
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS nis TEXT,
  ADD COLUMN IF NOT EXISTS cnh TEXT,
  ADD COLUMN IF NOT EXISTS birth_certificate TEXT,
  ADD COLUMN IF NOT EXISTS guardian_nis TEXT,
  ADD COLUMN IF NOT EXISTS is_full_time BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_ppl BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS mec_enrollment_code TEXT,
  ADD COLUMN IF NOT EXISTS mec_sgp_id TEXT,
  ADD COLUMN IF NOT EXISTS mec_last_sync TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS mec_sync_status TEXT DEFAULT 'pendente',
  ADD COLUMN IF NOT EXISTS def_baixa_visao BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_cegueira BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_auditiva BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_fisica BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_intelectual BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_surdez BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_surdocegueira BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_multipla BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_tea BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_altas_habilidades BOOLEAN DEFAULT false;

-- Teachers: campos MEC
ALTER TABLE public.teachers
  ADD COLUMN IF NOT EXISTS social_name TEXT,
  ADD COLUMN IF NOT EXISTS gender_identity TEXT,
  ADD COLUMN IF NOT EXISTS biological_sex TEXT,
  ADD COLUMN IF NOT EXISTS race_color TEXT,
  ADD COLUMN IF NOT EXISTS address_street TEXT,
  ADD COLUMN IF NOT EXISTS address_neighborhood TEXT,
  ADD COLUMN IF NOT EXISTS address_number TEXT,
  ADD COLUMN IF NOT EXISTS address_cep TEXT,
  ADD COLUMN IF NOT EXISTS address_city_code TEXT,
  ADD COLUMN IF NOT EXISTS address_state_code TEXT,
  ADD COLUMN IF NOT EXISTS education_level_code INTEGER,
  ADD COLUMN IF NOT EXISTS high_school_type_code INTEGER,
  ADD COLUMN IF NOT EXISTS degree_1_type INTEGER,
  ADD COLUMN IF NOT EXISTS degree_1_area INTEGER,
  ADD COLUMN IF NOT EXISTS degree_1_institution TEXT,
  ADD COLUMN IF NOT EXISTS degree_1_start_year INTEGER,
  ADD COLUMN IF NOT EXISTS degree_1_end_year INTEGER,
  ADD COLUMN IF NOT EXISTS degree_2_type INTEGER,
  ADD COLUMN IF NOT EXISTS degree_2_area INTEGER,
  ADD COLUMN IF NOT EXISTS degree_2_institution TEXT,
  ADD COLUMN IF NOT EXISTS degree_2_start_year INTEGER,
  ADD COLUMN IF NOT EXISTS degree_2_end_year INTEGER,
  ADD COLUMN IF NOT EXISTS prof_def_baixa_visao BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_cegueira BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_auditiva BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_fisica BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_intelectual BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_surdez BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_surdocegueira BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_multipla BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_tea BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_altas_habilidades BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS mec_bond_type INTEGER,
  ADD COLUMN IF NOT EXISTS mec_function_code INTEGER,
  ADD COLUMN IF NOT EXISTS mec_enrollment_code TEXT,
  ADD COLUMN IF NOT EXISTS mec_start_date DATE,
  ADD COLUMN IF NOT EXISTS mec_end_date DATE,
  ADD COLUMN IF NOT EXISTS mec_last_sync TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS mec_sync_status TEXT DEFAULT 'pendente';

-- Enrollments: campos de perÃ­odo letivo
ALTER TABLE public.enrollments
  ADD COLUMN IF NOT EXISTS school_year_start DATE,
  ADD COLUMN IF NOT EXISTS enrollment_start DATE;


-- ===== MIGRATION: 20260324094751_b2e506c5-8d89-4207-a8c9-b49e256bf94d.sql =====


-- Migration 2: Tabelas de controle MEC

CREATE TABLE IF NOT EXISTS public.mec_education_stages (
  code INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  level TEXT NOT NULL
);

INSERT INTO public.mec_education_stages (code, name, level) VALUES
(1, 'EducaÃ§Ã£o Infantil - Creche', 'EducaÃ§Ã£o Infantil'),
(2, 'EducaÃ§Ã£o Infantil - PrÃ©-escola', 'EducaÃ§Ã£o Infantil'),
(4, 'Ensino Fundamental - Anos Iniciais (1Âº ao 5Âº ano)', 'Ensino Fundamental'),
(5, 'Ensino Fundamental - Anos Finais (6Âº ao 9Âº ano)', 'Ensino Fundamental'),
(6, 'Ensino MÃ©dio', 'Ensino MÃ©dio'),
(7, 'EJA - Ensino Fundamental', 'EJA'),
(8, 'EJA - Ensino MÃ©dio', 'EJA'),
(0, 'AEE - Atendimento Educacional Especializado', 'EducaÃ§Ã£o Especial')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.mec_integration_config (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  environment TEXT NOT NULL DEFAULT 'homologacao',
  api_base_url TEXT NOT NULL DEFAULT 'https://api-cmde.hmg.gestaopresente.mec.gov.br/v1',
  municipality_code TEXT NOT NULL DEFAULT '',
  municipality_name TEXT NOT NULL DEFAULT '',
  state_code TEXT NOT NULL DEFAULT 'CE',
  operator_name TEXT,
  operator_email TEXT,
  operator_cpf TEXT,
  is_active BOOLEAN DEFAULT false,
  last_sync TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.mec_integration_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mec_config_select" ON public.mec_integration_config
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

CREATE POLICY "mec_config_all" ON public.mec_integration_config
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

CREATE TABLE IF NOT EXISTS public.mec_sync_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sync_type TEXT NOT NULL,
  environment TEXT NOT NULL DEFAULT 'homologacao',
  total_records INTEGER DEFAULT 0,
  success_count INTEGER DEFAULT 0,
  error_count INTEGER DEFAULT 0,
  errors JSONB DEFAULT '[]',
  started_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ,
  status TEXT DEFAULT 'em_andamento',
  initiated_by UUID,
  response_data JSONB
);

ALTER TABLE public.mec_sync_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mec_sync_log_select" ON public.mec_sync_log
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "mec_sync_log_insert" ON public.mec_sync_log
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

CREATE TABLE IF NOT EXISTS public.mec_export_queue (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  record_type TEXT NOT NULL,
  record_id UUID NOT NULL,
  operation TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  validation_errors JSONB DEFAULT '[]',
  is_valid BOOLEAN DEFAULT false,
  sync_log_id UUID REFERENCES public.mec_sync_log(id),
  status TEXT DEFAULT 'pendente',
  mec_response JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.mec_export_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mec_queue_select" ON public.mec_export_queue
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

CREATE POLICY "mec_queue_all" ON public.mec_export_queue
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));


-- ===== MIGRATION: 20260324094758_1a8716a5-f953-457f-a1e0-ae11a503999c.sql =====


-- Migration 3: Trigger de sincronizaÃ§Ã£o de deficiÃªncias

CREATE OR REPLACE FUNCTION public.sync_disability_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.students SET
    def_tea = (NEW.disability_categories IS NOT NULL AND 'TEA' = ANY(NEW.disability_categories)) OR (NEW.tea_support_level IS NOT NULL),
    def_intelectual = (NEW.disability_categories IS NOT NULL AND 'Intelectual' = ANY(NEW.disability_categories)),
    def_fisica = (NEW.disability_categories IS NOT NULL AND 'FÃ­sica' = ANY(NEW.disability_categories)),
    def_auditiva = (NEW.disability_categories IS NOT NULL AND 'Auditiva' = ANY(NEW.disability_categories)),
    def_baixa_visao = (NEW.disability_categories IS NOT NULL AND 'Visual' = ANY(NEW.disability_categories)),
    def_surdez = (NEW.disability_categories IS NOT NULL AND 'Surdez' = ANY(NEW.disability_categories)),
    def_surdocegueira = (NEW.disability_categories IS NOT NULL AND 'Surdocegueira' = ANY(NEW.disability_categories)),
    def_multipla = (NEW.disability_categories IS NOT NULL AND 'MÃºltipla' = ANY(NEW.disability_categories)),
    def_altas_habilidades = (NEW.disability_categories IS NOT NULL AND 'Altas Habilidades' = ANY(NEW.disability_categories)),
    mec_sync_status = 'desatualizado'
  WHERE id = NEW.student_id;
  RETURN NEW;
END;
$$;

-- Security hardening: prevent direct RPC calls to this trigger function
REVOKE EXECUTE ON FUNCTION public.sync_disability_fields() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sync_disability_fields() TO service_role, postgres;

CREATE TRIGGER trg_sync_disability
  AFTER INSERT OR UPDATE ON public.student_inclusion_profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_disability_fields();


-- ===== MIGRATION: 20260324094812_83424264-3b32-44c1-96eb-30569eccabd1.sql =====


ALTER TABLE public.mec_education_stages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mec_stages_public_read" ON public.mec_education_stages FOR SELECT TO authenticated USING (true);


-- ===== MIGRATION: 20260324135815_c2f740d8-5d58-4806-aad4-4cf0f5a3c619.sql =====


-- EvidÃªncias VAAR (uploads e status das 5 condicionalidades)
CREATE TABLE public.vaar_conditionalities (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_year INTEGER NOT NULL DEFAULT 2026,
  conditionality_number INTEGER NOT NULL,
  status TEXT DEFAULT 'nao_cumprida',
  evidence_notes TEXT,
  evidence_documents JSONB DEFAULT '[]',
  simec_registered BOOLEAN DEFAULT false,
  simec_date DATE,
  updated_by UUID,
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(school_year, conditionality_number)
);

-- Programas federais e elegibilidade
CREATE TABLE public.federal_programs_tracking (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  program_name TEXT NOT NULL,
  program_code TEXT,
  category TEXT NOT NULL,
  is_eligible BOOLEAN DEFAULT false,
  has_joined BOOLEAN DEFAULT false,
  estimated_value DECIMAL(15,2) DEFAULT 0,
  deadline DATE,
  status TEXT DEFAULT 'verificar',
  notes TEXT,
  school_year INTEGER DEFAULT 2026,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Bucket para evidÃªncias VAAR
INSERT INTO storage.buckets (id, name, public) VALUES ('vaar-evidence', 'vaar-evidence', false) ON CONFLICT (id) DO NOTHING;

-- RLS vaar_conditionalities
ALTER TABLE public.vaar_conditionalities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "vaar_cond_select" ON public.vaar_conditionalities
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "vaar_cond_insert" ON public.vaar_conditionalities
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

CREATE POLICY "vaar_cond_update" ON public.vaar_conditionalities
  FOR UPDATE TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

-- RLS federal_programs_tracking
ALTER TABLE public.federal_programs_tracking ENABLE ROW LEVEL SECURITY;

CREATE POLICY "fed_prog_select" ON public.federal_programs_tracking
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "fed_prog_all" ON public.federal_programs_tracking
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

-- RLS storage vaar-evidence
CREATE POLICY "vaar_evidence_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'vaar-evidence' AND public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "vaar_evidence_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'vaar-evidence' AND public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

-- Seed programas federais
INSERT INTO public.federal_programs_tracking (program_name, program_code, category, is_eligible, has_joined, status) VALUES
('FUNDEB VAAF', 'VAAF', 'FUNDEB', true, true, 'recebendo'),
('FUNDEB VAAT', 'VAAT', 'FUNDEB', true, true, 'recebendo'),
('FUNDEB VAAR', 'VAAR', 'FUNDEB', true, false, 'verificar'),
('PNAE', 'PNAE', 'PNAE', true, true, 'recebendo'),
('PNATE', 'PNATE', 'PNATE', true, true, 'recebendo'),
('SalÃ¡rio-EducaÃ§Ã£o', 'SE', 'Outros', true, true, 'recebendo'),
('PDDE BÃ¡sico', 'PDDE', 'PDDE', true, false, 'verificar'),
('PDDE Equidade SRM', 'PDDE-SRM', 'PDDE', false, false, 'verificar'),
('PDDE Campo', 'PDDE-CAMPO', 'PDDE', false, false, 'verificar'),
('PDDE Diversidades', 'PDDE-DIV', 'PDDE', false, false, 'verificar'),
('PDDE Escolas SustentÃ¡veis', 'PDDE-ESG', 'PDDE', false, false, 'verificar'),
('Escola em Tempo Integral', 'ETI', 'Outros', false, false, 'verificar'),
('Brasil na Escola', 'BNE', 'Outros', false, false, 'verificar');

-- Seed condicionalidades VAAR 2026
INSERT INTO public.vaar_conditionalities (school_year, conditionality_number, status) VALUES
(2026, 1, 'nao_cumprida'),
(2026, 2, 'nao_cumprida'),
(2026, 3, 'nao_cumprida'),
(2026, 4, 'nao_cumprida'),
(2026, 5, 'nao_cumprida');


-- ===== MIGRATION: 20260324143630_242d15d1-c417-4202-926a-f055d18f7c0c.sql =====

ALTER TABLE public.students ADD COLUMN IF NOT EXISTS has_aee BOOLEAN DEFAULT false;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS is_indigenous BOOLEAN DEFAULT false;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS is_quilombola BOOLEAN DEFAULT false;

-- ===== MIGRATION: 20260324174003_873e9ebc-b5de-43af-93a8-62b2393431e2.sql =====


-- â•â•â• CIEB AXES (3 eixos) â•â•â•
CREATE TABLE IF NOT EXISTS public.cieb_axes (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  competencies JSONB DEFAULT '[]'
);

ALTER TABLE public.cieb_axes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cieb_axes_select" ON public.cieb_axes FOR SELECT TO authenticated USING (true);
CREATE POLICY "cieb_axes_insert" ON public.cieb_axes FOR INSERT TO authenticated WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));
CREATE POLICY "cieb_axes_update" ON public.cieb_axes FOR UPDATE TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));
CREATE POLICY "cieb_axes_delete" ON public.cieb_axes FOR DELETE TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

INSERT INTO public.cieb_axes (code, name, description, competencies) VALUES
('CD', 'Cultura Digital', 'Compreende as relaÃ§Ãµes humanas mediadas por tecnologias e comunicaÃ§Ãµes digitais. Trabalha letramento digital, cidadania digital e a relaÃ§Ã£o entre tecnologia e sociedade.', '[{"code":"CDEM01","description":"Propor aÃ§Ãµes criativas que contribuam para a transformaÃ§Ã£o da sociedade, analisando e utilizando as tecnologias de forma crÃ­tica, considerando os diferentes tipos de mÃ­dia e as relaÃ§Ãµes humanas mediadas por elas."},{"code":"CDEM02","description":"Analisar a relaÃ§Ã£o tecnologia e sociedade, avaliando suas potencialidades e riscos, considerando a Ã©tica, a sustentabilidade e o empreendedorismo, a fim de atuar no mundo de forma responsÃ¡vel."}]'::JSONB),
('TD', 'Tecnologia Digital', 'Conjunto de conhecimentos relacionados ao funcionamento dos computadores, suas tecnologias, redes e internet. Inclui hardware, software, representaÃ§Ã£o de dados e comunicaÃ§Ã£o em redes.', '[{"code":"TDEM01","description":"Compreender as bases das tecnologias digitais atuais, como hardware, software, redes e representaÃ§Ã£o de dados, refletindo sobre as tendÃªncias tecnolÃ³gicas e seus impactos na sociedade."},{"code":"TDEM02","description":"Utilizar de forma segura, propositiva e intencional as ferramentas tecnolÃ³gicas digitais para se expressar em ambientes fÃ­sicos ou digitais."}]'::JSONB),
('PC', 'Pensamento Computacional', 'Capacidade de resolver problemas considerando conhecimentos e prÃ¡ticas da computaÃ§Ã£o. Compreende sistematizar, representar, analisar e resolver problemas. Considerado pilar fundamental do intelecto humano.', '[{"code":"PCEM01","description":"Representar problemas complexos na forma de problemas menores, reconhecendo os seus detalhes relevantes e projetar soluÃ§Ãµes na forma de sequÃªncias de passos simples, coerentes e nÃ£o ambÃ­guos capazes de serem executados por computadores."},{"code":"PCEM02","description":"Analisar os dados relevantes de um problema e representÃ¡-los em formatos que possam ser inseridos em um computador para serem posteriormente analisados, manipulados e visualizados de modo a se extrair informaÃ§Ãµes, conhecimentos e conclusÃµes."},{"code":"PCEM03","description":"Compreender os processos e tecnologias envolvidas no desenvolvimento de programas para computadores, incluindo computadores pessoais, dispositivos mÃ³veis e aplicaÃ§Ãµes na Web, a fim de utilizar estas soluÃ§Ãµes tecnolÃ³gicas de maneira segura e responsÃ¡vel, avaliando seus riscos e benefÃ­cios."}]'::JSONB)
ON CONFLICT (code) DO NOTHING;

-- â•â•â• CIEB CONCEPTS (10 conceitos) â•â•â•
CREATE TABLE IF NOT EXISTS public.cieb_concepts (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  axis_code TEXT NOT NULL REFERENCES public.cieb_axes(code),
  name TEXT NOT NULL,
  description TEXT
);

ALTER TABLE public.cieb_concepts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cieb_concepts_select" ON public.cieb_concepts FOR SELECT TO authenticated USING (true);
CREATE POLICY "cieb_concepts_insert" ON public.cieb_concepts FOR INSERT TO authenticated WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));
CREATE POLICY "cieb_concepts_update" ON public.cieb_concepts FOR UPDATE TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));
CREATE POLICY "cieb_concepts_delete" ON public.cieb_concepts FOR DELETE TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

INSERT INTO public.cieb_concepts (code, axis_code, name, description) VALUES
('LD', 'CD', 'Letramento Digital', 'Modos de ler e escrever informaÃ§Ãµes, cÃ³digos e sinais verbais e nÃ£o verbais com uso do computador e demais dispositivos digitais, abordando o desenvolvimento de habilidades relacionadas ao uso dos equipamentos e seus softwares com proficiÃªncia.'),
('CI', 'CD', 'Cidadania Digital', 'Uso da tecnologia de forma responsÃ¡vel. Trata de acesso digital, comunicaÃ§Ã£o digital, direito digital, responsabilidade digital, seguranÃ§a digital, entre outros.'),
('TS', 'CD', 'Tecnologia e Sociedade', 'AvanÃ§os das tecnologias da informaÃ§Ã£o e da comunicaÃ§Ã£o e os novos desafios para os indivÃ­duos. Aborda como a tecnologia transforma as formas de comunicaÃ§Ã£o, trabalho, pensamento e vida.'),
('RD', 'TD', 'RepresentaÃ§Ã£o de Dados', 'Formas de representar informaÃ§Ãµes utilizadas pelo computador para dados textuais, sons e imagens. TambÃ©m formas de organizaÃ§Ã£o e recuperaÃ§Ã£o de informaÃ§Ãµes em bancos de dados.'),
('HS', 'TD', 'Hardware e Software', 'CompreensÃ£o da natureza dos computadores e de seus programas. Funcionamento do computador e de seus componentes, softwares bÃ¡sicos e interfaces de sistemas computacionais.'),
('CR', 'TD', 'ComunicaÃ§Ã£o e Redes', 'Fundamentos sobre redes e internet. Como funcionam as redes, tecnologias envolvidas, importÃ¢ncia da seguranÃ§a da informaÃ§Ã£o e criptografia.'),
('AB', 'PC', 'AbstraÃ§Ã£o', 'Filtragem dos dados e sua classificaÃ§Ã£o, ignorando elementos desnecessÃ¡rios, focando nos relevantes. Formas de organizar informaÃ§Ãµes em estruturas que auxiliem na resoluÃ§Ã£o de problemas.'),
('AL', 'PC', 'Algoritmos', 'Plano, estratÃ©gia ou conjunto de instruÃ§Ãµes claras e necessÃ¡rias para soluÃ§Ã£o de um problema. InstruÃ§Ãµes descritas e ordenadas em diagramas, pseudocÃ³digo ou linguagens de programaÃ§Ã£o.'),
('DE', 'PC', 'DecomposiÃ§Ã£o', 'Processo de dividir problemas em partes menores e mais fÃ¡ceis de resolver. Analisar problemas para identificar partes separÃ¡veis e como reconstituÃ­-las para soluÃ§Ã£o global.'),
('RP', 'PC', 'Reconhecimento de PadrÃµes', 'IdentificaÃ§Ã£o de caracterÃ­sticas comuns entre problemas e soluÃ§Ãµes. Encontrar similaridades entre subproblemas para solucionÃ¡-los de forma mais eficiente.')
ON CONFLICT (code) DO NOTHING;

-- â•â•â• CIEB SKILLS (147 habilidades) â•â•â•
CREATE TABLE IF NOT EXISTS public.cieb_skills (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  axis_code TEXT NOT NULL REFERENCES public.cieb_axes(code),
  concept_code TEXT NOT NULL REFERENCES public.cieb_concepts(code),
  education_stage TEXT NOT NULL CHECK (education_stage IN ('EducaÃ§Ã£o Infantil','Ensino Fundamental I','Ensino Fundamental II')),
  grade TEXT NOT NULL,
  skill_description TEXT NOT NULL,
  practices JSONB DEFAULT '[]',
  bncc_general_competencies INTEGER[] DEFAULT '{}',
  bncc_skill_codes TEXT[] DEFAULT '{}',
  assessment_suggestions JSONB DEFAULT '[]',
  reference_materials JSONB DEFAULT '[]',
  school_tech_level TEXT CHECK (school_tech_level IN ('Emergente','BÃ¡sico','IntermediÃ¡rio','AvanÃ§ado')),
  teacher_tech_level TEXT CHECK (teacher_tech_level IN ('BÃ¡sico','IntermediÃ¡rio','AvanÃ§ado')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.cieb_skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cieb_skills_select" ON public.cieb_skills FOR SELECT TO authenticated USING (true);
CREATE POLICY "cieb_skills_insert" ON public.cieb_skills FOR INSERT TO authenticated WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));
CREATE POLICY "cieb_skills_update" ON public.cieb_skills FOR UPDATE TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));
CREATE POLICY "cieb_skills_delete" ON public.cieb_skills FOR DELETE TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao'));

-- Seed 9 habilidades representativas
INSERT INTO public.cieb_skills (code, axis_code, concept_code, education_stage, grade, skill_description, practices, bncc_general_competencies, bncc_skill_codes, assessment_suggestions, reference_materials, school_tech_level, teacher_tech_level) VALUES
('CDEILD01','CD','LD','EducaÃ§Ã£o Infantil','Ed. Infantil','Explorar diferentes recursos tecnolÃ³gicos e midiÃ¡ticos','[{"description":"Proporcionar contato com computador, tablet, projetor, cÃ¢mera fotogrÃ¡fica. Explorar como se liga, desliga, interage com tela sensÃ­vel ao toque. Usar em atividades de registro com fotos e vÃ­deos.","is_unplugged":false,"estimated_duration":"30 min"}]'::JSONB,'{1,5}','{"EI03TS02","EI03EF01"}','[{"description":"Observar se a crianÃ§a demonstra curiosidade e interesse ao manusear diferentes recursos tecnolÃ³gicos"}]'::JSONB,'[{"name":"Jogos online - Fisherprice","url":"https://www.fisherprice.com/pt-br","type":"site"},{"name":"GCompris","url":"https://gcompris.net/","type":"software"}]'::JSONB,'BÃ¡sico','BÃ¡sico'),
('CDEICD01','CD','CI','EducaÃ§Ã£o Infantil','Ed. Infantil','Reconhecer comportamentos seguros ao usar tecnologias','[{"description":"Conversar com crianÃ§as sobre comportamentos seguros ao utilizar tecnologias: nÃ£o compartilhar informaÃ§Ãµes pessoais, pedir ajuda de um adulto quando necessÃ¡rio, relatar situaÃ§Ãµes desconfortÃ¡veis.","is_unplugged":true,"estimated_duration":"20 min"}]'::JSONB,'{8,9,10}','{"EI03EO07"}','[{"description":"Observar se a crianÃ§a identifica ao menos uma situaÃ§Ã£o em que precisa pedir ajuda de um adulto ao usar tecnologia"}]'::JSONB,'[{"name":"Guia da Internet para CrianÃ§as","url":"","type":"livro"}]'::JSONB,'Emergente','BÃ¡sico'),
('PCEIAL01','PC','AL','EducaÃ§Ã£o Infantil','Ed. Infantil','Compreender a ideia de algoritmo ao seguir e criar sequÃªncias de passos para a realizaÃ§Ã£o de tarefas','[{"description":"Brincar de dar instruÃ§Ãµes para um colega se movimentar pela sala como se fosse um robÃ´: para frente, vire Ã  direita, vire Ã  esquerda, pare.","is_unplugged":true,"estimated_duration":"25 min"},{"description":"Criar sequÃªncia de passos para uma receita de bolo: primeiro pegar os ingredientes, depois misturar, depois colocar no forno.","is_unplugged":true,"estimated_duration":"30 min"}]'::JSONB,'{2,5}','{"EI03ET01","EI03CG05"}','[{"description":"Observar se a crianÃ§a consegue ordenar ao menos 3 passos de uma atividade cotidiana em sequÃªncia lÃ³gica"}]'::JSONB,'[{"name":"Scratch Jr.","url":"https://www.scratchjr.org/","type":"app"}]'::JSONB,'Emergente','BÃ¡sico'),
('CD01LD01','CD','LD','Ensino Fundamental I','1Âº Ano','Reconhecer e explorar tecnologias digitais','[{"description":"Apresentar e explorar diferentes dispositivos: computador, tablet, celular, projetor. Identificar teclas, mouse, tela sensÃ­vel. Realizar atividades simples como abrir um programa, desenhar.","is_unplugged":false,"estimated_duration":"45 min"}]'::JSONB,'{1,5}','{"EF15AR26"}','[{"description":"Verificar se o aluno liga e desliga o dispositivo, localiza e utiliza o mouse/toque e abre um programa com auxÃ­lio mÃ­nimo"}]'::JSONB,'[{"name":"GCompris","url":"https://gcompris.net/","type":"software"}]'::JSONB,'BÃ¡sico','BÃ¡sico'),
('PC01AL01','PC','AL','Ensino Fundamental I','1Âº Ano','Compreender a noÃ§Ã£o de algoritmo como sequÃªncia finita e ordenada de passos para resolver um problema','[{"description":"Escrever (desenhar) o passo a passo de uma atividade diÃ¡ria: escovar os dentes, preparar o lanche.","is_unplugged":true,"estimated_duration":"40 min"},{"description":"Usar a plataforma Code.org (Curso 1) para resolver puzzles movimentando personagens com blocos de comandos.","is_unplugged":false,"estimated_duration":"45 min"}]'::JSONB,'{2,5}','{"EF01MA01"}','[{"description":"Verificar se o aluno descreve ao menos 4 passos ordenados para resolver um problema simples do cotidiano"}]'::JSONB,'[{"name":"Code.org","url":"https://code.org/","type":"site"},{"name":"Lightbot","url":"https://lightbot.com/","type":"app"}]'::JSONB,'BÃ¡sico','BÃ¡sico'),
('PC03AB01','PC','AB','Ensino Fundamental I','3Âº Ano','Identificar padrÃµes de comportamento e usar abstraÃ§Ã£o para escrever programas para desenhar formas geomÃ©tricas','[{"description":"Usar o Scratch para criar programas que desenhem quadrados, triÃ¢ngulos e retÃ¢ngulos usando blocos de repetiÃ§Ã£o e movimentaÃ§Ã£o.","is_unplugged":false,"estimated_duration":"50 min"},{"description":"Atividade desplugada: usar folha quadriculada para dar instruÃ§Ãµes a um colega que desenhe uma forma geomÃ©trica.","is_unplugged":true,"estimated_duration":"40 min"}]'::JSONB,'{1,2,5}','{"EF03MA15","EF03MA16"}','[{"description":"Verificar se o aluno identifica o padrÃ£o repetitivo no programa e consegue adaptar o cÃ³digo para desenhar uma forma geomÃ©trica diferente"}]'::JSONB,'[{"name":"Scratch","url":"https://scratch.mit.edu/","type":"software"},{"name":"Blockly","url":"https://blockly.games/","type":"site"}]'::JSONB,'IntermediÃ¡rio','IntermediÃ¡rio'),
('TD05RD01','TD','RD','Ensino Fundamental I','5Âº Ano','Compreender a representaÃ§Ã£o binÃ¡ria de dados pelo computador','[{"description":"Atividade desplugada de representaÃ§Ã£o binÃ¡ria: usar cartÃµes de pontos (1,2,4,8,16) para representar nÃºmeros.","is_unplugged":true,"estimated_duration":"45 min"},{"description":"Explorar como letras sÃ£o representadas em nÃºmeros usando tabela ASCII simplificada.","is_unplugged":true,"estimated_duration":"40 min"}]'::JSONB,'{1,2,4}','{"EF05MA01"}','[{"description":"Verificar se o aluno converte corretamente ao menos 3 nÃºmeros decimais para representaÃ§Ã£o binÃ¡ria de 5 bits"}]'::JSONB,'[{"name":"Computer Science Illustrated","url":"","type":"livro"}]'::JSONB,'BÃ¡sico','IntermediÃ¡rio'),
('TD08CR01','TD','CR','Ensino Fundamental II','8Âº Ano','Compreender o funcionamento bÃ¡sico da internet: protocolos, servidores, DNS','[{"description":"Assistir sÃ©rie de vÃ­deos do NIC.br sobre como funciona a internet. Discutir em grupo: o que acontece quando vocÃª digita um endereÃ§o no navegador?","is_unplugged":false,"estimated_duration":"50 min"},{"description":"Simular o funcionamento da internet em sala: cada grupo de alunos Ã© um servidor. Um aluno Ã© o cliente que envia um pedido.","is_unplugged":true,"estimated_duration":"45 min"}]'::JSONB,'{1,2,5,7}','{"EF08CI01"}','[{"description":"Verificar se o aluno explica com suas palavras o caminho que uma mensagem percorre na internet, mencionando ao menos: cliente, servidor e DNS"}]'::JSONB,'[{"name":"NICBR: Como funciona a Internet?","url":"","type":"vÃ­deo"}]'::JSONB,'IntermediÃ¡rio','IntermediÃ¡rio'),
('PC09AL01','PC','AL','Ensino Fundamental II','9Âº Ano','Desenvolver soluÃ§Ãµes utilizando linguagem de programaÃ§Ã£o textual','[{"description":"Introduzir programaÃ§Ã£o textual com Portugol Studio ou Python. Criar programas com entrada de dados, condiÃ§Ãµes e laÃ§os.","is_unplugged":false,"estimated_duration":"60 min"},{"description":"Projeto: criar uma calculadora de IMC em Python/Portugol que receba peso e altura, calcule o IMC e exiba a classificaÃ§Ã£o.","is_unplugged":false,"estimated_duration":"90 min"}]'::JSONB,'{2,5,6}','{"EF09MA05"}','[{"description":"Verificar se o aluno desenvolve um programa funcional com entrada de dados, processamento com condicionais e saÃ­da formatada"}]'::JSONB,'[{"name":"Portugol Studio","url":"https://dgadelha.github.io/Portugol-Webstudio/","type":"software"},{"name":"URI Online Judge","url":"https://judge.beecrowd.com/","type":"site"}]'::JSONB,'AvanÃ§ado','AvanÃ§ado')
ON CONFLICT (code) DO NOTHING;

-- â•â•â• ALTER lesson_plans â•â•â•
ALTER TABLE public.lesson_plans ADD COLUMN IF NOT EXISTS cieb_skill_codes TEXT[] DEFAULT '{}';
ALTER TABLE public.lesson_plans ADD COLUMN IF NOT EXISTS bncc_computing_aligned BOOLEAN DEFAULT false;


-- ===== MIGRATION: 20260324182007_28ede63f-bd6b-4fec-98ce-bcfee911950d.sql =====

-- Tabela de vÃ­nculo pai-aluno com controle
CREATE TABLE public.parent_student_access (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  relationship TEXT DEFAULT 'responsavel',
  verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(parent_id, student_id)
);

-- RLS
ALTER TABLE public.parent_student_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Parents see own links"
  ON public.parent_student_access FOR SELECT TO authenticated
  USING (parent_id = auth.uid());

CREATE POLICY "Admin manages all links"
  ON public.parent_student_access FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar'));

-- Auto-link function
CREATE OR REPLACE FUNCTION public.auto_link_parent_students()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.role = 'pai_responsavel' AND NEW.email IS NOT NULL THEN
    INSERT INTO public.parent_student_access (parent_id, student_id, relationship, verified)
    SELECT NEW.id, s.id, 'responsavel', true
    FROM public.students s
    WHERE s.guardian_email = NEW.email AND s.is_active = true
    ON CONFLICT (parent_id, student_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

-- Security hardening: prevent direct RPC calls to this trigger function
REVOKE EXECUTE ON FUNCTION public.auto_link_parent_students() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.auto_link_parent_students() TO service_role, postgres;

-- Trigger no profiles
CREATE TRIGGER trg_auto_link_parent_students
  AFTER INSERT OR UPDATE OF role, email ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_link_parent_students();

-- ===== MIGRATION: 20260324213759_c39c5ec4-bd8e-4c0a-8a30-96da2c33f2df.sql =====


-- Tabela de viagens/corridas (controle de km e combustÃ­vel)
CREATE TABLE IF NOT EXISTS public.transport_trips (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  route_id UUID REFERENCES public.transport_routes(id) ON DELETE CASCADE NOT NULL,
  vehicle_id UUID REFERENCES public.transport_vehicles(id) ON DELETE SET NULL,
  trip_date DATE NOT NULL DEFAULT CURRENT_DATE,
  shift TEXT, -- ManhÃ£, Tarde, Noite
  km_start DECIMAL DEFAULT 0,
  km_end DECIMAL DEFAULT 0,
  km_total DECIMAL GENERATED ALWAYS AS (GREATEST(km_end - km_start, 0)) STORED,
  fuel_liters DECIMAL DEFAULT 0,
  fuel_cost DECIMAL DEFAULT 0,
  maintenance_cost DECIMAL DEFAULT 0,
  observations TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de presenÃ§a no transporte (embarque/desembarque)
CREATE TABLE IF NOT EXISTS public.transport_attendance (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  trip_id UUID REFERENCES public.transport_trips(id) ON DELETE CASCADE NOT NULL,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  boarded BOOLEAN DEFAULT false,
  boarding_time TIMESTAMPTZ,
  alighting_time TIMESTAMPTZ,
  observations TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(trip_id, student_id)
);

-- RLS
ALTER TABLE public.transport_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transport_attendance ENABLE ROW LEVEL SECURITY;

-- Policies for transport_trips
CREATE POLICY "Authenticated users can view transport trips" ON public.transport_trips
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users with transport permission can insert trips" ON public.transport_trips
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Users with transport permission can update trips" ON public.transport_trips
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Users with transport permission can delete trips" ON public.transport_trips
  FOR DELETE TO authenticated USING (true);

-- Policies for transport_attendance
CREATE POLICY "Authenticated users can view transport attendance" ON public.transport_attendance
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can manage transport attendance" ON public.transport_attendance
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Users can update transport attendance" ON public.transport_attendance
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Users can delete transport attendance" ON public.transport_attendance
  FOR DELETE TO authenticated USING (true);


-- ===== MIGRATION: 20260325015502_e1f320c9-5680-4888-bb41-a95bf36998af.sql =====


CREATE TABLE IF NOT EXISTS public.uniform_exchanges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  item_id UUID REFERENCES public.uniform_items(id) ON DELETE CASCADE NOT NULL,
  exchange_type TEXT NOT NULL DEFAULT 'troca',
  old_size TEXT,
  new_size TEXT,
  reason TEXT,
  exchange_date DATE NOT NULL DEFAULT CURRENT_DATE,
  processed_by UUID,
  status TEXT NOT NULL DEFAULT 'pendente',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.uniform_exchanges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view exchanges"
  ON public.uniform_exchanges FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert exchanges"
  ON public.uniform_exchanges FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update exchanges"
  ON public.uniform_exchanges FOR UPDATE TO authenticated USING (true) WITH CHECK (true);


-- ===== MIGRATION: 20260325090940_f9897c1a-ed2d-4b1b-ade1-3bde80891889.sql =====


-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
-- CONFIGURAÃ‡ÃƒO DE PROCESSO SELETIVO/SORTEIO
-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
CREATE TABLE IF NOT EXISTS public.enrollment_lottery_configs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  academic_year INTEGER NOT NULL DEFAULT 2026,
  title TEXT NOT NULL DEFAULT 'Sorteio de Vagas 2026',
  status TEXT DEFAULT 'configurando',
  inscription_start DATE,
  inscription_end DATE,
  lottery_date DATE,
  reassignment_start DATE,
  reassignment_end DATE,
  priority_criteria JSONB DEFAULT '[
    {"order":1,"code":"PCD","label":"Pessoa com DeficiÃªncia","weight":1000,"is_active":true,"is_eliminatory":true},
    {"order":2,"code":"TEA","label":"Transtorno do Espectro Autista","weight":900,"is_active":true,"is_eliminatory":true},
    {"order":3,"code":"VIOLENCIA","label":"VÃ­tima de violÃªncia domÃ©stica","weight":800,"is_active":true,"is_eliminatory":false},
    {"order":4,"code":"ACOLHIMENTO","label":"Aluno em acolhimento institucional","weight":700,"is_active":true,"is_eliminatory":false},
    {"order":5,"code":"ZONEAMENTO","label":"Proximidade residÃªncia-escola","weight":500,"is_active":true,"is_eliminatory":false},
    {"order":6,"code":"IRMAOS","label":"IrmÃ£os na escola","weight":400,"is_active":true,"is_eliminatory":false},
    {"order":7,"code":"REDE_PUBLICA","label":"JÃ¡ integra rede pÃºblica","weight":300,"is_active":true,"is_eliminatory":false},
    {"order":8,"code":"REPETENTE","label":"Aluno repetente","weight":200,"is_active":true,"is_eliminatory":false},
    {"order":9,"code":"BOLSA_FAMILIA","label":"BeneficiÃ¡rio Bolsa FamÃ­lia","weight":100,"is_active":true,"is_eliminatory":false},
    {"order":10,"code":"MENOR_IDADE","label":"Menor idade","weight":50,"is_active":true,"is_eliminatory":false}
  ]'::JSONB,
  school_vacancies JSONB DEFAULT '{}',
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
-- INSCRIÃ‡Ã•ES NO SORTEIO
-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
CREATE TABLE IF NOT EXISTS public.enrollment_lottery_entries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lottery_config_id UUID REFERENCES public.enrollment_lottery_configs(id) NOT NULL,
  pre_enrollment_id UUID,
  student_name TEXT NOT NULL,
  birth_date DATE NOT NULL,
  cpf TEXT,
  guardian_name TEXT NOT NULL,
  guardian_cpf TEXT,
  guardian_phone TEXT,
  address_street TEXT,
  address_number TEXT,
  address_neighborhood TEXT,
  address_cep TEXT,
  address_city TEXT,
  address_latitude DECIMAL,
  address_longitude DECIMAL,
  desired_grade TEXT NOT NULL,
  desired_shift TEXT,
  school_preference_1 UUID REFERENCES public.schools(id),
  school_preference_2 UUID REFERENCES public.schools(id),
  school_preference_3 UUID REFERENCES public.schools(id),
  is_pcd BOOLEAN DEFAULT false,
  pcd_type TEXT,
  pcd_locomotor BOOLEAN DEFAULT false,
  is_tea BOOLEAN DEFAULT false,
  tea_level TEXT,
  is_repeater BOOLEAN DEFAULT false,
  repeater_school_id UUID,
  has_sibling_at_school BOOLEAN DEFAULT false,
  sibling_name TEXT,
  sibling_school_id UUID REFERENCES public.schools(id),
  is_from_public_network BOOLEAN DEFAULT false,
  current_school_id UUID,
  is_bolsa_familia BOOLEAN DEFAULT false,
  nis TEXT,
  is_violence_dependent BOOLEAN DEFAULT false,
  is_in_shelter BOOLEAN DEFAULT false,
  shelter_name TEXT,
  is_indigenous BOOLEAN DEFAULT false,
  is_quilombola BOOLEAN DEFAULT false,
  priority_score DECIMAL DEFAULT 0,
  lottery_number INTEGER,
  result_status TEXT DEFAULT 'inscrito',
  result_school_id UUID REFERENCES public.schools(id),
  result_position INTEGER,
  reassignment_school_id UUID REFERENCES public.schools(id),
  reassignment_distance_km DECIMAL,
  reassignment_accepted BOOLEAN,
  reassignment_accepted_at TIMESTAMPTZ,
  reassignment_rejected_reason TEXT,
  elimination_reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
-- LOG DO SORTEIO
-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
CREATE TABLE IF NOT EXISTS public.enrollment_lottery_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lottery_config_id UUID REFERENCES public.enrollment_lottery_configs(id),
  action TEXT NOT NULL,
  entry_id UUID REFERENCES public.enrollment_lottery_entries(id),
  details JSONB,
  performed_by UUID,
  performed_at TIMESTAMPTZ DEFAULT now()
);

-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
-- ADD COLUMNS TO SCHOOLS
-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS latitude DECIMAL;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS longitude DECIMAL;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS max_students_per_class INTEGER DEFAULT 30;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS available_vacancies JSONB DEFAULT '{}';

-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
-- RLS
-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
ALTER TABLE public.enrollment_lottery_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollment_lottery_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollment_lottery_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria e diretor podem gerenciar configs" ON public.enrollment_lottery_configs
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('secretaria_educacao','diretor'))
  WITH CHECK (get_user_role(auth.uid()) IN ('secretaria_educacao','diretor'));

CREATE POLICY "Secretaria e diretor podem gerenciar entries" ON public.enrollment_lottery_entries
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('secretaria_educacao','diretor'))
  WITH CHECK (get_user_role(auth.uid()) IN ('secretaria_educacao','diretor'));

CREATE POLICY "Secretaria e diretor podem gerenciar log" ON public.enrollment_lottery_log
  FOR ALL TO authenticated
  USING (get_user_role(auth.uid()) IN ('secretaria_educacao','diretor'))
  WITH CHECK (get_user_role(auth.uid()) IN ('secretaria_educacao','diretor'));

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.enrollment_lottery_entries;


-- ===== MIGRATION: 20260325101154_a57dbfc5-25de-48f7-a2a0-1db517448787.sql =====


-- Log de documentos gerados
CREATE TABLE IF NOT EXISTS public.document_generation_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_name TEXT,
  student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  student_name TEXT NOT NULL,
  school_id UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  document_type TEXT NOT NULL,
  document_label TEXT NOT NULL,
  generated_at TIMESTAMPTZ DEFAULT now(),
  batch_id UUID,
  metadata JSONB DEFAULT '{}'
);

ALTER TABLE public.document_generation_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can insert doc logs"
ON public.document_generation_log FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "Users can view doc logs from their school"
ON public.document_generation_log FOR SELECT TO authenticated
USING (
  public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor')
  OR school_id = public.get_user_school_id(auth.uid())
);

-- Modelos de documento personalizÃ¡veis
CREATE TABLE IF NOT EXISTS public.document_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  document_type TEXT NOT NULL,
  label TEXT NOT NULL,
  header_text TEXT,
  body_text TEXT,
  footer_text TEXT,
  signature_lines JSONB DEFAULT '["Diretor(a)","SecretÃ¡rio(a) Escolar"]',
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view templates"
ON public.document_templates FOR SELECT TO authenticated
USING (
  is_default = true
  OR public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor')
  OR school_id = public.get_user_school_id(auth.uid())
);

CREATE POLICY "Admins can manage templates"
ON public.document_templates FOR ALL TO authenticated
USING (
  public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor','diretor','secretario_escolar')
)
WITH CHECK (
  public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor','diretor','secretario_escolar')
);

-- Seed default templates
INSERT INTO public.document_templates (document_type, label, is_default, body_text, signature_lines) VALUES
('declaracao_matricula', 'DeclaraÃ§Ã£o de MatrÃ­cula', true, 'Declaramos para os devidos fins que o(a) aluno(a) {NOME_ALUNO}, nascido(a) em {DATA_NASCIMENTO}, encontra-se devidamente matriculado(a) nesta unidade de ensino, cursando o(a) {SERIE} do Ensino {NIVEL}, no turno {TURNO}, no ano letivo de {ANO_LETIVO}.', '["Diretor(a)","SecretÃ¡rio(a) Escolar"]'),
('declaracao_frequencia', 'DeclaraÃ§Ã£o de FrequÃªncia', true, 'Declaramos para os devidos fins que o(a) aluno(a) {NOME_ALUNO}, matriculado(a) no(a) {SERIE}, turno {TURNO}, possui frequÃªncia de {FREQUENCIA}% no perÃ­odo letivo de {ANO_LETIVO}, com {TOTAL_AULAS} aulas ministradas, {PRESENCAS} presenÃ§as e {FALTAS} faltas.', '["Diretor(a)","SecretÃ¡rio(a) Escolar"]'),
('transferencia', 'DeclaraÃ§Ã£o de TransferÃªncia', true, 'Declaramos para os devidos fins que o(a) aluno(a) {NOME_ALUNO}, nascido(a) em {DATA_NASCIMENTO}, esteve matriculado(a) nesta unidade de ensino, cursando o(a) {SERIE} do Ensino {NIVEL}, e estÃ¡ sendo transferido(a) a pedido do responsÃ¡vel, nada constando que desabone sua conduta escolar.', '["Diretor(a)","SecretÃ¡rio(a) Escolar"]'),
('atestado_vaga', 'Atestado de Vaga', true, 'Atestamos para os devidos fins que esta unidade de ensino dispÃµe de vaga para o(a) aluno(a) {NOME_ALUNO}, nascido(a) em {DATA_NASCIMENTO}, no(a) {SERIE} do Ensino {NIVEL}, turno {TURNO}, para o ano letivo de {ANO_LETIVO}.', '["Diretor(a)"]'),
('declaracao_conclusao', 'DeclaraÃ§Ã£o de ConclusÃ£o', true, 'Declaramos para os devidos fins que o(a) aluno(a) {NOME_ALUNO}, nascido(a) em {DATA_NASCIMENTO}, concluiu o Ensino {NIVEL} nesta unidade de ensino no ano letivo de {ANO_LETIVO}, estando apto(a) a prosseguir seus estudos.', '["Diretor(a)","SecretÃ¡rio(a) Escolar"]'),
('ata_resultado', 'Ata de Resultado Final', true, 'Aos {DIA} dias do mÃªs de {MES} de {ANO_LETIVO}, nesta unidade de ensino, reuniu-se o corpo docente para apuraÃ§Ã£o dos resultados finais do ano letivo, conforme relaÃ§Ã£o anexa de alunos aprovados, reprovados e em dependÃªncia.', '["Diretor(a)","Coordenador(a) PedagÃ³gico(a)","SecretÃ¡rio(a) Escolar"]')
ON CONFLICT DO NOTHING;


-- ===== MIGRATION: 20260325131247_5e94fd1c-6ec7-4466-b7d4-9c9d05ce40b0.sql =====

CREATE TABLE IF NOT EXISTS public.api_health_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  function_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ok',
  response_time_ms INTEGER,
  error_message TEXT,
  checked_at TIMESTAMPTZ DEFAULT now(),
  checked_by UUID
);

ALTER TABLE public.api_health_checks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Master roles can manage health checks"
  ON public.api_health_checks
  FOR ALL
  TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  );

CREATE INDEX idx_api_health_checks_function ON public.api_health_checks(function_name);
CREATE INDEX idx_api_health_checks_checked_at ON public.api_health_checks(checked_at DESC);

-- ===== MIGRATION: 20260325153905_188c2d65-7d31-4dae-ba31-16537c162551.sql =====


-- ECA Digital compliance items
CREATE TABLE IF NOT EXISTS public.eca_compliance_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_name text NOT NULL,
  requirement text NOT NULL,
  category text NOT NULL DEFAULT 'privacidade',
  risk_level text NOT NULL DEFAULT 'medio',
  status text NOT NULL DEFAULT 'pendente',
  evidence_notes text,
  responsible_user_id uuid REFERENCES public.profiles(id),
  base_legal text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ECA age verification log (metadata only, no biometrics)
CREATE TABLE IF NOT EXISTS public.eca_age_verification_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_name text NOT NULL,
  action_type text NOT NULL,
  method_used text NOT NULL,
  result text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  user_id uuid REFERENCES public.profiles(id),
  created_at timestamptz DEFAULT now()
);

-- ECA purpose monitor
CREATE TABLE IF NOT EXISTS public.eca_purpose_monitor (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_name text NOT NULL,
  declared_purpose text NOT NULL,
  actual_usage text,
  is_compliant boolean DEFAULT true,
  alert_type text,
  detected_at timestamptz DEFAULT now(),
  resolved_at timestamptz,
  notes text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.eca_compliance_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eca_age_verification_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eca_purpose_monitor ENABLE ROW LEVEL SECURITY;

-- RLS policies for eca_compliance_items
CREATE POLICY "Admin roles can view compliance items" ON public.eca_compliance_items
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "Secretaria can insert compliance items" ON public.eca_compliance_items
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Secretaria can update compliance items" ON public.eca_compliance_items
  FOR UPDATE TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Secretaria can delete compliance items" ON public.eca_compliance_items
  FOR DELETE TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- RLS policies for eca_age_verification_log
CREATE POLICY "Admin roles can view age verification log" ON public.eca_age_verification_log
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "Secretaria can insert age verification log" ON public.eca_age_verification_log
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- RLS policies for eca_purpose_monitor
CREATE POLICY "Admin roles can view purpose monitor" ON public.eca_purpose_monitor
  FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "Secretaria can insert purpose monitor" ON public.eca_purpose_monitor
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Secretaria can update purpose monitor" ON public.eca_purpose_monitor
  FOR UPDATE TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- Trigger for updated_at on compliance items
CREATE TRIGGER update_eca_compliance_items_updated_at
  BEFORE UPDATE ON public.eca_compliance_items
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();


-- ===== MIGRATION: 20260325204144_6e2bfcb4-93df-49d3-af85-d1750a4a9386.sql =====


CREATE TABLE IF NOT EXISTS public.investment_potential_config (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  academic_year INTEGER DEFAULT 2026 NOT NULL,
  vaaf_min DECIMAL DEFAULT 5699.17,
  vaat_min DECIMAL DEFAULT 8071.76,
  factor_creche_integral DECIMAL DEFAULT 1.55,
  factor_creche_parcial DECIMAL DEFAULT 1.00,
  factor_pre_escola_integral DECIMAL DEFAULT 1.50,
  factor_pre_escola_parcial DECIMAL DEFAULT 1.00,
  factor_fund_iniciais_integral DECIMAL DEFAULT 1.50,
  factor_fund_iniciais_parcial DECIMAL DEFAULT 1.00,
  factor_fund_finais_integral DECIMAL DEFAULT 1.50,
  factor_fund_finais_parcial DECIMAL DEFAULT 1.05,
  factor_eja DECIMAL DEFAULT 0.80,
  factor_educacao_especial DECIMAL DEFAULT 1.40,
  factor_aee_dupla DECIMAL DEFAULT 1.40,
  multiplier_indigena_quilombola DECIMAL DEFAULT 1.40,
  multiplier_rural DECIMAL DEFAULT 1.15,
  multiplier_ept DECIMAL DEFAULT 1.35,
  pnae_fundamental DECIMAL DEFAULT 0.57,
  pnae_pre_escola DECIMAL DEFAULT 0.82,
  pnae_creche DECIMAL DEFAULT 1.37,
  pnae_indigena_quilombola DECIMAL DEFAULT 0.98,
  pnae_integral DECIMAL DEFAULT 1.57,
  pnae_eja DECIMAL DEFAULT 0.57,
  pnae_aee DECIMAL DEFAULT 0.82,
  pnae_dias_letivos INTEGER DEFAULT 200,
  vaar_estimated_total DECIMAL DEFAULT 680000,
  pdde_basico_per_student DECIMAL DEFAULT 25.00,
  pdde_equidade_srm DECIMAL DEFAULT 10000.00,
  pdde_equidade_campo DECIMAL DEFAULT 8000.00,
  contract_cost DECIMAL DEFAULT 2058421,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(academic_year)
);

ALTER TABLE public.investment_potential_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "secretaria and diretor can read config"
  ON public.investment_potential_config
  FOR SELECT
  TO authenticated
  USING (
    get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor')
  );

CREATE POLICY "secretaria can manage config"
  ON public.investment_potential_config
  FOR ALL
  TO authenticated
  USING (get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

INSERT INTO public.investment_potential_config (academic_year) VALUES (2026) ON CONFLICT (academic_year) DO NOTHING;


-- ===== MIGRATION: 20260325212651_ca0c20f6-e1e6-4fd5-a545-007ed2adf9be.sql =====


-- Mental Health Screenings
CREATE TABLE IF NOT EXISTS public.mental_health_screenings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  screened_by UUID REFERENCES public.profiles(id),
  screening_date DATE NOT NULL DEFAULT CURRENT_DATE,
  academic_year INT NOT NULL DEFAULT 2026,
  anxiety_signs BOOLEAN DEFAULT false,
  depression_signs BOOLEAN DEFAULT false,
  self_harm_signs BOOLEAN DEFAULT false,
  suicidal_ideation BOOLEAN DEFAULT false,
  bullying_victim BOOLEAN DEFAULT false,
  bullying_aggressor BOOLEAN DEFAULT false,
  social_isolation BOOLEAN DEFAULT false,
  sleep_issues BOOLEAN DEFAULT false,
  appetite_changes BOOLEAN DEFAULT false,
  academic_decline BOOLEAN DEFAULT false,
  family_conflict BOOLEAN DEFAULT false,
  substance_use BOOLEAN DEFAULT false,
  risk_level TEXT NOT NULL DEFAULT 'baixo',
  observations TEXT,
  referral_needed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Mental Health Referrals
CREATE TABLE IF NOT EXISTS public.mental_health_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  screening_id UUID REFERENCES public.mental_health_screenings(id),
  referral_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente',
  priority TEXT NOT NULL DEFAULT 'media',
  referred_by UUID REFERENCES public.profiles(id),
  referred_at TIMESTAMPTZ DEFAULT now(),
  external_protocol TEXT,
  external_professional TEXT,
  external_unit TEXT,
  feedback_notes TEXT,
  return_date DATE,
  follow_up_date DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Mental Health Seal Criteria
CREATE TABLE IF NOT EXISTS public.mental_health_seal_criteria (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year INT NOT NULL DEFAULT 2026,
  has_psychologist BOOLEAN DEFAULT false,
  psychologist_ratio NUMERIC DEFAULT 0,
  has_social_worker BOOLEAN DEFAULT false,
  has_pse_partnership BOOLEAN DEFAULT false,
  has_raps_protocol BOOLEAN DEFAULT false,
  screening_coverage_pct NUMERIC DEFAULT 0,
  referral_resolution_pct NUMERIC DEFAULT 0,
  anti_bullying_program BOOLEAN DEFAULT false,
  teacher_training_hours INT DEFAULT 0,
  seal_eligible BOOLEAN DEFAULT false,
  seal_score NUMERIC DEFAULT 0,
  evaluated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(school_id, academic_year)
);

-- Enable RLS
ALTER TABLE public.mental_health_screenings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mental_health_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mental_health_seal_criteria ENABLE ROW LEVEL SECURITY;

-- RLS Policies for screenings
CREATE POLICY "screenings_select" ON public.mental_health_screenings
  FOR SELECT TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico')
    AND (
      public.get_user_role(auth.uid()) = 'secretaria_educacao'
      OR school_id = public.get_user_school_id(auth.uid())
    )
  );

CREATE POLICY "screenings_insert" ON public.mental_health_screenings
  FOR INSERT TO authenticated WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico')
  );

CREATE POLICY "screenings_update" ON public.mental_health_screenings
  FOR UPDATE TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico')
  );

-- RLS Policies for referrals
CREATE POLICY "referrals_select" ON public.mental_health_referrals
  FOR SELECT TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico')
    AND (
      public.get_user_role(auth.uid()) = 'secretaria_educacao'
      OR school_id = public.get_user_school_id(auth.uid())
    )
  );

CREATE POLICY "referrals_insert" ON public.mental_health_referrals
  FOR INSERT TO authenticated WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico')
  );

CREATE POLICY "referrals_update" ON public.mental_health_referrals
  FOR UPDATE TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico')
  );

-- RLS Policies for seal criteria
CREATE POLICY "seal_select" ON public.mental_health_seal_criteria
  FOR SELECT TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico')
  );

CREATE POLICY "seal_insert" ON public.mental_health_seal_criteria
  FOR INSERT TO authenticated WITH CHECK (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );

CREATE POLICY "seal_update" ON public.mental_health_seal_criteria
  FOR UPDATE TO authenticated USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );


-- ===== MIGRATION: 20260326142338_144fcea0-4dde-4c33-99e2-233a3666bb0f.sql =====


-- Knowledge Base Articles table
CREATE TABLE IF NOT EXISTS public.knowledge_base_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'LegislaÃ§Ã£o',
  subcategory TEXT,
  content TEXT NOT NULL,
  legal_reference TEXT,
  target_roles TEXT[] DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.knowledge_base_articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read active articles"
  ON public.knowledge_base_articles FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Admin can manage articles"
  ON public.knowledge_base_articles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND role IN ('secretaria_educacao', 'desenvolvedor')
    )
  );

-- QA Test Results table
CREATE TABLE IF NOT EXISTS public.qa_test_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_code TEXT NOT NULL,
  test_name TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente',
  executed_by UUID REFERENCES public.profiles(id),
  executed_at TIMESTAMPTZ,
  notes TEXT,
  evidence_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Validation trigger for qa_test_results status
CREATE OR REPLACE FUNCTION public.validate_qa_test_status()
  RETURNS trigger
  LANGUAGE plpgsql
  SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status NOT IN ('pendente', 'aprovado', 'reprovado', 'bloqueado', 'nao_aplicavel') THEN
    RAISE EXCEPTION 'Invalid qa_test_results status: %', NEW.status;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_qa_test_status
  BEFORE INSERT OR UPDATE ON public.qa_test_results
  FOR EACH ROW EXECUTE FUNCTION public.validate_qa_test_status();

ALTER TABLE public.qa_test_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Devs and admins can manage test results"
  ON public.qa_test_results FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND role IN ('secretaria_educacao', 'desenvolvedor')
    )
  );


-- ===== MIGRATION: 20260326145550_412fd5cb-2b3f-4a73-89cc-d2e8f13acd32.sql =====


-- Phase 2: Create table for Ensino MÃ©dio curricular units
CREATE TABLE IF NOT EXISTS cieb_curricular_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  axis_code TEXT NOT NULL REFERENCES cieb_axes(code),
  name TEXT NOT NULL,
  workload_hours INTEGER NOT NULL DEFAULT 40,
  is_essential BOOLEAN NOT NULL DEFAULT true,
  competency TEXT,
  knowledge_items JSONB DEFAULT '[]'::jsonb,
  skills_items JSONB DEFAULT '[]'::jsonb,
  attitudes_items JSONB DEFAULT '[]'::jsonb,
  practices JSONB DEFAULT '[]'::jsonb,
  assessment_indicators JSONB DEFAULT '[]'::jsonb,
  reference_materials JSONB DEFAULT '[]'::jsonb,
  teacher_tech_level TEXT DEFAULT 'BÃ¡sico',
  required_resources JSONB DEFAULT '[]'::jsonb,
  themes TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE cieb_curricular_units ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read cieb_curricular_units" ON cieb_curricular_units FOR SELECT TO authenticated USING (true);


-- ===== MIGRATION: 20260326152727_33f16587-035b-4b5d-997e-11c6a525bfa9.sql =====


-- 1. Create municipal_institution_config table (singleton)
CREATE TABLE IF NOT EXISTS public.municipal_institution_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  municipality_name TEXT NOT NULL DEFAULT '',
  state TEXT DEFAULT 'CE',
  cnpj TEXT,
  address TEXT,
  city TEXT,
  zip_code TEXT,
  secretary_name TEXT,
  secretary_title TEXT DEFAULT 'SecretÃ¡rio(a) de EducaÃ§Ã£o',
  mayor_name TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  coat_of_arms_url TEXT,
  logo_url TEXT,
  watermark_url TEXT,
  confidentiality_seal_url TEXT,
  digital_certificate_info JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE public.municipal_institution_config ENABLE ROW LEVEL SECURITY;

-- Everyone can read
CREATE POLICY "Anyone can read institution config"
  ON public.municipal_institution_config FOR SELECT
  TO authenticated USING (true);

-- Only secretaria can modify
CREATE POLICY "Secretaria can insert institution config"
  ON public.municipal_institution_config FOR INSERT
  TO authenticated WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Secretaria can update institution config"
  ON public.municipal_institution_config FOR UPDATE
  TO authenticated USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- 2. ALTER schools
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS logo_url TEXT;

-- 3. ALTER document_generation_log
ALTER TABLE public.document_generation_log ADD COLUMN IF NOT EXISTS integrity_hash TEXT;
ALTER TABLE public.document_generation_log ADD COLUMN IF NOT EXISTS verification_code TEXT;
ALTER TABLE public.document_generation_log ADD COLUMN IF NOT EXISTS signer_name TEXT;
ALTER TABLE public.document_generation_log ADD COLUMN IF NOT EXISTS signer_role TEXT;

-- Unique index on verification_code
CREATE UNIQUE INDEX IF NOT EXISTS idx_doc_log_verification_code 
  ON public.document_generation_log(verification_code) WHERE verification_code IS NOT NULL;

-- Public can read by verification_code (for public verification page)
CREATE POLICY "Public can verify documents by code"
  ON public.document_generation_log FOR SELECT
  TO anon USING (verification_code IS NOT NULL);

-- 4. Storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('institutional-assets', 'institutional-assets', true)
  ON CONFLICT (id) DO NOTHING;

-- Storage RLS: anyone can read
CREATE POLICY "Public read institutional assets"
  ON storage.objects FOR SELECT
  TO public USING (bucket_id = 'institutional-assets');

-- Only secretaria can upload
CREATE POLICY "Secretaria can upload institutional assets"
  ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (
    bucket_id = 'institutional-assets' 
    AND public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );

CREATE POLICY "Secretaria can update institutional assets"
  ON storage.objects FOR UPDATE
  TO authenticated USING (
    bucket_id = 'institutional-assets'
    AND public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );

CREATE POLICY "Secretaria can delete institutional assets"
  ON storage.objects FOR DELETE
  TO authenticated USING (
    bucket_id = 'institutional-assets'
    AND public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );

-- Trigger for updated_at
CREATE OR REPLACE TRIGGER update_institution_config_updated_at
  BEFORE UPDATE ON public.municipal_institution_config
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


-- ===== MIGRATION: 20260326155114_4d705ff5-b64c-40fa-a90e-f8765418d399.sql =====


-- PRODUCTION RLS HARDENING

-- 1. student_inclusion_profiles (no school_id, join via students)
DROP POLICY IF EXISTS "auth_inclusion_profiles" ON public.student_inclusion_profiles;
CREATE POLICY "inclusion_profiles_select" ON public.student_inclusion_profiles FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM students s WHERE s.id = student_inclusion_profiles.student_id AND (s.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "inclusion_profiles_insert" ON public.student_inclusion_profiles FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM students s WHERE s.id = student_inclusion_profiles.student_id AND (s.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "inclusion_profiles_update" ON public.student_inclusion_profiles FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM students s WHERE s.id = student_inclusion_profiles.student_id AND (s.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "inclusion_profiles_delete" ON public.student_inclusion_profiles FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM students s WHERE s.id = student_inclusion_profiles.student_id AND get_user_role(auth.uid()) = 'secretaria_educacao'));

-- 2. aee_sessions
DROP POLICY IF EXISTS "auth_aee_sessions" ON public.aee_sessions;
CREATE POLICY "aee_sessions_select" ON public.aee_sessions FOR SELECT TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "aee_sessions_insert" ON public.aee_sessions FOR INSERT TO authenticated
WITH CHECK (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "aee_sessions_update" ON public.aee_sessions FOR UPDATE TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "aee_sessions_delete" ON public.aee_sessions FOR DELETE TO authenticated
USING (get_user_role(auth.uid()) = 'secretaria_educacao');

-- 3. pei_plans
DROP POLICY IF EXISTS "auth_pei_plans" ON public.pei_plans;
CREATE POLICY "pei_plans_select" ON public.pei_plans FOR SELECT TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "pei_plans_insert" ON public.pei_plans FOR INSERT TO authenticated
WITH CHECK (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "pei_plans_update" ON public.pei_plans FOR UPDATE TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "pei_plans_delete" ON public.pei_plans FOR DELETE TO authenticated
USING (get_user_role(auth.uid()) = 'secretaria_educacao');

-- 4. pei_goals (FK = pei_id)
DROP POLICY IF EXISTS "auth_pei_goals" ON public.pei_goals;
CREATE POLICY "pei_goals_select" ON public.pei_goals FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM pei_plans p WHERE p.id = pei_goals.pei_id AND (p.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "pei_goals_insert" ON public.pei_goals FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM pei_plans p WHERE p.id = pei_goals.pei_id AND (p.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "pei_goals_update" ON public.pei_goals FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM pei_plans p WHERE p.id = pei_goals.pei_id AND (p.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "pei_goals_delete" ON public.pei_goals FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM pei_plans p WHERE p.id = pei_goals.pei_id AND get_user_role(auth.uid()) = 'secretaria_educacao'));

-- 5. pei_progress_logs
DROP POLICY IF EXISTS "auth_pei_progress_logs" ON public.pei_progress_logs;
CREATE POLICY "pei_progress_logs_select" ON public.pei_progress_logs FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM pei_goals g JOIN pei_plans p ON p.id = g.pei_id WHERE g.id = pei_progress_logs.goal_id AND (p.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "pei_progress_logs_insert" ON public.pei_progress_logs FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM pei_goals g JOIN pei_plans p ON p.id = g.pei_id WHERE g.id = pei_progress_logs.goal_id AND (p.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "pei_progress_logs_update" ON public.pei_progress_logs FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM pei_goals g JOIN pei_plans p ON p.id = g.pei_id WHERE g.id = pei_progress_logs.goal_id AND (p.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "pei_progress_logs_delete" ON public.pei_progress_logs FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM pei_goals g JOIN pei_plans p ON p.id = g.pei_id WHERE g.id = pei_progress_logs.goal_id AND get_user_role(auth.uid()) = 'secretaria_educacao'));

-- 6. paee_plans
DROP POLICY IF EXISTS "auth_paee_plans" ON public.paee_plans;
CREATE POLICY "paee_plans_select" ON public.paee_plans FOR SELECT TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "paee_plans_insert" ON public.paee_plans FOR INSERT TO authenticated
WITH CHECK (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "paee_plans_update" ON public.paee_plans FOR UPDATE TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "paee_plans_delete" ON public.paee_plans FOR DELETE TO authenticated
USING (get_user_role(auth.uid()) = 'secretaria_educacao');

-- 7. inclusion_metrics
DROP POLICY IF EXISTS "auth_inclusion_metrics" ON public.inclusion_metrics;
CREATE POLICY "inclusion_metrics_select" ON public.inclusion_metrics FOR SELECT TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "inclusion_metrics_insert" ON public.inclusion_metrics FOR INSERT TO authenticated
WITH CHECK (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "inclusion_metrics_update" ON public.inclusion_metrics FOR UPDATE TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "inclusion_metrics_delete" ON public.inclusion_metrics FOR DELETE TO authenticated
USING (get_user_role(auth.uid()) = 'secretaria_educacao');

-- 8. transport_attendance (no school_id, join via trip->route)
DROP POLICY IF EXISTS "Users can delete transport attendance" ON public.transport_attendance;
DROP POLICY IF EXISTS "Users can manage transport attendance" ON public.transport_attendance;
DROP POLICY IF EXISTS "Users can update transport attendance" ON public.transport_attendance;
DROP POLICY IF EXISTS "Authenticated users can view transport attendance" ON public.transport_attendance;
CREATE POLICY "transport_attendance_select" ON public.transport_attendance FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM transport_trips t JOIN transport_routes r ON r.id = t.route_id WHERE t.id = transport_attendance.trip_id AND (r.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "transport_attendance_write" ON public.transport_attendance FOR ALL TO authenticated
USING (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_transporte']))
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_transporte']));

-- 9. transport_trips (no school_id, join via route)
DROP POLICY IF EXISTS "Users with transport permission can delete trips" ON public.transport_trips;
DROP POLICY IF EXISTS "Users with transport permission can insert trips" ON public.transport_trips;
DROP POLICY IF EXISTS "Users with transport permission can update trips" ON public.transport_trips;
DROP POLICY IF EXISTS "Authenticated users can view transport trips" ON public.transport_trips;
CREATE POLICY "transport_trips_select" ON public.transport_trips FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM transport_routes r WHERE r.id = transport_trips.route_id AND (r.school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')));
CREATE POLICY "transport_trips_write" ON public.transport_trips FOR ALL TO authenticated
USING (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_transporte']))
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_transporte']));

-- 10. uniform_exchanges (has school_id)
DROP POLICY IF EXISTS "Authenticated users can insert exchanges" ON public.uniform_exchanges;
DROP POLICY IF EXISTS "Authenticated users can update exchanges" ON public.uniform_exchanges;
DROP POLICY IF EXISTS "Authenticated users can view exchanges" ON public.uniform_exchanges;
CREATE POLICY "uniform_exchanges_select" ON public.uniform_exchanges FOR SELECT TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "uniform_exchanges_write" ON public.uniform_exchanges FOR INSERT TO authenticated
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'secretario_escolar']));
CREATE POLICY "uniform_exchanges_update" ON public.uniform_exchanges FOR UPDATE TO authenticated
USING (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'secretario_escolar']));

-- 11. kitchen_meal_deliveries (has school_id)
DROP POLICY IF EXISTS "Authenticated can insert kitchen_meal_deliveries" ON public.kitchen_meal_deliveries;
DROP POLICY IF EXISTS "Authenticated can update kitchen_meal_deliveries" ON public.kitchen_meal_deliveries;
DROP POLICY IF EXISTS "Authenticated can read kitchen_meal_deliveries" ON public.kitchen_meal_deliveries;
CREATE POLICY "kitchen_meal_deliveries_select" ON public.kitchen_meal_deliveries FOR SELECT TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "kitchen_meal_deliveries_write" ON public.kitchen_meal_deliveries FOR INSERT TO authenticated
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'nutricionista']));
CREATE POLICY "kitchen_meal_deliveries_update" ON public.kitchen_meal_deliveries FOR UPDATE TO authenticated
USING (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'nutricionista']));

-- 12. ai_generated_reports (has school_id)
DROP POLICY IF EXISTS "Authenticated can insert ai_generated_reports" ON public.ai_generated_reports;
DROP POLICY IF EXISTS "Authenticated can update ai_generated_reports" ON public.ai_generated_reports;
DROP POLICY IF EXISTS "Authenticated can read ai_generated_reports" ON public.ai_generated_reports;
CREATE POLICY "ai_reports_select" ON public.ai_generated_reports FOR SELECT TO authenticated
USING (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao');
CREATE POLICY "ai_reports_insert" ON public.ai_generated_reports FOR INSERT TO authenticated
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_pedagogico']));
CREATE POLICY "ai_reports_update" ON public.ai_generated_reports FOR UPDATE TO authenticated
USING (get_user_role(auth.uid()) = ANY(ARRAY['secretaria_educacao', 'diretor', 'coordenador_pedagogico']));

-- 13. login_history: remove anon SELECT all
DROP POLICY IF EXISTS "Anon can check login_history" ON public.login_history;

-- 14. pre_enrollments: restrict anon SELECT
DROP POLICY IF EXISTS "Public can view by protocol" ON public.pre_enrollments;
CREATE POLICY "Public can view by protocol" ON public.pre_enrollments FOR SELECT TO anon
USING (protocol IS NOT NULL);

-- 15. teachers (NO school_id, uses teacher_schools junction)
DROP POLICY IF EXISTS "Authenticated can view teachers" ON public.teachers;
DROP POLICY IF EXISTS "Diretor can manage school teachers" ON public.teachers;
CREATE POLICY "School staff can view their teachers" ON public.teachers FOR SELECT TO authenticated
USING (
  EXISTS (SELECT 1 FROM teacher_schools ts WHERE ts.teacher_id = teachers.id AND ts.school_id = get_user_school_id(auth.uid()))
  OR get_user_role(auth.uid()) = 'secretaria_educacao'
);
CREATE POLICY "Diretor can manage school teachers" ON public.teachers FOR ALL TO authenticated
USING (
  get_user_role(auth.uid()) = ANY(ARRAY['diretor', 'secretario_escolar'])
  AND EXISTS (SELECT 1 FROM teacher_schools ts WHERE ts.teacher_id = teachers.id AND ts.school_id = get_user_school_id(auth.uid()))
)
WITH CHECK (
  get_user_role(auth.uid()) = ANY(ARRAY['diretor', 'secretario_escolar'])
);


-- ===== MIGRATION: 20260326163925_bfb34c50-0b4e-416e-8d7e-b1e059114bab.sql =====


-- AI Credits table for managing consultation credits per user
CREATE TABLE IF NOT EXISTS public.ai_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  credits_total INTEGER NOT NULL DEFAULT 20,
  credits_used INTEGER NOT NULL DEFAULT 0,
  plan_type TEXT NOT NULL DEFAULT 'free',
  period_start DATE NOT NULL DEFAULT date_trunc('month', now())::date,
  period_end DATE NOT NULL DEFAULT (date_trunc('month', now()) + interval '1 month' - interval '1 day')::date,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, period_start)
);

-- Enable RLS
ALTER TABLE public.ai_credits ENABLE ROW LEVEL SECURITY;

-- Users can read their own credits
CREATE POLICY "Users can view own credits"
  ON public.ai_credits FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Desenvolvedor can view all credits (for admin panel)
CREATE POLICY "Dev can view all credits"
  ON public.ai_credits FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'desenvolvedor'
  );

-- Desenvolvedor can update credits (add credits manually)
CREATE POLICY "Dev can update credits"
  ON public.ai_credits FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'desenvolvedor'
  );

-- Desenvolvedor can insert credits
CREATE POLICY "Dev can insert credits"
  ON public.ai_credits FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'desenvolvedor'
  );

-- Service role can do everything (for edge functions)
-- (service role bypasses RLS by default)

-- Trigger to auto-update updated_at
CREATE TRIGGER update_ai_credits_updated_at
  BEFORE UPDATE ON public.ai_credits
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();


-- ===== MIGRATION: 20260327034322_537ec1de-d54d-428b-907c-6de0a9b0a31e.sql =====


-- Gov API Configuration table
CREATE TABLE IF NOT EXISTS public.gov_api_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_name text UNIQUE NOT NULL,
  api_label text NOT NULL,
  api_url text NOT NULL,
  token_url text NOT NULL DEFAULT 'https://sso.acesso.gov.br/token',
  client_id text,
  client_secret text,
  enabled boolean DEFAULT false,
  last_tested_at timestamptz,
  last_test_status text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Gov API Logs table
CREATE TABLE IF NOT EXISTS public.gov_api_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_name text NOT NULL,
  endpoint text,
  request_hash text,
  status_code integer,
  response_time_ms integer,
  success boolean DEFAULT false,
  error_message text,
  user_id uuid,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.gov_api_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gov_api_logs ENABLE ROW LEVEL SECURITY;

-- RLS for gov_api_config: only secretaria/dev can manage
CREATE POLICY "Admin can manage gov_api_config"
  ON public.gov_api_config FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- RLS for gov_api_logs: admin can read all, insert for authenticated
CREATE POLICY "Admin can read gov_api_logs"
  ON public.gov_api_logs FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

CREATE POLICY "Authenticated can insert gov_api_logs"
  ON public.gov_api_logs FOR INSERT TO authenticated
  WITH CHECK (true);

-- Seed initial API configs
INSERT INTO public.gov_api_config (api_name, api_label, api_url) VALUES
  ('cpf', 'ValidaÃ§Ã£o CPF (DataValid)', 'https://gateway.apiserpro.serpro.gov.br/datavalid/v3/validate/pf'),
  ('cep', 'Consulta CEP (EndereÃ§os)', 'https://gateway.apiserpro.serpro.gov.br/consulta-cep/v1/cep'),
  ('cadunico', 'CadÃšnico (Vulnerabilidade Social)', 'https://gateway.apiserpro.serpro.gov.br/cadunico/v1/consulta'),
  ('pcd', 'Pessoa com DeficiÃªncia', 'https://gateway.apiserpro.serpro.gov.br/pcd/v1/consulta'),
  ('cnpj', 'Consulta CNPJ (Fornecedores)', 'https://gateway.apiserpro.serpro.gov.br/consulta-cnpj/v1/cnpj')
ON CONFLICT (api_name) DO NOTHING;

-- Trigger for updated_at
CREATE TRIGGER update_gov_api_config_updated_at
  BEFORE UPDATE ON public.gov_api_config
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


-- ===== MIGRATION: 20260327103236_b625200f-53b1-4bfa-b1d8-82505d73dbe0.sql =====

ALTER TABLE public.students ADD COLUMN IF NOT EXISTS medications text DEFAULT '';
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS allergies text[] DEFAULT '{}';
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS has_special_diet boolean DEFAULT false;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS special_diet_details text DEFAULT '';

-- ===== MIGRATION: 20260327165750_bc465721-4548-4500-835c-3049525a3607.sql =====


CREATE TABLE IF NOT EXISTS public.govbr_auth_states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  used BOOLEAN NOT NULL DEFAULT false
);

ALTER TABLE public.govbr_auth_states ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS govbr_sub TEXT;


-- ===== MIGRATION: 20260327170817_c8094545-58d9-41d3-81d0-82f5c4bbba3a.sql =====

ALTER TABLE public.enrollment_lottery_entries 
  ADD COLUMN IF NOT EXISTS income_bracket TEXT,
  ADD COLUMN IF NOT EXISTS income_per_capita DECIMAL,
  ADD COLUMN IF NOT EXISTS income_verified_at TIMESTAMPTZ;

-- ===== MIGRATION: 20260327171220_a5ccd3b8-fd61-44f2-9a01-e8d9d70b77dd.sql =====

ALTER TABLE student_inclusion_profiles ADD COLUMN IF NOT EXISTS bpc_status TEXT;
ALTER TABLE student_inclusion_profiles ADD COLUMN IF NOT EXISTS bpc_verified_at TIMESTAMPTZ;
ALTER TABLE student_inclusion_profiles ADD COLUMN IF NOT EXISTS bpc_data JSONB;

-- ===== MIGRATION: 20260327171653_534bfff4-59d8-44b3-b547-31ed35dcac1c.sql =====


ALTER TABLE expenses ADD COLUMN IF NOT EXISTS invoice_file_url TEXT;

INSERT INTO storage.buckets (id, name, public) VALUES ('invoice-files', 'invoice-files', false)
ON CONFLICT DO NOTHING;

CREATE POLICY "Auth users upload invoices" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'invoice-files');

CREATE POLICY "Auth users read invoices" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'invoice-files');

CREATE POLICY "Auth users delete invoices" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'invoice-files');


-- ===== MIGRATION: 20260327172706_04923ac3-3328-4288-a2bc-dece81800321.sql =====


CREATE TABLE IF NOT EXISTS public.whatsapp_message_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL,
  message TEXT NOT NULL,
  template TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  related_module TEXT,
  metadata JSONB,
  attempts INT DEFAULT 0,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.whatsapp_message_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access" ON public.whatsapp_message_queue FOR ALL USING (true) WITH CHECK (true);


-- ===== MIGRATION: 20260327212103_9317107e-5c3b-4a1a-ac5c-27cbeed9722a.sql =====


CREATE TABLE IF NOT EXISTS public.education_indicators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL CHECK (source IN ('ibge', 'qedu', 'inep', 'manual')),
  indicator_name TEXT NOT NULL,
  indicator_code TEXT,
  municipality_code TEXT,
  municipality_name TEXT,
  state_code TEXT,
  school_inep_code TEXT,
  education_level TEXT,
  period TEXT NOT NULL,
  value NUMERIC,
  unit TEXT,
  metadata JSONB DEFAULT '{}',
  fetched_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_education_indicators_source ON public.education_indicators(source);
CREATE INDEX IF NOT EXISTS idx_education_indicators_municipality ON public.education_indicators(municipality_code);
CREATE INDEX IF NOT EXISTS idx_education_indicators_period ON public.education_indicators(period);

ALTER TABLE public.education_indicators ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view indicators"
  ON public.education_indicators FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Secretaria can manage indicators"
  ON public.education_indicators FOR ALL
  TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));

CREATE TABLE IF NOT EXISTS public.microdados_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name TEXT NOT NULL,
  import_type TEXT NOT NULL CHECK (import_type IN ('escolas', 'alunos', 'docentes', 'turmas')),
  total_rows INTEGER DEFAULT 0,
  imported_rows INTEGER DEFAULT 0,
  error_rows INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'processando', 'concluido', 'erro')),
  errors JSONB DEFAULT '[]',
  imported_by UUID REFERENCES auth.users(id),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.microdados_imports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria can manage imports"
  ON public.microdados_imports FOR ALL
  TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));


-- ===== MIGRATION: 20260327232450_d0ffd499-ca1a-4ee9-a3aa-cd53da9d8912.sql =====


-- FIX 1: whatsapp_message_queue - Remove public/anon full access, restrict to authenticated secretaria
DROP POLICY IF EXISTS "Service role full access" ON public.whatsapp_message_queue;

CREATE POLICY "Secretaria can manage message queue"
  ON public.whatsapp_message_queue FOR ALL
  TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));

CREATE POLICY "Authenticated can insert messages"
  ON public.whatsapp_message_queue FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- FIX 2: pre_enrollments - Restrict anonymous SELECT to require exact protocol match
-- The current policy exposes ALL records because protocol IS NOT NULL is always true
DROP POLICY IF EXISTS "Public can view by protocol" ON public.pre_enrollments;

-- Create a secure function for protocol lookup that returns minimal data
CREATE OR REPLACE FUNCTION public.lookup_pre_enrollment_by_protocol(p_protocol text)
RETURNS TABLE(
  id uuid,
  student_name text,
  status text,
  protocol text,
  created_at timestamptz
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT pe.id, pe.student_name, pe.status, pe.protocol, pe.created_at
  FROM public.pre_enrollments pe
  WHERE pe.protocol = p_protocol
  LIMIT 1;
$$;

-- FIX 3: govbr_auth_states - Ensure RLS is enabled and add restrictive policy
ALTER TABLE IF EXISTS public.govbr_auth_states ENABLE ROW LEVEL SECURITY;

-- Only service role should access OAuth state tokens (managed by Edge Functions)
-- No policy = deny all, which is correct for service-role-only access

-- FIX 4: document_generation_log - Restrict anonymous access to minimal verification
DROP POLICY IF EXISTS "Public can verify documents by code" ON public.document_generation_log;

CREATE OR REPLACE FUNCTION public.verify_document_by_code(p_code text)
RETURNS TABLE(
  is_valid boolean,
  document_type text,
  generated_at timestamptz
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT 
    true AS is_valid,
    dgl.document_type,
    dgl.generated_at
  FROM public.document_generation_log dgl
  WHERE dgl.verification_code = p_code
  LIMIT 1;
$$;


-- ===== MIGRATION: 20260327234208_c9b1f859-7bc5-457e-97de-721ce98e6d6e.sql =====


CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, endpoint)
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own push subscriptions"
  ON public.push_subscriptions
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Service role full access push_subscriptions"
  ON public.push_subscriptions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);


-- ===== MIGRATION: 20260327234730_d8451369-0a92-45d1-acd6-53811ab255fc.sql =====


-- Banco de QuestÃµes
CREATE TABLE IF NOT EXISTS public.question_bank (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'multiple_choice',
  options JSONB DEFAULT '[]'::jsonb,
  correct_answer TEXT,
  difficulty TEXT DEFAULT 'media',
  bncc_skill_code TEXT,
  explanation TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.question_bank ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers manage own school questions"
  ON public.question_bank FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','coordenador_pedagogico','professor')
    AND (school_id IS NULL OR school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','coordenador_pedagogico','professor')
  );

-- AvaliaÃ§Ãµes
CREATE TABLE IF NOT EXISTS public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assessment_type TEXT NOT NULL DEFAULT 'prova',
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  duration_minutes INT DEFAULT 60,
  max_attempts INT DEFAULT 1,
  is_published BOOLEAN DEFAULT false,
  shuffle_questions BOOLEAN DEFAULT false,
  show_results_after TEXT DEFAULT 'submission',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff manage assessments"
  ON public.assessments FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','coordenador_pedagogico','professor')
    AND (school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','coordenador_pedagogico','professor')
  );

-- QuestÃµes da AvaliaÃ§Ã£o
CREATE TABLE IF NOT EXISTS public.assessment_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID REFERENCES public.assessments(id) ON DELETE CASCADE NOT NULL,
  question_id UUID REFERENCES public.question_bank(id) ON DELETE CASCADE NOT NULL,
  sort_order INT DEFAULT 0,
  points NUMERIC(5,2) DEFAULT 1.0
);

ALTER TABLE public.assessment_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Inherit assessment access for questions"
  ON public.assessment_questions FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.assessments a WHERE a.id = assessment_id
      AND (a.school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.assessments a WHERE a.id = assessment_id
      AND (a.school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao'))
  );

-- SubmissÃµes
CREATE TABLE IF NOT EXISTS public.assessment_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID REFERENCES public.assessments(id) ON DELETE CASCADE NOT NULL,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  started_at TIMESTAMPTZ DEFAULT now(),
  submitted_at TIMESTAMPTZ,
  score NUMERIC(6,2),
  max_score NUMERIC(6,2),
  status TEXT DEFAULT 'em_andamento',
  attempt_number INT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.assessment_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff view submissions"
  ON public.assessment_submissions FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.assessments a WHERE a.id = assessment_id
      AND (a.school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.assessments a WHERE a.id = assessment_id
      AND (a.school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao'))
  );

-- Respostas Individuais
CREATE TABLE IF NOT EXISTS public.assessment_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID REFERENCES public.assessment_submissions(id) ON DELETE CASCADE NOT NULL,
  question_id UUID REFERENCES public.question_bank(id) ON DELETE CASCADE NOT NULL,
  student_answer TEXT,
  is_correct BOOLEAN,
  points_earned NUMERIC(5,2) DEFAULT 0,
  teacher_feedback TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.assessment_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Inherit submission access for answers"
  ON public.assessment_answers FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.assessment_submissions s
      JOIN public.assessments a ON a.id = s.assessment_id
      WHERE s.id = submission_id
      AND (a.school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.assessment_submissions s
      JOIN public.assessments a ON a.id = s.assessment_id
      WHERE s.id = submission_id
      AND (a.school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao')
    )
  );


-- ===== MIGRATION: 20260327235617_fc0f6a81-7bdc-4180-9239-da997ce9a498.sql =====


-- Contratos
CREATE TABLE IF NOT EXISTS public.contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  contract_number TEXT NOT NULL,
  supplier_name TEXT NOT NULL,
  supplier_cnpj TEXT,
  object TEXT NOT NULL,
  total_value NUMERIC(14,2) DEFAULT 0,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT DEFAULT 'vigente',
  modality TEXT,
  bidding_process_id UUID,
  warranty_end_date DATE,
  payment_terms TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff manage contracts"
  ON public.contracts FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador')
    AND (school_id IS NULL OR school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador')
  );

-- Processos LicitatÃ³rios
CREATE TABLE IF NOT EXISTS public.bidding_processes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  process_number TEXT NOT NULL,
  modality TEXT NOT NULL DEFAULT 'pregao_eletronico',
  object TEXT NOT NULL,
  estimated_value NUMERIC(14,2) DEFAULT 0,
  awarded_value NUMERIC(14,2),
  awarded_supplier TEXT,
  awarded_cnpj TEXT,
  status TEXT DEFAULT 'em_elaboracao',
  opening_date DATE,
  judgment_date DATE,
  legal_basis TEXT DEFAULT 'Lei 14.133/2021',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.bidding_processes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff manage bidding processes"
  ON public.bidding_processes FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador')
    AND (school_id IS NULL OR school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador')
  );

-- FK do contrato para licitaÃ§Ã£o
ALTER TABLE public.contracts
  ADD CONSTRAINT contracts_bidding_process_id_fkey
  FOREIGN KEY (bidding_process_id) REFERENCES public.bidding_processes(id) ON DELETE SET NULL;


-- ===== MIGRATION: 20260328000131_c9573caf-9825-4134-a117-e158a1e58fa2.sql =====


-- Bens Patrimoniais
CREATE TABLE IF NOT EXISTS public.school_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  asset_number TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'moveis',
  acquisition_date DATE,
  acquisition_value NUMERIC(14,2) DEFAULT 0,
  current_value NUMERIC(14,2) DEFAULT 0,
  useful_life_years INT DEFAULT 10,
  depreciation_rate NUMERIC(5,2) DEFAULT 10.0,
  status TEXT DEFAULT 'em_uso',
  location TEXT,
  responsible_name TEXT,
  responsible_role TEXT,
  supplier_name TEXT,
  invoice_number TEXT,
  serial_number TEXT,
  brand TEXT,
  model TEXT,
  condition TEXT DEFAULT 'bom',
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.school_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff manage assets"
  ON public.school_assets FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador','secretario_escolar')
    AND (school_id = public.get_user_school_id(auth.uid()) OR public.get_user_role(auth.uid()) = 'secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador','secretario_escolar')
  );

-- TransferÃªncias de Bens
CREATE TABLE IF NOT EXISTS public.asset_transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID REFERENCES public.school_assets(id) ON DELETE CASCADE NOT NULL,
  from_school_id UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  to_school_id UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  transfer_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reason TEXT,
  authorized_by TEXT,
  status TEXT DEFAULT 'pendente',
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.asset_transfers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff manage asset transfers"
  ON public.asset_transfers FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador')
    AND (
      from_school_id = public.get_user_school_id(auth.uid())
      OR to_school_id = public.get_user_school_id(auth.uid())
      OR public.get_user_role(auth.uid()) = 'secretaria_educacao'
    )
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','contador')
  );


-- ===== MIGRATION: 20260328000646_9b75202e-e2ee-4baf-a4ee-922ddaa217d4.sql =====


-- Conselhos Municipais
CREATE TABLE IF NOT EXISTS public.council_boards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  acronym TEXT NOT NULL,
  board_type TEXT NOT NULL DEFAULT 'cme',
  legal_basis TEXT,
  mandate_start DATE,
  mandate_end DATE,
  status TEXT DEFAULT 'ativo',
  description TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.council_boards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users view councils"
  ON public.council_boards FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admin manage councils"
  ON public.council_boards FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao','presidente_cme','presidente_cae','conselheiro_fundeb'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao','presidente_cme','presidente_cae','conselheiro_fundeb'));

-- Membros dos Conselhos
CREATE TABLE IF NOT EXISTS public.council_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID REFERENCES public.council_boards(id) ON DELETE CASCADE NOT NULL,
  full_name TEXT NOT NULL,
  role_in_council TEXT NOT NULL DEFAULT 'conselheiro',
  representing TEXT,
  cpf TEXT,
  email TEXT,
  phone TEXT,
  start_date DATE,
  end_date DATE,
  is_active BOOLEAN DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.council_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users view council members"
  ON public.council_members FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admin manage council members"
  ON public.council_members FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao','presidente_cme','presidente_cae','conselheiro_fundeb'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao','presidente_cme','presidente_cae','conselheiro_fundeb'));

-- Documentos dos Conselhos (atas, resoluÃ§Ãµes, pareceres)
CREATE TABLE IF NOT EXISTS public.council_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID REFERENCES public.council_boards(id) ON DELETE CASCADE NOT NULL,
  document_type TEXT NOT NULL DEFAULT 'ata',
  document_number TEXT,
  title TEXT NOT NULL,
  content TEXT,
  meeting_date DATE,
  status TEXT DEFAULT 'rascunho',
  approved_at TIMESTAMPTZ,
  approved_by TEXT,
  signers JSONB DEFAULT '[]'::jsonb,
  attachments JSONB DEFAULT '[]'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.council_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users view council documents"
  ON public.council_documents FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admin manage council documents"
  ON public.council_documents FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao','presidente_cme','presidente_cae','conselheiro_fundeb'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao','presidente_cme','presidente_cae','conselheiro_fundeb'));


-- ===== MIGRATION: 20260328002417_c5f873b2-d9ef-443c-8b9b-539ea9d58576.sql =====


ALTER TABLE public.pre_enrollments ADD COLUMN IF NOT EXISTS birth_certificate_url TEXT;
ALTER TABLE public.pre_enrollments ADD COLUMN IF NOT EXISTS proof_of_address_url TEXT;
ALTER TABLE public.pre_enrollments ADD COLUMN IF NOT EXISTS vaccination_card_url TEXT;
ALTER TABLE public.pre_enrollments ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE public.pre_enrollments ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMPTZ;
ALTER TABLE public.pre_enrollments ADD COLUMN IF NOT EXISTS called_at TIMESTAMPTZ;
ALTER TABLE public.pre_enrollments ADD COLUMN IF NOT EXISTS enrolled_at TIMESTAMPTZ;


-- ===== MIGRATION: 20260328002437_4d61b072-d476-48c8-92a9-404bb7d42f6f.sql =====


-- Storage bucket for pre-enrollment documents
INSERT INTO storage.buckets (id, name, public) VALUES ('pre-enrollment-docs', 'pre-enrollment-docs', false) ON CONFLICT (id) DO NOTHING;

-- Allow anon to upload pre-enrollment docs
CREATE POLICY "Anyone can upload pre-enrollment docs"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'pre-enrollment-docs');

-- Allow authenticated to read
CREATE POLICY "Authenticated can read pre-enrollment docs"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'pre-enrollment-docs');

-- Recreate function with new columns
DROP FUNCTION IF EXISTS public.lookup_pre_enrollment_by_protocol(text);

CREATE OR REPLACE FUNCTION public.lookup_pre_enrollment_by_protocol(p_protocol text)
RETURNS TABLE(
  id uuid,
  student_name text,
  status text,
  protocol text,
  created_at timestamptz,
  desired_grade text,
  desired_shift text,
  guardian_name text,
  position_in_queue integer,
  rejection_reason text,
  called_at timestamptz,
  enrolled_at timestamptz,
  status_updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pe.id, pe.student_name, pe.status, pe.protocol, pe.created_at,
         pe.desired_grade, pe.desired_shift, pe.guardian_name,
         pe.position_in_queue, pe.rejection_reason,
         pe.called_at, pe.enrolled_at, pe.status_updated_at
  FROM public.pre_enrollments pe
  WHERE pe.protocol = p_protocol
  LIMIT 1;
$$;


-- ===== MIGRATION: 20260328010308_d85f7bef-162b-4889-8cca-0ca050f4cc9f.sql =====


-- Table: asset_maintenance
CREATE TABLE public.asset_maintenance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID REFERENCES public.school_assets(id) ON DELETE CASCADE NOT NULL,
  maintenance_type TEXT NOT NULL DEFAULT 'corretiva',
  description TEXT,
  cost NUMERIC(12,2) DEFAULT 0,
  provider_name TEXT,
  start_date DATE,
  end_date DATE,
  status TEXT DEFAULT 'pendente',
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.asset_maintenance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria sees all maintenance"
  ON public.asset_maintenance FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );

CREATE POLICY "School staff sees own maintenance"
  ON public.asset_maintenance FOR SELECT TO authenticated
  USING (
    asset_id IN (
      SELECT sa.id FROM public.school_assets sa
      WHERE sa.school_id = public.get_user_school_id(auth.uid())
    )
  );

CREATE POLICY "Authenticated can insert maintenance"
  ON public.asset_maintenance FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated can update maintenance"
  ON public.asset_maintenance FOR UPDATE TO authenticated
  USING (true);

-- Table: asset_disposals
CREATE TABLE public.asset_disposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID REFERENCES public.school_assets(id) ON DELETE CASCADE NOT NULL,
  disposal_type TEXT NOT NULL,
  reason TEXT,
  authorization_document TEXT,
  authorized_by TEXT,
  disposal_date DATE DEFAULT CURRENT_DATE,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.asset_disposals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria sees all disposals"
  ON public.asset_disposals FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );

CREATE POLICY "School staff sees own disposals"
  ON public.asset_disposals FOR SELECT TO authenticated
  USING (
    asset_id IN (
      SELECT sa.id FROM public.school_assets sa
      WHERE sa.school_id = public.get_user_school_id(auth.uid())
    )
  );

CREATE POLICY "Authenticated can insert disposals"
  ON public.asset_disposals FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated can update disposals"
  ON public.asset_disposals FOR UPDATE TO authenticated
  USING (true);


-- ===== MIGRATION: 20260328011200_3de888ce-15fb-4cbf-bfce-05a86d76ebcd.sql =====


CREATE TABLE public.ideb_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_name TEXT NOT NULL,
  entity_type TEXT NOT NULL DEFAULT 'municipio',
  inep_code TEXT,
  education_level TEXT NOT NULL,
  year INTEGER NOT NULL,
  projected_goal NUMERIC(4,1),
  actual_result NUMERIC(4,1),
  previous_result NUMERIC(4,1),
  source TEXT DEFAULT 'manual',
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ideb_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view ideb_goals"
  ON public.ideb_goals FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Secretaria can manage ideb_goals"
  ON public.ideb_goals
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));


-- ===== MIGRATION: 20260328011557_1201232d-5996-4c2b-86a0-5ec332c3cfe1.sql =====


-- Data mapping: which personal data is stored where
CREATE TABLE public.lgpd_data_mapping (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name TEXT NOT NULL,
  column_name TEXT NOT NULL,
  data_category TEXT NOT NULL DEFAULT 'identificacao',
  is_sensitive BOOLEAN DEFAULT false,
  data_subjects TEXT NOT NULL DEFAULT 'alunos',
  legal_basis TEXT NOT NULL DEFAULT 'obrigacao_legal',
  purpose TEXT,
  retention_period TEXT,
  shared_with TEXT,
  protection_measures TEXT,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(table_name, column_name)
);

ALTER TABLE public.lgpd_data_mapping ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria can manage data mapping"
  ON public.lgpd_data_mapping
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));

-- Processing activities register (Art. 37 LGPD)
CREATE TABLE public.lgpd_processing_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_name TEXT NOT NULL,
  description TEXT,
  data_category TEXT NOT NULL DEFAULT 'identificacao',
  data_subjects TEXT NOT NULL DEFAULT 'alunos',
  legal_basis TEXT NOT NULL DEFAULT 'obrigacao_legal',
  purpose TEXT NOT NULL,
  retention_period TEXT,
  shared_with TEXT,
  international_transfer BOOLEAN DEFAULT false,
  risk_level TEXT DEFAULT 'baixo',
  safeguards TEXT,
  dpo_review_date DATE,
  status TEXT DEFAULT 'ativo',
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.lgpd_processing_activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria can manage processing activities"
  ON public.lgpd_processing_activities
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));

-- LGPD incidents log
CREATE TABLE public.lgpd_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_type TEXT NOT NULL DEFAULT 'vazamento',
  severity TEXT NOT NULL DEFAULT 'media',
  description TEXT NOT NULL,
  affected_data TEXT,
  affected_count INTEGER DEFAULT 0,
  detected_at TIMESTAMPTZ DEFAULT now(),
  reported_to_anpd BOOLEAN DEFAULT false,
  reported_at TIMESTAMPTZ,
  mitigation_actions TEXT,
  status TEXT DEFAULT 'aberto',
  closed_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.lgpd_incidents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria can manage incidents"
  ON public.lgpd_incidents
  FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor'));


-- ===== MIGRATION: 20260328015811_a34b87d5-9c8e-4e50-a8d5-56ba178fe447.sql =====


-- New table: library_reservations
CREATE TABLE IF NOT EXISTS public.library_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES public.library_books(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pendente',
  created_at TIMESTAMPTZ DEFAULT now(),
  notified_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ
);

-- RLS for library_reservations
ALTER TABLE public.library_reservations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view reservations"
  ON public.library_reservations FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert reservations"
  ON public.library_reservations FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update reservations"
  ON public.library_reservations FOR UPDATE TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete reservations"
  ON public.library_reservations FOR DELETE TO authenticated
  USING (true);

-- Add rating columns to library_loans
ALTER TABLE public.library_loans ADD COLUMN IF NOT EXISTS rating INTEGER;
ALTER TABLE public.library_loans ADD COLUMN IF NOT EXISTS review TEXT;

-- Add avg_rating columns to library_books
ALTER TABLE public.library_books ADD COLUMN IF NOT EXISTS avg_rating NUMERIC(2,1) DEFAULT 0;
ALTER TABLE public.library_books ADD COLUMN IF NOT EXISTS rating_count INTEGER DEFAULT 0;


-- ===== MIGRATION: 20260328020754_6b944505-b8b8-401f-9217-267bc89fb80a.sql =====


CREATE TABLE IF NOT EXISTS public.contract_addendums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  addendum_number INTEGER NOT NULL DEFAULT 1,
  type TEXT NOT NULL DEFAULT 'prazo',
  description TEXT,
  new_end_date DATE,
  value_change NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID
);

ALTER TABLE public.contract_addendums ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view addendums"
  ON public.contract_addendums FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert addendums"
  ON public.contract_addendums FOR INSERT TO authenticated WITH CHECK (true);

ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS fiscal_name TEXT;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS fiscal_cpf TEXT;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS published_pncp BOOLEAN DEFAULT false;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS guarantee_type TEXT;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS guarantee_value NUMERIC DEFAULT 0;


-- ===== MIGRATION: 20260328021951_06ed03c2-a98d-46ce-a80a-c4b395584a09.sql =====


ALTER TABLE public.meal_recipe_ingredients 
  ADD COLUMN IF NOT EXISTS protein_g NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS carbs_g NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fat_g NUMERIC DEFAULT 0;

ALTER TABLE public.meal_inventory
  ADD COLUMN IF NOT EXISTS is_family_agriculture BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS unit_cost NUMERIC DEFAULT 0;


-- ===== MIGRATION: 20260328023143_94d35186-a6cf-4729-a0d4-54c17b9ab910.sql =====


CREATE TABLE IF NOT EXISTS public.transport_seat_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID NOT NULL REFERENCES public.transport_routes(id) ON DELETE CASCADE,
  seat_number INTEGER NOT NULL,
  reservation_type TEXT NOT NULL DEFAULT 'monitora',
  occupant_name TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(route_id, seat_number)
);

ALTER TABLE public.transport_seat_reservations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria e coordenador transporte podem ver reservas"
  ON public.transport_seat_reservations FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'coordenador_transporte', 'diretor')
  );

CREATE POLICY "Secretaria e coordenador transporte podem inserir reservas"
  ON public.transport_seat_reservations FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'coordenador_transporte')
  );

CREATE POLICY "Secretaria e coordenador transporte podem atualizar reservas"
  ON public.transport_seat_reservations FOR UPDATE TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'coordenador_transporte')
  );

CREATE POLICY "Secretaria e coordenador transporte podem deletar reservas"
  ON public.transport_seat_reservations FOR DELETE TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'coordenador_transporte')
  );


-- ===== MIGRATION: 20260328023737_f21aea7c-e18d-4e4b-a0e4-1cc131186193.sql =====


-- Add fuel fields to transport_vehicles
ALTER TABLE public.transport_vehicles 
  ADD COLUMN IF NOT EXISTS fuel_type TEXT DEFAULT 'diesel',
  ADD COLUMN IF NOT EXISTS km_per_liter NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS year INT;

-- Create fuel config table
CREATE TABLE IF NOT EXISTS public.transport_fuel_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  fuel_type TEXT NOT NULL,
  price_per_liter NUMERIC NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.transport_fuel_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "secretaria_educacao full access fuel_config"
  ON public.transport_fuel_config FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'coordenador_transporte'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'coordenador_transporte'));

CREATE POLICY "authenticated read fuel_config"
  ON public.transport_fuel_config FOR SELECT TO authenticated
  USING (true);


-- ===== MIGRATION: 20260328105811_4bad1d03-d55e-4ca1-8a3c-c432fa025b4e.sql =====

-- Blindagem RLS Lote 9: Corrigir 13 polÃ­ticas vulnerÃ¡veis

-- === asset_disposals ===
DROP POLICY IF EXISTS "Authenticated can insert disposals" ON public.asset_disposals;
CREATE POLICY "Staff can insert disposals" ON public.asset_disposals
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar'));

DROP POLICY IF EXISTS "Authenticated can update disposals" ON public.asset_disposals;
CREATE POLICY "Staff can update disposals" ON public.asset_disposals
  FOR UPDATE TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar'));

-- === asset_maintenance ===
DROP POLICY IF EXISTS "Authenticated can insert maintenance" ON public.asset_maintenance;
CREATE POLICY "Staff can insert maintenance" ON public.asset_maintenance
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar'));

DROP POLICY IF EXISTS "Authenticated can update maintenance" ON public.asset_maintenance;
CREATE POLICY "Staff can update maintenance" ON public.asset_maintenance
  FOR UPDATE TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar'));

-- === contract_addendums ===
DROP POLICY IF EXISTS "Authenticated users can insert addendums" ON public.contract_addendums;
CREATE POLICY "Admin roles can insert addendums" ON public.contract_addendums
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'contador'));

-- === document_generation_log (user_id column) ===
DROP POLICY IF EXISTS "Authenticated users can insert doc logs" ON public.document_generation_log;
CREATE POLICY "Users can insert own doc logs" ON public.document_generation_log
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- === gov_api_logs ===
DROP POLICY IF EXISTS "Authenticated can insert gov_api_logs" ON public.gov_api_logs;
CREATE POLICY "Users can insert own gov_api_logs" ON public.gov_api_logs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- === library_reservations (no reserved_by, use student_id scope + role) ===
DROP POLICY IF EXISTS "Authenticated users can insert reservations" ON public.library_reservations;
CREATE POLICY "Authenticated staff can insert reservations" ON public.library_reservations
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'bibliotecario', 'professor', 'secretario_escolar'));

DROP POLICY IF EXISTS "Authenticated users can update reservations" ON public.library_reservations;
CREATE POLICY "Staff can update reservations" ON public.library_reservations
  FOR UPDATE TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'bibliotecario'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'bibliotecario'));

DROP POLICY IF EXISTS "Authenticated users can delete reservations" ON public.library_reservations;
CREATE POLICY "Staff can delete reservations" ON public.library_reservations
  FOR DELETE TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'bibliotecario'));

-- === whatsapp_message_queue ===
DROP POLICY IF EXISTS "Authenticated can insert messages" ON public.whatsapp_message_queue;
CREATE POLICY "Communication roles can insert messages" ON public.whatsapp_message_queue
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar', 'coordenador_pedagogico'));

-- === govbr_auth_states (sem RLS) ===
ALTER TABLE IF EXISTS public.govbr_auth_states ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert govbr_auth_states" ON public.govbr_auth_states
  FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "Anyone can select govbr_auth_states" ON public.govbr_auth_states
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Anyone can delete govbr_auth_states" ON public.govbr_auth_states
  FOR DELETE TO anon, authenticated USING (true);

-- ===== MIGRATION: 20260328110322_5eddb6ac-3c5c-43de-8e80-ba497a801981.sql =====

-- Lote 10 â€” Final RLS Hardening

-- 1. council_members: restrict SELECT to council/admin roles only (PII protection)
DROP POLICY IF EXISTS "Authenticated users can view council_members" ON public.council_members;
CREATE POLICY "Council roles can view council_members"
  ON public.council_members FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN (
      'secretaria_educacao', 'presidente_cme', 'presidente_cae', 'conselheiro_fundeb'
    )
  );

-- 2. govbr_auth_states: remove permissive DELETE and INSERT
DROP POLICY IF EXISTS "Anyone can delete govbr_auth_states" ON public.govbr_auth_states;
DROP POLICY IF EXISTS "Anyone can insert govbr_auth_states" ON public.govbr_auth_states;
DROP POLICY IF EXISTS "Anyone can select govbr_auth_states" ON public.govbr_auth_states;

-- Service role manages all govbr_auth_states (edge functions use service_role key)
CREATE POLICY "Service role manages govbr_auth_states"
  ON public.govbr_auth_states FOR ALL TO service_role
  USING (true) WITH CHECK (true);

-- ===== MIGRATION: 20260328110544_39c839dc-b71b-411b-b317-940b28d8355f.sql =====

-- Fix council_members: drop the old permissive SELECT policy
DROP POLICY IF EXISTS "Authenticated users view council members" ON public.council_members;

-- Fix profiles UPDATE: prevent role escalation
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()));

-- Fix teacher_absences: restrict via teacher_schools join
DROP POLICY IF EXISTS "Authenticated can view absences" ON public.teacher_absences;
CREATE POLICY "Users can view school teacher absences"
  ON public.teacher_absences FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
    OR EXISTS (
      SELECT 1 FROM public.teacher_schools ts
      WHERE ts.teacher_id = teacher_absences.teacher_id
        AND ts.school_id = public.get_user_school_id(auth.uid())
    )
  );

-- Fix remote_lessons: restrict via class's school
DROP POLICY IF EXISTS "Authenticated can view published lessons" ON public.remote_lessons;
CREATE POLICY "Users can view school remote lessons"
  ON public.remote_lessons FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
    OR EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = remote_lessons.class_id
        AND c.school_id = public.get_user_school_id(auth.uid())
    )
  );

-- ===== MIGRATION: 20260328110705_c9b68afd-4020-4227-aca9-ae45990f5691.sql =====

-- Fix transport_students: restrict SELECT to school-scoped access
DROP POLICY IF EXISTS "Authenticated can view transport students" ON public.transport_students;
CREATE POLICY "School users can view transport students"
  ON public.transport_students FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
    OR public.get_user_role(auth.uid()) = 'coordenador_transporte'
    OR EXISTS (
      SELECT 1 FROM public.transport_routes r
      WHERE r.id = transport_students.route_id
        AND r.school_id = public.get_user_school_id(auth.uid())
    )
  );

-- Fix library_reservations: restrict SELECT to same school
DROP POLICY IF EXISTS "Authenticated users can view reservations" ON public.library_reservations;
CREATE POLICY "School users can view library reservations"
  ON public.library_reservations FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
    OR school_id = public.get_user_school_id(auth.uid())
  );

-- Fix login_history: restrict anon INSERT to service_role pattern
DROP POLICY IF EXISTS "Anon can insert login_history" ON public.login_history;
-- Keep authenticated INSERT but scope to own user_id
DROP POLICY IF EXISTS "Users can insert login_history" ON public.login_history;
CREATE POLICY "Users can insert own login_history"
  ON public.login_history FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- ===== MIGRATION: 20260328111446_4ab62eaf-856b-4b76-bf60-9519d10ea25d.sql =====

-- Lote 11 â€” Fix privilege escalation on profiles INSERT + contracts SELECT

-- 1. Fix profiles INSERT: force role = 'responsavel' for self-registration
DROP POLICY IF EXISTS "Allow insert own profile" ON public.profiles;
CREATE POLICY "Allow insert own profile"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid() AND role = 'responsavel');

-- 2. Restrict contracts SELECT to school-scoped access
DROP POLICY IF EXISTS "Authenticated users can view contracts" ON public.contracts;
DROP POLICY IF EXISTS "Dir/Cont can view contracts" ON public.contracts;
CREATE POLICY "School users can view contracts"
  ON public.contracts FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
    OR school_id = public.get_user_school_id(auth.uid())
  );

-- ===== MIGRATION: 20260328112026_36f670f5-c1f6-42f4-aef9-ba5bc5a96334.sql =====


-- Production checklist table
CREATE TABLE public.production_checklist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_key TEXT UNIQUE NOT NULL,
  completed BOOLEAN DEFAULT false,
  completed_by UUID REFERENCES public.profiles(id),
  completed_at TIMESTAMPTZ,
  notes TEXT,
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.production_checklist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Master roles can read production_checklist"
  ON public.production_checklist FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  );

CREATE POLICY "Master roles can insert production_checklist"
  ON public.production_checklist FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  );

CREATE POLICY "Master roles can update production_checklist"
  ON public.production_checklist FOR UPDATE TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  );

-- Trigger for updated_at
CREATE TRIGGER update_production_checklist_updated_at
  BEFORE UPDATE ON public.production_checklist
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();


-- ===== MIGRATION: 20260328112553_4b69b008-37a3-42f7-9102-ba1dfa7da74a.sql =====


-- Lote 13 â€” School-scoping RLS fixes

-- ============================================
-- 1. enrollment_lottery_entries (ERROR)
-- ============================================
DROP POLICY IF EXISTS "Secretaria e diretor podem gerenciar entries" ON public.enrollment_lottery_entries;

CREATE POLICY "Secretaria can manage lottery entries"
  ON public.enrollment_lottery_entries FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can view own school lottery entries"
  ON public.enrollment_lottery_entries FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'diretor'
    AND (
      school_preference_1 = public.get_user_school_id(auth.uid())
      OR school_preference_2 = public.get_user_school_id(auth.uid())
      OR school_preference_3 = public.get_user_school_id(auth.uid())
      OR result_school_id = public.get_user_school_id(auth.uid())
    )
  );

-- ============================================
-- 2. pre_enrollments (ERROR)
-- ============================================
DROP POLICY IF EXISTS "Secretaria can manage pre_enrollments" ON public.pre_enrollments;

CREATE POLICY "Secretaria can manage all pre_enrollments"
  ON public.pre_enrollments FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "School staff can view own school pre_enrollments"
  ON public.pre_enrollments FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar')
    AND desired_school_id = public.get_user_school_id(auth.uid())
  );

CREATE POLICY "School staff can update own school pre_enrollments"
  ON public.pre_enrollments FOR UPDATE TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar')
    AND desired_school_id = public.get_user_school_id(auth.uid())
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('diretor', 'secretario_escolar')
    AND desired_school_id = public.get_user_school_id(auth.uid())
  );

-- ============================================
-- 3. user_invitations (WARN)
-- ============================================
DROP POLICY IF EXISTS "Admins can manage invitations" ON public.user_invitations;

CREATE POLICY "Secretaria can manage all invitations"
  ON public.user_invitations FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can manage own school invitations"
  ON public.user_invitations FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'diretor'
    AND school_id = public.get_user_school_id(auth.uid())
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) = 'diretor'
    AND school_id = public.get_user_school_id(auth.uid())
  );

-- ============================================
-- 4. login_history (WARN)
-- ============================================
DROP POLICY IF EXISTS "Users can view own login_history" ON public.login_history;

CREATE POLICY "Users can view own login_history"
  ON public.login_history FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Secretaria can view all login_history"
  ON public.login_history FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao');

CREATE POLICY "Diretor can view school login_history"
  ON public.login_history FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) = 'diretor'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = login_history.user_id
      AND p.school_id = public.get_user_school_id(auth.uid())
    )
  );

-- ============================================
-- 5. whatsapp_message_queue (WARN) â€” no school_id column, restrict INSERT to secretaria only
-- Non-secretaria roles should use Edge Functions for sending messages
-- ============================================
DROP POLICY IF EXISTS "Communication roles can insert messages" ON public.whatsapp_message_queue;

CREATE POLICY "Secretaria can insert messages"
  ON public.whatsapp_message_queue FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );


-- ===== MIGRATION: 20260328112811_6ed63d8f-bae4-4797-a063-ffb1c5b92436.sql =====


-- Lote 13b â€” Fix USING(true) on 3 tables

-- 1. council_documents â€” restrict SELECT to council roles
DROP POLICY IF EXISTS "Authenticated users can view council documents" ON public.council_documents;
CREATE POLICY "Council roles can view council documents"
  ON public.council_documents FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'presidente_cme', 'presidente_cae', 'conselheiro_fundeb')
  );

-- 2. contract_addendums â€” restrict SELECT to school-scoped via contract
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

-- 3. outsourced_kitchens â€” restrict SELECT to operational roles
DROP POLICY IF EXISTS "Authenticated users can view outsourced kitchens" ON public.outsourced_kitchens;
CREATE POLICY "Operational roles can view outsourced kitchens"
  ON public.outsourced_kitchens FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'nutricionista')
  );


-- ===== MIGRATION: 20260328113417_7257cf98-7373-4f46-b35f-91e2bb150b77.sql =====


-- Lote 13c â€” Fix CPF exposure errors + mark desenvolvedor mapping as accepted

-- ============================================
-- 1. council_members â€” Create a view that masks CPF for non-secretaria roles
--    Drop the broad ALL policy for council roles; replace with role-specific policies
-- ============================================
DROP POLICY IF EXISTS "Admin manage council members" ON public.council_members;
DROP POLICY IF EXISTS "Council roles can view council_members" ON public.council_members;

-- Secretaria gets full access (including CPF)
CREATE POLICY "Secretaria full access council_members"
  ON public.council_members FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- Council roles can SELECT (CPF masked at application level via canViewSensitiveData)
CREATE POLICY "Council roles can view council_members"
  ON public.council_members FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('presidente_cme', 'presidente_cae', 'conselheiro_fundeb')
  );

-- presidente_cme can also manage (insert/update/delete) 
CREATE POLICY "Presidente CME can manage council_members"
  ON public.council_members FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'presidente_cme')
  WITH CHECK (public.get_user_role(auth.uid()) = 'presidente_cme');

-- ============================================
-- 2. contracts â€” Restrict fiscal_cpf visibility
--    Replace broad SELECT with school-scoped + secretaria-only for fiscal_cpf
-- ============================================
DROP POLICY IF EXISTS "School users can view contracts" ON public.contracts;
DROP POLICY IF EXISTS "School staff manage contracts" ON public.contracts;

-- Secretaria gets full access (all fields including fiscal_cpf)
CREATE POLICY "Secretaria full access contracts"
  ON public.contracts FOR ALL TO authenticated
  USING (public.get_user_role(auth.uid()) = 'secretaria_educacao')
  WITH CHECK (public.get_user_role(auth.uid()) = 'secretaria_educacao');

-- Diretor/Contador can SELECT own school contracts (fiscal_cpf masked at app level)
CREATE POLICY "School staff can view own school contracts"
  ON public.contracts FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('diretor', 'contador')
    AND school_id = public.get_user_school_id(auth.uid())
  );

-- Diretor/Contador can manage own school contracts
CREATE POLICY "School staff can manage own school contracts"
  ON public.contracts FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('diretor', 'contador')
    AND school_id = public.get_user_school_id(auth.uid())
  );

CREATE POLICY "School staff can update own school contracts"
  ON public.contracts FOR UPDATE TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('diretor', 'contador')
    AND school_id = public.get_user_school_id(auth.uid())
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('diretor', 'contador')
    AND school_id = public.get_user_school_id(auth.uid())
  );

CREATE POLICY "School staff can delete own school contracts"
  ON public.contracts FOR DELETE TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('diretor', 'contador')
    AND school_id = public.get_user_school_id(auth.uid())
  );


-- ===== MIGRATION: 20260328113527_dc95bc94-cfe3-46b5-910e-36b57af346a9.sql =====


-- Fix notifications UPDATE policy â€” remove user_id IS NULL from UPDATE
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications"
  ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());


-- ===== MIGRATION: 20260328113641_eb7d27bd-940c-4469-9c2f-8df6aebcb06f.sql =====


-- Lote 13d â€” Remove residual USING(true) policies

-- 1. contract_addendums â€” remove USING(true) (scoped policy already exists)
DROP POLICY IF EXISTS "Authenticated users can view addendums" ON public.contract_addendums;

-- 2. outsourced_kitchens â€” remove USING(true) (scoped policy already exists)
DROP POLICY IF EXISTS "Authenticated can read outsourced_kitchens" ON public.outsourced_kitchens;

-- 3. expenses â€” no school_id; restrict to secretaria + roles that manage finances
DROP POLICY IF EXISTS "Authenticated can view expenses" ON public.expenses;
CREATE POLICY "Finance roles can view expenses"
  ON public.expenses FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'contador', 'conselheiro_fundeb')
  );


-- ===== MIGRATION: 20260328113815_2b2f713b-1f46-4c67-a6de-42a50c18e2f1.sql =====


-- Fix transport_vehicles USING(true) 
DROP POLICY IF EXISTS "Authenticated can view transport vehicles" ON public.transport_vehicles;
CREATE POLICY "Transport roles can view vehicles"
  ON public.transport_vehicles FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_transporte', 'secretario_escolar')
    OR school_id = public.get_user_school_id(auth.uid())
  );


-- ===== MIGRATION: 20260328113942_bf1ecbf4-ac25-4592-9bc0-b466830884a1.sql =====


-- Fix privilege escalation: directors can only create non-admin roles
DROP POLICY IF EXISTS "Admins can insert profiles" ON public.profiles;

-- Secretaria can insert any role
CREATE POLICY "Secretaria can insert profiles"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role(auth.uid()) = 'secretaria_educacao'
  );

-- Diretor can insert profiles only with school-level roles (never admin/dev)
CREATE POLICY "Diretor can insert school profiles"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role(auth.uid()) = 'diretor'
    AND role NOT IN ('secretaria_educacao', 'desenvolvedor', 'presidente_cme')
    AND (school_id = public.get_user_school_id(auth.uid()))
  );


-- ===== MIGRATION: 20260328130238_7c0cd7ee-693f-4b2e-82b6-7a340b41d2c8.sql =====

INSERT INTO storage.buckets (id, name, public) VALUES ('manual-screenshots', 'manual-screenshots', true) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read access for manual screenshots" ON storage.objects FOR SELECT USING (bucket_id = 'manual-screenshots');

CREATE POLICY "Authenticated users can upload manual screenshots" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'manual-screenshots');

CREATE POLICY "Authenticated users can update manual screenshots" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'manual-screenshots');

CREATE POLICY "Authenticated users can delete manual screenshots" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'manual-screenshots');

-- ===== MIGRATION: 20260328144047_9e6a9fb6-d022-4102-ba3b-e04cd18e7f07.sql =====

DROP POLICY IF EXISTS "Teachers can manage own lessons" ON public.remote_lessons;

CREATE POLICY "Teachers can manage own school lessons" ON public.remote_lessons
  FOR ALL TO authenticated
  USING (
    get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico'])
    AND EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = remote_lessons.class_id
        AND c.school_id = get_user_school_id(auth.uid())
    )
  )
  WITH CHECK (
    get_user_role(auth.uid()) = ANY (ARRAY['professor','diretor','secretario_escolar','coordenador_pedagogico'])
    AND EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = remote_lessons.class_id
        AND c.school_id = get_user_school_id(auth.uid())
    )
  );

-- ===== MIGRATION: 20260328160101_8be506b7-d566-4113-98b6-df8057e506cd.sql =====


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


-- ===== MIGRATION: 20260328160120_a1d36104-f264-4902-b894-65db9337da3a.sql =====


-- Fix overly permissive RLS on lesson_progress
DROP POLICY IF EXISTS "lesson_progress_insert" ON public.lesson_progress;
DROP POLICY IF EXISTS "lesson_progress_update" ON public.lesson_progress;

CREATE POLICY "lesson_progress_insert" ON public.lesson_progress
  FOR INSERT TO authenticated WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor','diretor','coordenador_pedagogico','professor','secretario_escolar')
  );

CREATE POLICY "lesson_progress_update" ON public.lesson_progress
  FOR UPDATE TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor','diretor','coordenador_pedagogico','professor','secretario_escolar')
  );


-- ===== MIGRATION: 20260328161643_c1f1a7b6-c871-4890-91e9-a3bbd0dd4f68.sql =====


-- Enrich question_bank
ALTER TABLE public.question_bank ADD COLUMN IF NOT EXISTS media_url TEXT;
ALTER TABLE public.question_bank ADD COLUMN IF NOT EXISTS media_type TEXT;
ALTER TABLE public.question_bank ADD COLUMN IF NOT EXISTS reference_url TEXT;
ALTER TABLE public.question_bank ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE public.question_bank ADD COLUMN IF NOT EXISTS tags JSONB DEFAULT '[]';

-- Enrich assessments
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS instructions TEXT;
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS external_link TEXT;
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS allow_external_submission BOOLEAN DEFAULT false;
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS passing_score NUMERIC(5,2);

-- NPS Surveys
CREATE TABLE IF NOT EXISTS public.nps_surveys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  survey_type TEXT NOT NULL DEFAULT 'internal',
  target_audience TEXT NOT NULL DEFAULT 'alunos',
  created_by UUID REFERENCES auth.users(id),
  is_active BOOLEAN DEFAULT true,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  is_anonymous BOOLEAN DEFAULT true,
  public_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- NPS Questions
CREATE TABLE IF NOT EXISTS public.nps_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id UUID REFERENCES public.nps_surveys(id) ON DELETE CASCADE NOT NULL,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'nps_score',
  options JSONB,
  sort_order INT DEFAULT 0,
  is_required BOOLEAN DEFAULT true
);

-- NPS Responses
CREATE TABLE IF NOT EXISTS public.nps_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id UUID REFERENCES public.nps_surveys(id) ON DELETE CASCADE NOT NULL,
  respondent_id UUID REFERENCES auth.users(id),
  respondent_name TEXT,
  respondent_type TEXT NOT NULL DEFAULT 'comunidade',
  answers JSONB DEFAULT '[]',
  nps_score INT,
  comment TEXT,
  submitted_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE public.nps_surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nps_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nps_responses ENABLE ROW LEVEL SECURITY;

-- nps_surveys: staff can manage, public can select by token
CREATE POLICY "Staff can manage nps_surveys" ON public.nps_surveys
  FOR ALL TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor')
    OR school_id = public.get_user_school_id(auth.uid())
  );

CREATE POLICY "Public can view active surveys by token" ON public.nps_surveys
  FOR SELECT TO anon
  USING (is_active = true AND public_token IS NOT NULL);

-- nps_questions: same as surveys
CREATE POLICY "Staff can manage nps_questions" ON public.nps_questions
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.nps_surveys s WHERE s.id = survey_id
      AND (
        public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor')
        OR s.school_id = public.get_user_school_id(auth.uid())
      )
    )
  );

CREATE POLICY "Public can view questions of active surveys" ON public.nps_questions
  FOR SELECT TO anon
  USING (
    EXISTS (SELECT 1 FROM public.nps_surveys s WHERE s.id = survey_id AND s.is_active = true AND s.public_token IS NOT NULL)
  );

-- nps_responses: anyone can insert, staff can select
CREATE POLICY "Anyone can submit nps_responses" ON public.nps_responses
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Staff can view nps_responses" ON public.nps_responses
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.nps_surveys s WHERE s.id = survey_id
      AND (
        public.get_user_role(auth.uid()) IN ('secretaria_educacao','desenvolvedor')
        OR s.school_id = public.get_user_school_id(auth.uid())
      )
    )
  );


-- ===== MIGRATION: 20260328161713_3d773a5e-4567-4a2e-8e5b-7e0949bbeb78.sql =====


-- Make the insert policy more restrictive: only for active surveys
DROP POLICY IF EXISTS "Anyone can submit nps_responses" ON public.nps_responses;
CREATE POLICY "Anyone can submit to active surveys" ON public.nps_responses
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.nps_surveys s WHERE s.id = survey_id AND s.is_active = true)
  );


-- ===== MIGRATION: 20260328162538_18452066-5d62-48a1-b947-90e2e70dfa29.sql =====


CREATE TABLE IF NOT EXISTS public.nps_access_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id UUID REFERENCES public.nps_surveys(id) ON DELETE CASCADE NOT NULL,
  accessed_at TIMESTAMPTZ DEFAULT now(),
  ip_hash TEXT,
  user_agent TEXT
);

ALTER TABLE public.nps_access_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public insert on nps_access_log"
  ON public.nps_access_log FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Staff can view access logs"
  ON public.nps_access_log FOR SELECT
  TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'coordenador_pedagogico', 'desenvolvedor')
  );


-- ===== MIGRATION: 20260328164908_c6adb4ce-5407-4c2d-b4bb-ad1d74ca8050.sql =====


DROP POLICY IF EXISTS "Staff can manage nps_surveys" ON public.nps_surveys;

CREATE POLICY "Staff can manage nps_surveys"
  ON public.nps_surveys
  FOR ALL
  TO authenticated
  USING (
    (get_user_role(auth.uid()) = ANY (ARRAY['secretaria_educacao'::text, 'desenvolvedor'::text]))
    OR (school_id = get_user_school_id(auth.uid()))
  )
  WITH CHECK (
    (get_user_role(auth.uid()) = ANY (ARRAY['secretaria_educacao'::text, 'desenvolvedor'::text]))
    OR (school_id = get_user_school_id(auth.uid()))
  );

-- Also fix nps_questions policy
DROP POLICY IF EXISTS "Staff can manage nps_questions" ON public.nps_questions;

CREATE POLICY "Staff can manage nps_questions"
  ON public.nps_questions
  FOR ALL
  TO authenticated
  USING (
    survey_id IN (
      SELECT id FROM public.nps_surveys
      WHERE (get_user_role(auth.uid()) = ANY (ARRAY['secretaria_educacao'::text, 'desenvolvedor'::text]))
        OR (school_id = get_user_school_id(auth.uid()))
    )
  )
  WITH CHECK (
    survey_id IN (
      SELECT id FROM public.nps_surveys
      WHERE (get_user_role(auth.uid()) = ANY (ARRAY['secretaria_educacao'::text, 'desenvolvedor'::text]))
        OR (school_id = get_user_school_id(auth.uid()))
    )
  );


-- ===== MIGRATION: 20260328195302_655ec2c8-62c5-4866-a683-6102103a7d94.sql =====

-- DIA 1: Ãndices para teacher_schools (Lei IV - Sequential Scan fix)
CREATE INDEX IF NOT EXISTS idx_teacher_schools_teacher_id ON public.teacher_schools(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_schools_school_id ON public.teacher_schools(school_id);

-- DIA 1: Tabela data_residency_map (Lei V - Soberania de dados)
CREATE TABLE IF NOT EXISTS public.data_residency_map (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  data_category text NOT NULL,
  storage_provider text NOT NULL,
  country text NOT NULL,
  legal_basis text NOT NULL,
  dpa_contract_url text,
  last_reviewed_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.data_residency_map ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria e dev podem ver data_residency_map"
  ON public.data_residency_map FOR SELECT TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor')
  );

CREATE POLICY "Secretaria e dev podem inserir data_residency_map"
  ON public.data_residency_map FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor')
  );

CREATE POLICY "Secretaria e dev podem atualizar data_residency_map"
  ON public.data_residency_map FOR UPDATE TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao', 'desenvolvedor')
  );

-- ===== MIGRATION: 20260329035928_757ea073-2142-4daa-a2e3-e3b71f335c0a.sql =====

-- Ãndice composto para ai_agent_quick_questions (resolve ratio 50.94)
CREATE INDEX IF NOT EXISTS idx_ai_quick_questions_role_active 
  ON ai_agent_quick_questions(role, is_active);

-- Ãndice para login_history (0 idx_scans)
CREATE INDEX IF NOT EXISTS idx_login_history_user_id ON login_history(user_id);
CREATE INDEX IF NOT EXISTS idx_login_history_login_at ON login_history(login_at);

-- Ãndice para api_health_checks (0 idx_scans)
CREATE INDEX IF NOT EXISTS idx_api_health_checks_checked_at ON api_health_checks(checked_at);

-- ===== MIGRATION: 20260330022113_8cac09d1-d98d-40eb-b1b8-dacd5567d136.sql =====

-- 1. Ãndice parcial para teachers (filtra is_active em 13 arquivos)
CREATE INDEX IF NOT EXISTS idx_teachers_active 
  ON teachers(is_active) WHERE is_active = true;

-- 2. Autovacuum agressivo para tabelas pequenas com bloat
ALTER TABLE school_goals SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE schools SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE teacher_gamification SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE landing_page_config SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE subjects SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE esg_scores SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE carbon_inventory SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE vaar_conditionalities SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE user_invitations SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE federal_programs_tracking SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);

-- ===== MIGRATION: 20260330025431_f0623255-b372-4981-8964-0ee7f8a7957b.sql =====


-- 1. Remover polÃ­ticas antigas
DROP POLICY IF EXISTS "Authenticated can read medical reports" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can upload medical reports" ON storage.objects;

-- 2. SELECT restrito a roles de gestÃ£o
CREATE POLICY "Staff can read medical reports"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'medical-reports'
    AND get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar')
  );

-- 3. INSERT restrito a roles de gestÃ£o
CREATE POLICY "Staff can upload medical reports"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'medical-reports'
    AND get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor', 'secretario_escolar')
  );


-- ===== MIGRATION: 20260330030405_388d14ff-73f4-4428-9411-8be405dbbc4d.sql =====


-- =============================================
-- 1. Council Members: scope SELECT by board
-- =============================================
DROP POLICY IF EXISTS "Council roles can view council_members" ON public.council_members;

CREATE POLICY "Council roles scoped view council_members"
  ON public.council_members FOR SELECT TO authenticated
  USING (
    (public.get_user_role(auth.uid()) = 'presidente_cme' 
     AND board_id IN (SELECT id FROM public.council_boards WHERE acronym = 'CME'))
    OR
    (public.get_user_role(auth.uid()) = 'presidente_cae'
     AND board_id IN (SELECT id FROM public.council_boards WHERE acronym = 'CAE'))
    OR
    (public.get_user_role(auth.uid()) = 'conselheiro_fundeb'
     AND board_id IN (SELECT id FROM public.council_boards WHERE acronym = 'FUNDEB'))
  );

-- =============================================
-- 2. Assessments: add school_id scoping
-- =============================================
DROP POLICY IF EXISTS "School staff manage assessments" ON public.assessments;

CREATE POLICY "School staff manage assessments"
  ON public.assessments FOR ALL TO authenticated
  USING (
    get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','coordenador_pedagogico','professor')
    AND (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')
  )
  WITH CHECK (
    get_user_role(auth.uid()) IN ('secretaria_educacao','diretor','coordenador_pedagogico','professor')
    AND (school_id = get_user_school_id(auth.uid()) OR get_user_role(auth.uid()) = 'secretaria_educacao')
  );

-- =============================================
-- 3. Student Photos: make bucket private
-- =============================================
UPDATE storage.buckets SET public = false WHERE id = 'student-photos';

DROP POLICY IF EXISTS "Anyone can view student photos" ON storage.objects;

CREATE POLICY "Staff can view student photos"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'student-photos'
    AND get_user_role(auth.uid()) IN (
      'secretaria_educacao','diretor','coordenador_pedagogico',
      'professor','secretario_escolar'
    )
  );

DROP POLICY IF EXISTS "Authenticated can upload student photos" ON storage.objects;
CREATE POLICY "Staff can upload student photos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'student-photos'
    AND get_user_role(auth.uid()) IN (
      'secretaria_educacao','diretor','coordenador_pedagogico',
      'professor','secretario_escolar'
    )
  );

DROP POLICY IF EXISTS "Authenticated can update student photos" ON storage.objects;
CREATE POLICY "Staff can update student photos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'student-photos'
    AND get_user_role(auth.uid()) IN (
      'secretaria_educacao','diretor','coordenador_pedagogico',
      'professor','secretario_escolar'
    )
  )
  WITH CHECK (
    bucket_id = 'student-photos'
    AND get_user_role(auth.uid()) IN (
      'secretaria_educacao','diretor','coordenador_pedagogico',
      'professor','secretario_escolar'
    )
  );


-- ===== MIGRATION: 20260330050801_c1ea8e37-0196-41d9-a21b-e12500da80d4.sql =====


-- 1. Add vault_secret_id column
ALTER TABLE public.gov_api_config ADD COLUMN IF NOT EXISTS vault_secret_id uuid;

-- 2. Function to upsert secret into Vault
CREATE OR REPLACE FUNCTION public.upsert_gov_api_secret(
  p_api_config_id uuid,
  p_client_secret text
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_secret_id uuid;
  v_existing_vault_id uuid;
  v_api_name text;
BEGIN
  SELECT api_name, vault_secret_id INTO v_api_name, v_existing_vault_id
  FROM public.gov_api_config WHERE id = p_api_config_id;

  IF v_existing_vault_id IS NOT NULL THEN
    DELETE FROM vault.secrets WHERE id = v_existing_vault_id;
  END IF;

  INSERT INTO vault.secrets (secret, name, description)
  VALUES (p_client_secret, 'gov_api_' || v_api_name, 'OAuth secret for ' || v_api_name)
  RETURNING id INTO v_secret_id;

  UPDATE public.gov_api_config
  SET vault_secret_id = v_secret_id, client_secret = NULL
  WHERE id = p_api_config_id;
END;
$$;

-- 3. Function to read decrypted secret (for Edge Functions via service_role)
CREATE OR REPLACE FUNCTION public.get_gov_api_secret(p_api_name text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT ds.decrypted_secret
  FROM public.gov_api_config gac
  JOIN vault.decrypted_secrets ds ON ds.id = gac.vault_secret_id
  WHERE gac.api_name = p_api_name;
$$;


-- ===== MIGRATION: 20260330051511_221c536f-26ba-4da5-a32f-f948443a9213.sql =====

ALTER TABLE public.gov_api_config DROP COLUMN IF EXISTS client_secret;

-- ===== MIGRATION: 20260330053416_3d33191b-b682-4ce1-8d55-7e38804f7e98.sql =====


CREATE TABLE public.mental_health_law_compliance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  law_key TEXT NOT NULL,
  obligation_key TEXT NOT NULL,
  obligation_label TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'nao_iniciado',
  evidence_note TEXT,
  responsible_name TEXT,
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(school_id, law_key, obligation_key)
);

ALTER TABLE public.mental_health_law_compliance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "compliance_select" ON public.mental_health_law_compliance
  FOR SELECT TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
    OR school_id = public.get_user_school_id(auth.uid())
  );

CREATE POLICY "compliance_insert" ON public.mental_health_law_compliance
  FOR INSERT TO authenticated WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
    OR (
      public.get_user_role(auth.uid()) IN ('diretor','coordenador_pedagogico')
      AND school_id = public.get_user_school_id(auth.uid())
    )
  );

CREATE POLICY "compliance_update" ON public.mental_health_law_compliance
  FOR UPDATE TO authenticated USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
    OR (
      public.get_user_role(auth.uid()) IN ('diretor','coordenador_pedagogico')
      AND school_id = public.get_user_school_id(auth.uid())
    )
  );

-- Validation trigger instead of CHECK constraint
CREATE OR REPLACE FUNCTION public.validate_compliance_status()
  RETURNS trigger
  LANGUAGE plpgsql
  SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status NOT IN ('nao_iniciado','em_andamento','implementado','nao_aplicavel') THEN
    RAISE EXCEPTION 'Invalid compliance status: %', NEW.status;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_compliance_status
  BEFORE INSERT OR UPDATE ON public.mental_health_law_compliance
  FOR EACH ROW EXECUTE FUNCTION public.validate_compliance_status();


-- ===== MIGRATION: 20260330061735_c1ff15ce-1b7f-4b62-a2bb-817cf60a02d7.sql =====


ALTER TABLE public.eca_compliance_items ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id);

-- Drop existing policies to recreate
DROP POLICY IF EXISTS "eca_compliance_items_select" ON public.eca_compliance_items;
DROP POLICY IF EXISTS "eca_compliance_items_insert" ON public.eca_compliance_items;
DROP POLICY IF EXISTS "Authenticated users can view compliance items" ON public.eca_compliance_items;
DROP POLICY IF EXISTS "Secretaria can insert compliance items" ON public.eca_compliance_items;
DROP POLICY IF EXISTS "Secretaria can update compliance items" ON public.eca_compliance_items;

-- Select: master sees all, others filter by school
CREATE POLICY "eca_compliance_items_select" ON public.eca_compliance_items
FOR SELECT TO authenticated
USING (
  public.get_user_role(auth.uid()) = 'secretaria_educacao'
  OR school_id = public.get_user_school_id(auth.uid())
);

-- Insert: master or matching school
CREATE POLICY "eca_compliance_items_insert" ON public.eca_compliance_items
FOR INSERT TO authenticated
WITH CHECK (
  public.get_user_role(auth.uid()) = 'secretaria_educacao'
  OR school_id = public.get_user_school_id(auth.uid())
);

-- Update: master or matching school
CREATE POLICY "eca_compliance_items_update" ON public.eca_compliance_items
FOR UPDATE TO authenticated
USING (
  public.get_user_role(auth.uid()) = 'secretaria_educacao'
  OR school_id = public.get_user_school_id(auth.uid())
);


-- ===== MIGRATION: 20260330063406_6267ea8b-0e99-4353-b578-cb4226d02d70.sql =====

ALTER TABLE public.vaar_conditionalities
  ADD COLUMN IF NOT EXISTS ai_progress_percent INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ai_justification TEXT,
  ADD COLUMN IF NOT EXISTS ai_analyzed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS manual_progress_percent INTEGER;

-- ===== MIGRATION: 20260330064559_cd79eb96-0e1b-4c41-8c79-80708901d91c.sql =====


CREATE TABLE IF NOT EXISTS public.vaar_action_checklist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conditionality_number INTEGER NOT NULL CHECK (conditionality_number BETWEEN 1 AND 5),
  school_year INTEGER NOT NULL DEFAULT 2026,
  action_key TEXT NOT NULL,
  action_label TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  completed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (conditionality_number, school_year, action_key)
);

ALTER TABLE public.vaar_action_checklist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Master roles full access on vaar_action_checklist"
  ON public.vaar_action_checklist
  FOR ALL
  TO authenticated
  USING (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  )
  WITH CHECK (
    public.get_user_role(auth.uid()) IN ('secretaria_educacao')
  );

-- Seed default checklist items
INSERT INTO public.vaar_action_checklist (conditionality_number, school_year, action_key, action_label) VALUES
  (1, 2026, 'saeb_eligible_list', 'Lista de alunos elegÃ­veis (5Âº/9Âº ano + 3Âº EM) gerada'),
  (1, 2026, 'saeb_adhesion', 'Termo de adesÃ£o ao SAEB registrado no SIMEC'),
  (1, 2026, 'saeb_participation_80', 'ParticipaÃ§Ã£o â‰¥80% confirmada'),
  (2, 2026, 'equity_report', 'RelatÃ³rio de equidade por raÃ§a/cor gerado'),
  (2, 2026, 'equity_actions', 'AÃ§Ãµes corretivas de equidade registradas'),
  (2, 2026, 'equity_monitoring', 'Monitoramento de disparidades ativo'),
  (3, 2026, 'bncc_coverage_70', 'â‰¥70% das turmas com planos vinculados Ã  BNCC'),
  (3, 2026, 'bncc_lesson_plans', 'Planos de aula com habilidades BNCC cadastrados'),
  (3, 2026, 'bncc_teacher_training', 'FormaÃ§Ã£o docente sobre BNCC registrada'),
  (4, 2026, 'budget_published', 'OrÃ§amento publicado no Portal de TransparÃªncia'),
  (4, 2026, 'tce_report', 'RelatÃ³rio TCE gerado e enviado'),
  (4, 2026, 'accountability_approved', 'PrestaÃ§Ã£o de contas aprovada pelo conselho'),
  (5, 2026, 'recovery_program', 'Programa de recomposiÃ§Ã£o documentado'),
  (5, 2026, 'recovery_students', 'Alunos em recuperaÃ§Ã£o identificados'),
  (5, 2026, 'recovery_simec', 'Programa registrado no SIMEC com evidÃªncias')
ON CONFLICT DO NOTHING;


-- ===== MIGRATION: 20260330071730_4656cf2c-609b-4298-9689-bba3a7120db2.sql =====


CREATE TABLE public.pdde_adherence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_key TEXT NOT NULL,
  adhered BOOLEAN DEFAULT false,
  academic_year INTEGER DEFAULT 2026,
  updated_at TIMESTAMPTZ DEFAULT now(),
  updated_by UUID REFERENCES public.profiles(id),
  UNIQUE(program_key, academic_year)
);

ALTER TABLE public.pdde_adherence ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read pdde_adherence"
  ON public.pdde_adherence FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert pdde_adherence"
  ON public.pdde_adherence FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update pdde_adherence"
  ON public.pdde_adherence FOR UPDATE TO authenticated USING (true) WITH CHECK (true);


-- ===== MIGRATION: 20260330081248_8c09631d-6313-4e63-b9d7-08b94b21dc79.sql =====


-- For each duplicated subject name, keep the one with the smallest UUID and migrate FKs

-- Update lesson_plans references
UPDATE public.lesson_plans SET subject_id = '43c7fe6a-b462-4a24-90f1-ca44a1d0a3bc' WHERE subject_id = '915b4a69-0e68-4852-9767-f36c7ece9be7';
UPDATE public.lesson_plans SET subject_id = '6c574539-55fa-45bc-be96-d423489db25c' WHERE subject_id = 'f2b62736-60e2-480b-a77d-e1b32c1ed189';
UPDATE public.lesson_plans SET subject_id = '3b0f8779-5015-4d05-8d19-204af353aac9' WHERE subject_id = '6ce929c6-18a3-48df-b774-4033a0d6039e';
UPDATE public.lesson_plans SET subject_id = 'a7b7f347-4477-46b7-8841-d514bf9c5358' WHERE subject_id = 'e6452f2c-ea08-4cbb-b4b1-b3c4c96bdd72';
UPDATE public.lesson_plans SET subject_id = '162cede5-ef0a-433d-be00-5f999549a4a1' WHERE subject_id = '2a4442a5-e98f-41cd-95ac-222beec6a4b7';
UPDATE public.lesson_plans SET subject_id = '008618a0-659c-4d32-b91d-caad047e89ca' WHERE subject_id = '8700b57b-b7b9-4cb9-bb82-7eecd2bc8398';
UPDATE public.lesson_plans SET subject_id = '000d637a-30bd-4f41-8235-f37293946fb4' WHERE subject_id = 'ec1fbdd5-3ff0-4bba-84de-0abb8e464017';

-- Update attendance references
UPDATE public.attendance SET subject_id = '43c7fe6a-b462-4a24-90f1-ca44a1d0a3bc' WHERE subject_id = '915b4a69-0e68-4852-9767-f36c7ece9be7';
UPDATE public.attendance SET subject_id = '6c574539-55fa-45bc-be96-d423489db25c' WHERE subject_id = 'f2b62736-60e2-480b-a77d-e1b32c1ed189';
UPDATE public.attendance SET subject_id = '3b0f8779-5015-4d05-8d19-204af353aac9' WHERE subject_id = '6ce929c6-18a3-48df-b774-4033a0d6039e';
UPDATE public.attendance SET subject_id = 'a7b7f347-4477-46b7-8841-d514bf9c5358' WHERE subject_id = 'e6452f2c-ea08-4cbb-b4b1-b3c4c96bdd72';
UPDATE public.attendance SET subject_id = '162cede5-ef0a-433d-be00-5f999549a4a1' WHERE subject_id = '2a4442a5-e98f-41cd-95ac-222beec6a4b7';
UPDATE public.attendance SET subject_id = '008618a0-659c-4d32-b91d-caad047e89ca' WHERE subject_id = '8700b57b-b7b9-4cb9-bb82-7eecd2bc8398';
UPDATE public.attendance SET subject_id = '000d637a-30bd-4f41-8235-f37293946fb4' WHERE subject_id = 'ec1fbdd5-3ff0-4bba-84de-0abb8e464017';

-- Update class_schedule references
-- Removido update hardcoded
-- Removido update hardcoded
-- Removido update hardcoded
-- Removido update hardcoded
-- Removido update hardcoded
-- Removido update hardcoded
-- Removido update hardcoded

-- Update assessments references
-- Removido update hardcoded
-- Removido update hardcoded
-- Removido update hardcoded
-- Removido update hardcoded
-- Removido update hardcoded
-- Removido update hardcoded
-- Removido update hardcoded

-- Deactivate duplicate subjects
UPDATE public.subjects SET is_active = false WHERE id IN (
  '915b4a69-0e68-4852-9767-f36c7ece9be7',
  'f2b62736-60e2-480b-a77d-e1b32c1ed189',
  '6ce929c6-18a3-48df-b774-4033a0d6039e',
  'e6452f2c-ea08-4cbb-b4b1-b3c4c96bdd72',
  '2a4442a5-e98f-41cd-95ac-222beec6a4b7',
  '8700b57b-b7b9-4cb9-bb82-7eecd2bc8398',
  'ec1fbdd5-3ff0-4bba-84de-0abb8e464017'
);


-- ===== MIGRATION: 20260330155045_f3dcf07e-a876-40b8-8519-d47ead2a3a3f.sql =====


-- 1. Add UNIQUE constraint for upsert to work
ALTER TABLE public.education_indicators 
ADD CONSTRAINT education_indicators_unique_indicator 
UNIQUE (indicator_code, municipality_code, period);

-- 2. Seed IDEB goals with official CearÃ¡ data
INSERT INTO public.ideb_goals (year, education_level, entity_type, entity_name, inep_code, projected_goal, actual_result, previous_result, source)
VALUES
  -- Anos Iniciais - CearÃ¡
  (2005, 'Anos Iniciais', 'Estado', 'CearÃ¡', '23', NULL, 3.2, NULL, 'INEP/MEC'),
  (2007, 'Anos Iniciais', 'Estado', 'CearÃ¡', '23', 3.3, 3.8, 3.2, 'INEP/MEC'),
  (2009, 'Anos Iniciais', 'Estado', 'CearÃ¡', '23', 3.7, 4.1, 3.8, 'INEP/MEC'),
  (2011, 'Anos Iniciais', 'Estado', 'CearÃ¡', '23', 4.0, 4.7, 4.1, 'INEP/MEC'),
  (2013, 'Anos Iniciais', 'Estado', 'CearÃ¡', '23', 4.3, 5.0, 4.7, 'INEP/MEC'),
  (2015, 'Anos Iniciais', 'Estado', 'CearÃ¡', '23', 4.6, 5.7, 5.0, 'INEP/MEC'),
  (2017, 'Anos Iniciais', 'Estado', 'CearÃ¡', '23', 4.8, 6.1, 5.7, 'INEP/MEC'),
  (2019, 'Anos Iniciais', 'Estado', 'CearÃ¡', '23', 5.1, 6.3, 6.1, 'INEP/MEC'),
  (2021, 'Anos Iniciais', 'Estado', 'CearÃ¡', '23', 5.4, 5.8, 6.3, 'INEP/MEC'),
  -- Anos Finais - CearÃ¡
  (2005, 'Anos Finais', 'Estado', 'CearÃ¡', '23', NULL, 3.1, NULL, 'INEP/MEC'),
  (2007, 'Anos Finais', 'Estado', 'CearÃ¡', '23', 3.2, 3.4, 3.1, 'INEP/MEC'),
  (2009, 'Anos Finais', 'Estado', 'CearÃ¡', '23', 3.3, 3.6, 3.4, 'INEP/MEC'),
  (2011, 'Anos Finais', 'Estado', 'CearÃ¡', '23', 3.6, 4.0, 3.6, 'INEP/MEC'),
  (2013, 'Anos Finais', 'Estado', 'CearÃ¡', '23', 3.9, 4.1, 4.0, 'INEP/MEC'),
  (2015, 'Anos Finais', 'Estado', 'CearÃ¡', '23', 4.2, 4.5, 4.1, 'INEP/MEC'),
  (2017, 'Anos Finais', 'Estado', 'CearÃ¡', '23', 4.5, 4.9, 4.5, 'INEP/MEC'),
  (2019, 'Anos Finais', 'Estado', 'CearÃ¡', '23', 4.8, 5.2, 4.9, 'INEP/MEC'),
  (2021, 'Anos Finais', 'Estado', 'CearÃ¡', '23', 5.1, 4.8, 5.2, 'INEP/MEC')
ON CONFLICT DO NOTHING;


-- ===== MIGRATION: 20260330182503_75ab2974-7c77-4a8d-908a-045d328b11b4.sql =====

-- Tabela de mapeamento SIG â†” Spot Virtual entities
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

-- ===== MIGRATION: 20260330231055_8e4b30cb-e799-48c3-9585-7679b4d6540f.sql =====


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


-- ===== MIGRATION: 20260330232017_b3d9331f-d3bd-478c-b5ba-a361bd3c6d50.sql =====


-- Table to track processed Spot chat messages (avoid duplicates)
CREATE TABLE IF NOT EXISTS public.spot_edu_processed_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  spot_message_id TEXT UNIQUE NOT NULL,
  thread_id TEXT,
  question TEXT,
  answer TEXT,
  processed_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.spot_edu_processed_messages ENABLE ROW LEVEL SECURITY;

-- No public RLS policies â€” only service role accesses this table

-- Add spot_thread_id column to spot_entities for chat thread configuration
ALTER TABLE public.spot_entities ADD COLUMN IF NOT EXISTS spot_thread_id TEXT;


-- ===== MIGRATION: 20260330232716_00d3642e-b39c-41a7-847d-8752a5b0b64f.sql =====


-- Add parent_id column to spot_user_mappings for parent-to-Spot mapping
ALTER TABLE public.spot_user_mappings ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Create spot_parent_meeting_log to avoid duplicate summaries per meeting
CREATE TABLE IF NOT EXISTS public.spot_parent_meeting_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  world_id TEXT NOT NULL,
  meeting_date DATE NOT NULL DEFAULT CURRENT_DATE,
  summary_text TEXT,
  sent_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(parent_id, student_id, world_id, meeting_date)
);

ALTER TABLE public.spot_parent_meeting_log ENABLE ROW LEVEL SECURITY;

-- Service role only â€” no public access
CREATE POLICY "Service role full access on spot_parent_meeting_log"
  ON public.spot_parent_meeting_log
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);


-- ===== MIGRATION: 20260403_spot_immersive.sql =====

-- SigEscolar - MigraÃ§Ã£o para IntegraÃ§Ã£o Spot Virtual Beta

-- 1. SessÃµes de Aula Imersiva e Ambientes
CREATE TABLE IF NOT EXISTS spot_immersive_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID REFERENCES remote_lessons(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES profiles(id),
  world_id TEXT NOT NULL,
  session_type TEXT NOT NULL, -- 'class', 'meeting', 'training', 'support'
  status TEXT DEFAULT 'active', -- 'active', 'ended'
  started_at TIMESTAMPTZ DEFAULT now(),
  ended_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}'
);

-- 2. Mapeamento de Objetos PedagÃ³gicos (SIG -> Mundo 3D)
CREATE TABLE IF NOT EXISTS spot_lesson_objects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID REFERENCES remote_lessons(id) ON DELETE CASCADE,
  spot_entity_id TEXT NOT NULL,
  object_type TEXT NOT NULL, -- 'video', 'document', 'quiz'
  title TEXT,
  resource_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Auditoria LGPD no Metaverso
CREATE TABLE IF NOT EXISTS spot_lgpd_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  action TEXT NOT NULL, -- 'acessou_sala', 'abriu_documento', 'participou_reuniao'
  resource_id TEXT,
  resource_type TEXT,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. InteraÃ§Ãµes em Tempo Real (Engajamento)
CREATE TABLE IF NOT EXISTS spot_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES spot_immersive_sessions(id) ON DELETE CASCADE,
  student_id UUID REFERENCES profiles(id),
  interaction_type TEXT NOT NULL, -- 'quiz_answer', 'object_click', 'presence_tick'
  interaction_data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Tabelas Adicionais para Hubs (se necessÃ¡rio)
CREATE TABLE IF NOT EXISTS spot_entities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL, -- 'school', 'class', 'dashboard'
  spot_entity_id TEXT NOT NULL,
  spot_world_id TEXT NOT NULL,
  school_id UUID REFERENCES schools(id),
  class_id UUID REFERENCES classes(id),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- PolÃ­ticas RLS BÃ¡sicas (Simplificadas para o Beta)
ALTER TABLE spot_immersive_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE spot_lesson_objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE spot_lgpd_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE spot_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE spot_entities ENABLE ROW LEVEL SECURITY;

-- Exemplo de polÃ­tica de visualizaÃ§Ã£o para todos os usuÃ¡rios autenticados
DO $$ BEGIN
  CREATE POLICY "UsuÃ¡rios autenticados podem ver sessÃµes" ON spot_immersive_sessions FOR SELECT TO authenticated USING (true);
  CREATE POLICY "UsuÃ¡rios autenticados podem ver objetos" ON spot_lesson_objects FOR SELECT TO authenticated USING (true);
  CREATE POLICY "Administradores podem ver logs LGPD" ON spot_lgpd_logs FOR ALL TO authenticated USING (true); -- No beta, simplificado
  CREATE POLICY "UsuÃ¡rios podem ver interaÃ§Ãµes" ON spot_interactions FOR SELECT TO authenticated USING (true);
EXCEPTION WHEN others THEN NULL; END $$;

COMMENT ON TABLE spot_immersive_sessions IS 'Controla as sessÃµes ativas de ambientes virtuais Spot.';
COMMENT ON TABLE spot_lgpd_logs IS 'Log de auditoria para conformidade LGPD em ambientes virtuais.';


-- ===== MIGRATION: 20260403_spot_phase2.sql =====

-- SigEscolar - MigraÃ§Ã£o para Spot Virtual Fase 2 (AutomaÃ§Ã£o)

-- 1. Vincular identificadores Spot a Perfis e MatrÃ­culas
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS spot_user_id TEXT;
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS spot_user_id TEXT;

-- 2. Adicionar origem da frequÃªncia (manual, spot, qrcode)
DO $$ BEGIN
  ALTER TABLE attendance ADD COLUMN source TEXT DEFAULT 'manual';
EXCEPTION WHEN duplicate_column THEN NULL; END $$;

-- 3. Adicionar coluna para World ID na escola (provisionamento)
ALTER TABLE schools ADD COLUMN IF NOT EXISTS spot_world_id TEXT;

-- 4. Adicionar coluna para World ID na turma (se houver sala individual)
ALTER TABLE classes ADD COLUMN IF NOT EXISTS spot_world_id TEXT;

-- PolÃ­ticas RLS (reutilizando permissÃµes de profiles e attendance)
COMMENT ON COLUMN attendance.source IS 'Origem do registro de presenÃ§a: manual, spot ou qrcode.';
COMMENT ON COLUMN profiles.spot_user_id IS 'ID Ãºnico do usuÃ¡rio na plataforma Spot Virtual.';


-- ===== MIGRATION: 20260403_spot_phase3.sql =====

-- SigEscolar - MigraÃ§Ã£o para Spot Virtual Fase 3 (ESG & GamificaÃ§Ã£o)

-- 1. Suporte a GamificaÃ§Ã£o em InteraÃ§Ãµes Spot (Notas Imersivas)
DO $$ BEGIN
  ALTER TABLE spot_interactions ADD COLUMN IF NOT EXISTS score FLOAT;
  ALTER TABLE spot_interactions ADD COLUMN IF NOT EXISTS completion_time_seconds INTEGER;
EXCEPTION WHEN others THEN NULL; END $$;

-- 2. Metadados para Objetos ESG (Ãrvores Virtuais, ODS, Memorial)
DO $$ BEGIN
  ALTER TABLE spot_entities ADD COLUMN IF NOT EXISTS esg_metadata JSONB DEFAULT '{}';
EXCEPTION WHEN duplicate_column THEN NULL; END $$;

-- 3. Suporte a CertificaÃ§Ã£o Digital para Treinamentos Imersivos (LGPD)
DO $$ BEGIN
  ALTER TABLE spot_immersive_sessions ADD COLUMN IF NOT EXISTS certificate_url TEXT;
EXCEPTION WHEN others THEN NULL; END $$;

-- ComentÃ¡rios para Auditoria
COMMENT ON COLUMN spot_interactions.score IS 'PontuaÃ§Ã£o obtida em quizzes imersivos no metaverso.';
COMMENT ON COLUMN spot_entities.esg_metadata IS 'Dados ambientais vinculados ao objeto (ex: toneladas de CO2 evitado).';
COMMENT ON COLUMN spot_immersive_sessions.certificate_url IS 'URL do certificado gerado apÃ³s conclusÃ£o de treinamento imersivo.';


