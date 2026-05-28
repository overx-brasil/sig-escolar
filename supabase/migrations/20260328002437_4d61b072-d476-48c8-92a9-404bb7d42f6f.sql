
-- Storage bucket for pre-enrollment documents
INSERT INTO storage.buckets (id, name, public) VALUES ('pre-enrollment-docs', 'pre-enrollment-docs', false) ON CONFLICT (id) DO NOTHING;

-- Allow anon to upload pre-enrollment docs
CREATE POLICY "Anyone can upload pre-enrollment docs"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'pre-enrollment-docs');

-- Allow authenticated to read
CREATE POLICY "Authenticated can read pre-enrollment docs"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'pre-enrollment-docs');

-- Recreate function with new columns
DROP FUNCTION IF EXISTS public.lookup_pre_enrollment_by_protocol(text);

CREATE OR REPLACE FUNCTION public.lookup_pre_enrollment_by_protocol(p_protocol text)
RETURNS TABLE(
  id uuid,
  student_name text,
  status text,
  protocol text,
  created_at timestamptz,
  desired_grade text,
  desired_shift text,
  guardian_name text,
  position_in_queue integer,
  rejection_reason text,
  called_at timestamptz,
  enrolled_at timestamptz,
  status_updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pe.id, pe.student_name, pe.status, pe.protocol, pe.created_at,
         pe.desired_grade, pe.desired_shift, pe.guardian_name,
         pe.position_in_queue, pe.rejection_reason,
         pe.called_at, pe.enrolled_at, pe.status_updated_at
  FROM public.pre_enrollments pe
  WHERE pe.protocol = p_protocol
  LIMIT 1;
$$;
