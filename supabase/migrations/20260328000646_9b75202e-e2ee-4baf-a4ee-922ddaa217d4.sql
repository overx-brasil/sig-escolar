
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

-- Documentos dos Conselhos (atas, resoluções, pareceres)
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
