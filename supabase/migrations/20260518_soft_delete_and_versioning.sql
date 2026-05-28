-- 10.2: Implement soft deletes on key tables for data preservation and compliance
ALTER TABLE classes ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
ALTER TABLE students ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
ALTER TABLE grades ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- 10.3: Create tables to store history and audit version changes for strict time-travel audits
CREATE TABLE IF NOT EXISTS classes_history (
    history_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id UUID NOT NULL,
    version INT NOT NULL DEFAULT 1,
    name TEXT NOT NULL,
    payload JSONB DEFAULT '{}'::jsonb,
    updated_by UUID REFERENCES auth.users(id),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS students_history (
    history_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL,
    version INT NOT NULL DEFAULT 1,
    full_name TEXT NOT NULL,
    payload JSONB DEFAULT '{}'::jsonb,
    updated_by UUID REFERENCES auth.users(id),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS grades_history (
    history_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grade_id UUID NOT NULL,
    version INT NOT NULL DEFAULT 1,
    grade_value NUMERIC(4,2),
    payload JSONB DEFAULT '{}'::jsonb,
    updated_by UUID REFERENCES auth.users(id),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexing for history table time-travel lookup
CREATE INDEX IF NOT EXISTS classes_history_lookup_idx ON classes_history (class_id, version);
CREATE INDEX IF NOT EXISTS students_history_lookup_idx ON students_history (student_id, version);
CREATE INDEX IF NOT EXISTS grades_history_lookup_idx ON grades_history (grade_id, version);
