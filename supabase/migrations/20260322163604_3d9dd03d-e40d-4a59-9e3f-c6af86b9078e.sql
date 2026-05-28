-- Add km_total to transport_routes for ESG CO2 calculations
ALTER TABLE public.transport_routes ADD COLUMN IF NOT EXISTS km_total DECIMAL DEFAULT 0;

-- Add unique constraint for attendance dedup
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'uq_attendance_student_class_date'
  ) THEN
    DELETE FROM public.attendance a
    USING public.attendance b
    WHERE a.student_id = b.student_id
      AND a.class_id = b.class_id
      AND a.date = b.date
      AND a.created_at < b.created_at;

    ALTER TABLE public.attendance
      ADD CONSTRAINT uq_attendance_student_class_date
      UNIQUE (student_id, class_id, date);
  END IF;
END $$;