ALTER TABLE student_inclusion_profiles ADD COLUMN IF NOT EXISTS bpc_status TEXT;
ALTER TABLE student_inclusion_profiles ADD COLUMN IF NOT EXISTS bpc_verified_at TIMESTAMPTZ;
ALTER TABLE student_inclusion_profiles ADD COLUMN IF NOT EXISTS bpc_data JSONB;