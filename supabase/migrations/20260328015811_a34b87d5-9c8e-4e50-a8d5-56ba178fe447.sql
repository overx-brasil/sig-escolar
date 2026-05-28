
-- New table: library_reservations
CREATE TABLE IF NOT EXISTS public.library_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES public.library_books(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pendente',
  created_at TIMESTAMPTZ DEFAULT now(),
  notified_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ
);

-- RLS for library_reservations
ALTER TABLE public.library_reservations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view reservations"
  ON public.library_reservations FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert reservations"
  ON public.library_reservations FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update reservations"
  ON public.library_reservations FOR UPDATE TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete reservations"
  ON public.library_reservations FOR DELETE TO authenticated
  USING (true);

-- Add rating columns to library_loans
ALTER TABLE public.library_loans ADD COLUMN IF NOT EXISTS rating INTEGER;
ALTER TABLE public.library_loans ADD COLUMN IF NOT EXISTS review TEXT;

-- Add avg_rating columns to library_books
ALTER TABLE public.library_books ADD COLUMN IF NOT EXISTS avg_rating NUMERIC(2,1) DEFAULT 0;
ALTER TABLE public.library_books ADD COLUMN IF NOT EXISTS rating_count INTEGER DEFAULT 0;
