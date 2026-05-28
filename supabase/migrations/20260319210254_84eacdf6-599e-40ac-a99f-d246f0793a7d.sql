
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
  ('Salário Educação', 420000, 310000, 'Federal'),
  ('Recursos Próprios', 280000, 195000, 'Municipal');
