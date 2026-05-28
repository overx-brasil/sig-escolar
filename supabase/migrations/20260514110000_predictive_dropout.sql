-- Tabela para armazenar análises de risco de evasão
CREATE TABLE IF NOT EXISTS public.dropout_risk_analysis (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
    school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
    risk_score NUMERIC(5,2) NOT NULL, -- 0 a 100
    risk_level TEXT NOT NULL CHECK (risk_level IN ('BAIXO', 'MÉDIO', 'ALTO', 'CRÍTICO')),
    factors JSONB NOT NULL, -- { "absences_pct": 25, "grade_drop": 2.0, "last_attendance_days": 10 }
    ai_insight TEXT,
    notified_council BOOLEAN DEFAULT false,
    notified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ativar RLS
ALTER TABLE public.dropout_risk_analysis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Escolas podem ver risco de seus alunos"
ON public.dropout_risk_analysis FOR SELECT
USING (
    school_id = (SELECT school_id FROM profiles WHERE id = auth.uid()) OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('master', 'super_master', 'secretaria_educacao'))
);

-- View para consolidar fatores de risco (últimos 90 dias)
CREATE OR REPLACE VIEW public.v_student_risk_factors AS
WITH last_90_days AS (
    SELECT 
        student_id,
        COUNT(*) as total_days,
        COUNT(*) FILTER (WHERE status = 'Falta') as total_absences,
        MAX(date) as last_presence_date
    FROM public.attendance
    WHERE date >= CURRENT_DATE - INTERVAL '90 days'
    GROUP BY student_id
),
grades_summary AS (
    SELECT 
        student_id,
        AVG(grade_value) as avg_grade
    FROM public.grades
    GROUP BY student_id
)
SELECT 
    s.id as student_id,
    s.full_name,
    s.school_id,
    COALESCE(att.total_absences, 0) as absences_count,
    COALESCE(att.total_days, 1) as monitored_days,
    CASE 
        WHEN COALESCE(att.total_days, 0) > 0 THEN (COALESCE(att.total_absences, 0)::float / att.total_days::float) * 100
        ELSE 0
    END as absence_percentage,
    COALESCE(gs.avg_grade, 0) as current_avg_grade,
    EXTRACT(DAY FROM (CURRENT_DATE - COALESCE(att.last_presence_date, s.created_at::date))) as days_since_last_presence
FROM public.students s
LEFT JOIN last_90_days att ON s.id = att.student_id
LEFT JOIN grades_summary gs ON s.id = gs.student_id
WHERE s.is_active = true;

-- Função para disparar alerta via "webhook" de notificação (simulado)
CREATE OR REPLACE FUNCTION check_dropout_risk_trigger()
RETURNS TRIGGER AS $$
BEGIN
    -- Se o risco for ALTO ou CRÍTICO e ainda não notificado
    IF (NEW.risk_level IN ('ALTO', 'CRÍTICO')) AND (OLD.risk_level IS NULL OR OLD.risk_level NOT IN ('ALTO', 'CRÍTICO')) THEN
        -- Aqui inseriríamos na fila de mensagens do WhatsApp/NotificationGateway
        INSERT INTO public.federal_sync_queue (school_id, target_system, payload_type, payload_data)
        VALUES (
            NEW.school_id,
            'CADUNICO', -- Usando o barramento para notificação social
            'DROPOUT_ALERT',
            jsonb_build_object(
                'student_id', NEW.student_id,
                'risk_score', NEW.risk_score,
                'level', NEW.risk_level,
                'insight', NEW.ai_insight
            )
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_dropout_alert
AFTER INSERT OR UPDATE ON public.dropout_risk_analysis
FOR EACH ROW
EXECUTE FUNCTION check_dropout_risk_trigger();
