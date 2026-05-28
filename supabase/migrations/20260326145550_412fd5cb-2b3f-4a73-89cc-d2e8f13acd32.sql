
-- Phase 2: Create table for Ensino Médio curricular units
CREATE TABLE IF NOT EXISTS cieb_curricular_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  axis_code TEXT NOT NULL REFERENCES cieb_axes(code),
  name TEXT NOT NULL,
  workload_hours INTEGER NOT NULL DEFAULT 40,
  is_essential BOOLEAN NOT NULL DEFAULT true,
  competency TEXT,
  knowledge_items JSONB DEFAULT '[]'::jsonb,
  skills_items JSONB DEFAULT '[]'::jsonb,
  attitudes_items JSONB DEFAULT '[]'::jsonb,
  practices JSONB DEFAULT '[]'::jsonb,
  assessment_indicators JSONB DEFAULT '[]'::jsonb,
  reference_materials JSONB DEFAULT '[]'::jsonb,
  teacher_tech_level TEXT DEFAULT 'Básico',
  required_resources JSONB DEFAULT '[]'::jsonb,
  themes TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE cieb_curricular_units ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read cieb_curricular_units" ON cieb_curricular_units FOR SELECT TO authenticated USING (true);
