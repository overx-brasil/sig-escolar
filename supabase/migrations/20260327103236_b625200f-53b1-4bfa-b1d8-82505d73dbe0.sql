ALTER TABLE public.students ADD COLUMN IF NOT EXISTS medications text DEFAULT '';
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS allergies text[] DEFAULT '{}';
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS has_special_diet boolean DEFAULT false;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS special_diet_details text DEFAULT '';