
CREATE OR REPLACE FUNCTION public.validate_sustainability_goals()
RETURNS TRIGGER LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.ods_number IS NOT NULL AND (NEW.ods_number < 1 OR NEW.ods_number > 17) THEN
    RAISE EXCEPTION 'ods_number must be between 1 and 17';
  END IF;
  IF NEW.status IS NOT NULL AND NEW.status NOT IN ('Em andamento', 'Atingida', 'Não atingida') THEN
    RAISE EXCEPTION 'Invalid status value';
  END IF;
  RETURN NEW;
END;
$$;
