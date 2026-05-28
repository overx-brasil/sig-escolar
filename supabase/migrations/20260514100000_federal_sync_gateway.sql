-- Tabela para gerenciar a fila de integração com o Barramento Federal (MEC/FNDE/INEP)
CREATE TABLE IF NOT EXISTS public.federal_sync_queue (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
    target_system TEXT NOT NULL CHECK (target_system IN ('INEP', 'FNDE', 'SIMEC', 'CADUNICO')),
    payload_type TEXT NOT NULL, -- ex: 'CENSO_MATRICULA', 'PNATE_ROTA', 'BPC_ALUNO'
    payload_data JSONB NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSING', 'SYNCED', 'FAILED')),
    error_message TEXT,
    retry_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ativar RLS
ALTER TABLE public.federal_sync_queue ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS
CREATE POLICY "Secretarias podem ver filas da sua escola"
ON public.federal_sync_queue FOR SELECT
USING (
    school_id IN (
        SELECT school_id FROM profiles WHERE id = auth.uid()
    ) OR 
    EXISTS (
        SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('master', 'super_master', 'consultor')
    )
);

CREATE POLICY "Apenas master e super_master podem alterar status manualmente"
ON public.federal_sync_queue FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('master', 'super_master')
    )
);

-- Trigger para auto-atualizar updated_at
CREATE OR REPLACE FUNCTION update_federal_sync_updated_at()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_federal_sync_updated_at
BEFORE UPDATE ON public.federal_sync_queue
FOR EACH ROW
EXECUTE FUNCTION update_federal_sync_updated_at();

-- Trigger simulando o webhook automático quando um aluno tem matrícula aprovada
CREATE OR REPLACE FUNCTION enqueue_inep_sync_on_enrollment()
RETURNS TRIGGER AS $$
BEGIN
    -- Se o status mudar para 'aprovado' (simulando status = 'ativo')
    IF NEW.status = 'ativo' AND (OLD.status IS NULL OR OLD.status != 'ativo') THEN
        INSERT INTO public.federal_sync_queue (school_id, target_system, payload_type, payload_data)
        VALUES (
            NEW.school_id,
            'INEP',
            'CENSO_MATRICULA',
            jsonb_build_object(
                'student_id', NEW.student_id,
                'class_id', NEW.class_id,
                'enrollment_date', NEW.enrollment_date
            )
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Remover se existir para recriar
DROP TRIGGER IF EXISTS trg_enqueue_inep_sync ON public.enrollments;

CREATE TRIGGER trg_enqueue_inep_sync
AFTER UPDATE ON public.enrollments
FOR EACH ROW
EXECUTE FUNCTION enqueue_inep_sync_on_enrollment();

-- Trigger simulando webhook para PNATE (rotas)
CREATE OR REPLACE FUNCTION enqueue_fnde_sync_on_route()
RETURNS TRIGGER AS $$
BEGIN
    -- Se a rota for ativada
    IF NEW.is_active = true AND (OLD.is_active IS NULL OR OLD.is_active = false) THEN
        INSERT INTO public.federal_sync_queue (school_id, target_system, payload_type, payload_data)
        VALUES (
            NEW.school_id,
            'FNDE',
            'PNATE_ROTA',
            jsonb_build_object(
                'route_id', NEW.id,
                'vehicle_id', NEW.vehicle_id,
                'shift', NEW.shift
            )
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enqueue_fnde_sync ON public.transport_routes;

CREATE TRIGGER trg_enqueue_fnde_sync
AFTER UPDATE ON public.transport_routes
FOR EACH ROW
EXECUTE FUNCTION enqueue_fnde_sync_on_route();
