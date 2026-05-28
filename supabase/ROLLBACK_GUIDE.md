# Rollback SQL — Últimas 10 Migrações

Cada bloco `DOWN` reverte a migração correspondente.
Execute em **ordem reversa** (da mais recente para a mais antiga) em staging antes de aplicar em produção.

---

## Latest — Índice teachers + autovacuum tabelas pequenas

```sql
-- DOWN
DROP INDEX IF EXISTS idx_teachers_active;

ALTER TABLE school_goals RESET (autovacuum_vacuum_threshold, autovacuum_vacuum_scale_factor);
ALTER TABLE schools RESET (autovacuum_vacuum_threshold, autovacuum_vacuum_scale_factor);
ALTER TABLE teacher_gamification RESET (autovacuum_vacuum_threshold, autovacuum_vacuum_scale_factor);
ALTER TABLE landing_page_config RESET (autovacuum_vacuum_threshold, autovacuum_vacuum_scale_factor);
ALTER TABLE subjects RESET (autovacuum_vacuum_threshold, autovacuum_vacuum_scale_factor);
ALTER TABLE esg_scores RESET (autovacuum_vacuum_threshold, autovacuum_vacuum_scale_factor);
ALTER TABLE carbon_inventory RESET (autovacuum_vacuum_threshold, autovacuum_vacuum_scale_factor);
ALTER TABLE vaar_conditionalities RESET (autovacuum_vacuum_threshold, autovacuum_vacuum_scale_factor);
ALTER TABLE user_invitations RESET (autovacuum_vacuum_threshold, autovacuum_vacuum_scale_factor);
ALTER TABLE federal_programs_tracking RESET (autovacuum_vacuum_threshold, autovacuum_vacuum_scale_factor);
```

## 20260328195302 — Índices teacher_schools + data_residency_map

```sql
-- DOWN
DROP INDEX IF EXISTS idx_teacher_schools_teacher_id;
DROP INDEX IF EXISTS idx_teacher_schools_school_id;

DROP POLICY IF EXISTS "Secretaria e dev podem ver data_residency_map" ON public.data_residency_map;
DROP POLICY IF EXISTS "Secretaria e dev podem inserir data_residency_map" ON public.data_residency_map;
DROP POLICY IF EXISTS "Secretaria e dev podem atualizar data_residency_map" ON public.data_residency_map;
DROP TABLE IF EXISTS public.data_residency_map;
```

## 20260328164908 — Fix nps_surveys e nps_questions policies

```sql
-- DOWN
DROP POLICY IF EXISTS "Staff can manage nps_surveys" ON public.nps_surveys;
DROP POLICY IF EXISTS "Staff can manage nps_questions" ON public.nps_questions;
-- Recreate original permissive policies if needed
```

## 20260328162538 — nps_access_log

```sql
-- DOWN
DROP POLICY IF EXISTS "Allow public insert on nps_access_log" ON public.nps_access_log;
DROP POLICY IF EXISTS "Staff can view access logs" ON public.nps_access_log;
DROP TABLE IF EXISTS public.nps_access_log;
```

## 20260328161713 — Fix nps_responses insert policy

```sql
-- DOWN
DROP POLICY IF EXISTS "Anyone can submit to active surveys" ON public.nps_responses;
CREATE POLICY "Anyone can submit nps_responses" ON public.nps_responses
  FOR INSERT TO anon, authenticated WITH CHECK (true);
```

## 20260328161643 — Enrich question_bank + assessments + NPS tables

```sql
-- DOWN (colunas)
ALTER TABLE public.question_bank DROP COLUMN IF EXISTS media_url;
ALTER TABLE public.question_bank DROP COLUMN IF EXISTS media_type;
ALTER TABLE public.question_bank DROP COLUMN IF EXISTS reference_url;
ALTER TABLE public.question_bank DROP COLUMN IF EXISTS category;
ALTER TABLE public.question_bank DROP COLUMN IF EXISTS tags;

ALTER TABLE public.assessments DROP COLUMN IF EXISTS instructions;
ALTER TABLE public.assessments DROP COLUMN IF EXISTS external_link;
ALTER TABLE public.assessments DROP COLUMN IF EXISTS allow_external_submission;
ALTER TABLE public.assessments DROP COLUMN IF EXISTS passing_score;

-- DOWN (tabelas NPS)
DROP TABLE IF EXISTS public.nps_responses;
DROP TABLE IF EXISTS public.nps_questions;
DROP TABLE IF EXISTS public.nps_surveys;
```

## 20260328160120 — Fix lesson_progress RLS

```sql
-- DOWN
DROP POLICY IF EXISTS "lesson_progress_insert" ON public.lesson_progress;
DROP POLICY IF EXISTS "lesson_progress_update" ON public.lesson_progress;
-- Original policies were permissive USING(true)
```

## 20260328160101 — lesson_modules + lesson_progress

```sql
-- DOWN
DROP TABLE IF EXISTS public.lesson_progress;
DROP TABLE IF EXISTS public.lesson_modules;
```

## 20260328144047 — Fix remote_lessons RLS

```sql
-- DOWN
DROP POLICY IF EXISTS "Teachers can manage own school lessons" ON public.remote_lessons;
CREATE POLICY "Teachers can manage own lessons" ON public.remote_lessons
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
```

## 20260328130238 — manual-screenshots bucket

```sql
-- DOWN
DROP POLICY IF EXISTS "Public read access for manual screenshots" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload manual screenshots" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update manual screenshots" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete manual screenshots" ON storage.objects;
DELETE FROM storage.buckets WHERE id = 'manual-screenshots';
```

## 20260328113942 — Fix profiles insert policies

```sql
-- DOWN
DROP POLICY IF EXISTS "Secretaria can insert profiles" ON public.profiles;
DROP POLICY IF EXISTS "Diretor can insert school profiles" ON public.profiles;
CREATE POLICY "Admins can insert profiles" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (true);
```
