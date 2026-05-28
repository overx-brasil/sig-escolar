-- Tabela de vínculo pai-aluno com controle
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

-- Trigger no profiles
CREATE TRIGGER trg_auto_link_parent_students
  AFTER INSERT OR UPDATE OF role, email ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_link_parent_students();