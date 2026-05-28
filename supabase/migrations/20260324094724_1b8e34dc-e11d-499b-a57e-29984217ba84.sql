
-- Migration 1: Campos faltantes em students, teachers, enrollments

-- Students: campos MEC
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS nis TEXT,
  ADD COLUMN IF NOT EXISTS cnh TEXT,
  ADD COLUMN IF NOT EXISTS birth_certificate TEXT,
  ADD COLUMN IF NOT EXISTS guardian_nis TEXT,
  ADD COLUMN IF NOT EXISTS is_full_time BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_ppl BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS mec_enrollment_code TEXT,
  ADD COLUMN IF NOT EXISTS mec_sgp_id TEXT,
  ADD COLUMN IF NOT EXISTS mec_last_sync TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS mec_sync_status TEXT DEFAULT 'pendente',
  ADD COLUMN IF NOT EXISTS def_baixa_visao BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_cegueira BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_auditiva BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_fisica BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_intelectual BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_surdez BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_surdocegueira BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_multipla BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_tea BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS def_altas_habilidades BOOLEAN DEFAULT false;

-- Teachers: campos MEC
ALTER TABLE public.teachers
  ADD COLUMN IF NOT EXISTS social_name TEXT,
  ADD COLUMN IF NOT EXISTS gender_identity TEXT,
  ADD COLUMN IF NOT EXISTS biological_sex TEXT,
  ADD COLUMN IF NOT EXISTS race_color TEXT,
  ADD COLUMN IF NOT EXISTS address_street TEXT,
  ADD COLUMN IF NOT EXISTS address_neighborhood TEXT,
  ADD COLUMN IF NOT EXISTS address_number TEXT,
  ADD COLUMN IF NOT EXISTS address_cep TEXT,
  ADD COLUMN IF NOT EXISTS address_city_code TEXT,
  ADD COLUMN IF NOT EXISTS address_state_code TEXT,
  ADD COLUMN IF NOT EXISTS education_level_code INTEGER,
  ADD COLUMN IF NOT EXISTS high_school_type_code INTEGER,
  ADD COLUMN IF NOT EXISTS degree_1_type INTEGER,
  ADD COLUMN IF NOT EXISTS degree_1_area INTEGER,
  ADD COLUMN IF NOT EXISTS degree_1_institution TEXT,
  ADD COLUMN IF NOT EXISTS degree_1_start_year INTEGER,
  ADD COLUMN IF NOT EXISTS degree_1_end_year INTEGER,
  ADD COLUMN IF NOT EXISTS degree_2_type INTEGER,
  ADD COLUMN IF NOT EXISTS degree_2_area INTEGER,
  ADD COLUMN IF NOT EXISTS degree_2_institution TEXT,
  ADD COLUMN IF NOT EXISTS degree_2_start_year INTEGER,
  ADD COLUMN IF NOT EXISTS degree_2_end_year INTEGER,
  ADD COLUMN IF NOT EXISTS prof_def_baixa_visao BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_cegueira BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_auditiva BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_fisica BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_intelectual BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_surdez BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_surdocegueira BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_multipla BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_tea BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS prof_def_altas_habilidades BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS mec_bond_type INTEGER,
  ADD COLUMN IF NOT EXISTS mec_function_code INTEGER,
  ADD COLUMN IF NOT EXISTS mec_enrollment_code TEXT,
  ADD COLUMN IF NOT EXISTS mec_start_date DATE,
  ADD COLUMN IF NOT EXISTS mec_end_date DATE,
  ADD COLUMN IF NOT EXISTS mec_last_sync TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS mec_sync_status TEXT DEFAULT 'pendente';

-- Enrollments: campos de período letivo
ALTER TABLE public.enrollments
  ADD COLUMN IF NOT EXISTS school_year_start DATE,
  ADD COLUMN IF NOT EXISTS enrollment_start DATE;
