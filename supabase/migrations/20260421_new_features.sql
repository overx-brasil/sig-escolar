-- Migration para as features do Roadmap: Monitoramento de Professores e Beneficios do Responsavel
-- Teacher Attendance

CREATE TABLE IF NOT EXISTS public.teacher_attendance (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
    attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL CHECK (status IN ('presente', 'falta', 'atestado')),
    medical_certificate_url TEXT,
    check_in_time TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Habilitar RLS
ALTER TABLE public.teacher_attendance ENABLE ROW LEVEL SECURITY;

-- Politicas para teacher_attendance
-- Professores veem o proprio ponto, RH/Secretario veem todos
CREATE POLICY "Professores veem proprio ponto" ON public.teacher_attendance
    FOR SELECT USING (auth.uid() = (SELECT user_id FROM public.teachers WHERE id = teacher_id LIMIT 1));

CREATE POLICY "Professores batem proprio ponto" ON public.teacher_attendance
    FOR INSERT WITH CHECK (auth.uid() = (SELECT user_id FROM public.teachers WHERE id = teacher_id LIMIT 1));

CREATE POLICY "RH e Secretario tem acesso total" ON public.teacher_attendance
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('secretario', 'rh', 'admin', 'desenvolvedor', 'super_admin')
        )
    );

-- Adicionar colunas para capturar os beneficios dos responsaveis (BPC/LOAS, Outros) na tabela de estudantes
ALTER TABLE public.students 
ADD COLUMN IF NOT EXISTS guardian_benefits TEXT[], 
ADD COLUMN IF NOT EXISTS guardian_benefits_description TEXT;

-- Adicionar colunas para investimentos em infraestrutura/recursos na tabela schools
ALTER TABLE public.schools
ADD COLUMN IF NOT EXISTS public_investments_data JSONB DEFAULT '[]'::jsonb;
