-- Enable the pgvector extension to work with embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- Table to store AI Agent memory and knowledge snippets
CREATE TABLE IF NOT EXISTS ai_agent_memory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    embedding VECTOR(1536), -- Standard size for OpenAI text-embedding-3-small or similar
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS Security
ALTER TABLE ai_agent_memory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own memories" ON ai_agent_memory
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Index for similarity search using Cosine Distance
CREATE INDEX IF NOT EXISTS ai_agent_memory_embedding_idx 
ON ai_agent_memory 
USING ivfflat (embedding vector_cosine_ops) 
WITH (lists = 100);

-- Function to search memories by cosine similarity
CREATE OR REPLACE FUNCTION match_ai_memory (
  query_embedding VECTOR(1536),
  match_threshold FLOAT,
  match_count INT,
  p_user_id UUID
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  metadata JSONB,
  similarity FLOAT
)
LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    ai_agent_memory.id,
    ai_agent_memory.content,
    ai_agent_memory.metadata,
    1 - (ai_agent_memory.embedding <=> query_embedding) AS similarity
  FROM ai_agent_memory
  WHERE ai_agent_memory.user_id = p_user_id
    AND 1 - (ai_agent_memory.embedding <=> query_embedding) > match_threshold
  ORDER BY ai_agent_memory.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
