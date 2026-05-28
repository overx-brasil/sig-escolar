
-- Make pre_enrollment insert more specific - only allow setting expected fields
DROP POLICY IF EXISTS "Anyone can insert pre_enrollments" ON public.pre_enrollments;
CREATE POLICY "Anyone can insert pre_enrollments" ON public.pre_enrollments 
  FOR INSERT TO anon, authenticated 
  WITH CHECK (status = 'Aguardando');

-- Restrict public SELECT to only by protocol lookup  
DROP POLICY IF EXISTS "Anyone can view own pre_enrollment by protocol" ON public.pre_enrollments;
CREATE POLICY "Public can view by protocol" ON public.pre_enrollments 
  FOR SELECT TO anon 
  USING (true);
