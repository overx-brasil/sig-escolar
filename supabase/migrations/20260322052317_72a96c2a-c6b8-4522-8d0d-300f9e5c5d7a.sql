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