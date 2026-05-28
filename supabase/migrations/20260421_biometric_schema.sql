-- Enable the pgvector extension to work with embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- Table to store student facial biometrics
CREATE TABLE IF NOT EXISTS public.student_biometrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    embedding vector(128) NOT NULL, -- 128-dimensional vector from face-api.js
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Index for fast similarity search using Cosine Distance
CREATE INDEX ON public.student_biometrics USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Function to search for matching faces
CREATE OR REPLACE FUNCTION match_student_face(
    query_embedding vector(128),
    match_threshold float,
    match_count int
)
RETURNS TABLE (
    id UUID,
    student_id UUID,
    similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        sb.id,
        sb.student_id,
        1 - (sb.embedding <=> query_embedding) AS similarity
    FROM public.student_biometrics sb
    WHERE 1 - (sb.embedding <=> query_embedding) > match_threshold
    ORDER BY sb.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- RLS Security
ALTER TABLE public.student_biometrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria can manage all biometrics" 
    ON public.student_biometrics
    FOR ALL
    TO authenticated
    USING (EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role IN ('secretaria_educacao', 'admin', 'desenvolvedor')
    ));

CREATE POLICY "Teachers can view student biometrics of their school" 
    ON public.student_biometrics
    FOR SELECT
    TO authenticated
    USING (EXISTS (
        SELECT 1 FROM public.students s
        JOIN public.profiles p ON p.school_id = s.school_id
        WHERE s.id = student_biometrics.student_id
        AND p.id = auth.uid()
        AND p.role = 'professor'
    ));

-- Comments for documentation
COMMENT ON TABLE public.student_biometrics IS 'Armazena embeddings faciais de 128 dimensões para reconhecimento facial dos alunos.';
COMMENT ON COLUMN public.student_biometrics.embedding IS 'Vetor numérico gerado pelo face-api.js (SSD Mobilenet v1 + Face Recognition model).';
