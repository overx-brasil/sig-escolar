
-- Make the insert policy more restrictive: only for active surveys
DROP POLICY IF EXISTS "Anyone can submit nps_responses" ON public.nps_responses;
CREATE POLICY "Anyone can submit to active surveys" ON public.nps_responses
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.nps_surveys s WHERE s.id = survey_id AND s.is_active = true)
  );
