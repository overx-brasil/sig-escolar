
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
