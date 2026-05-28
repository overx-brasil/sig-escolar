
-- Migration 3: Trigger de sincronização de deficiências

CREATE OR REPLACE FUNCTION public.sync_disability_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.students SET
    def_tea = (NEW.disability_categories IS NOT NULL AND 'TEA' = ANY(NEW.disability_categories)) OR (NEW.tea_support_level IS NOT NULL),
    def_intelectual = (NEW.disability_categories IS NOT NULL AND 'Intelectual' = ANY(NEW.disability_categories)),
    def_fisica = (NEW.disability_categories IS NOT NULL AND 'Física' = ANY(NEW.disability_categories)),
    def_auditiva = (NEW.disability_categories IS NOT NULL AND 'Auditiva' = ANY(NEW.disability_categories)),
    def_baixa_visao = (NEW.disability_categories IS NOT NULL AND 'Visual' = ANY(NEW.disability_categories)),
    def_surdez = (NEW.disability_categories IS NOT NULL AND 'Surdez' = ANY(NEW.disability_categories)),
    def_surdocegueira = (NEW.disability_categories IS NOT NULL AND 'Surdocegueira' = ANY(NEW.disability_categories)),
    def_multipla = (NEW.disability_categories IS NOT NULL AND 'Múltipla' = ANY(NEW.disability_categories)),
    def_altas_habilidades = (NEW.disability_categories IS NOT NULL AND 'Altas Habilidades' = ANY(NEW.disability_categories)),
    mec_sync_status = 'desatualizado'
  WHERE id = NEW.student_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_sync_disability
  AFTER INSERT OR UPDATE ON public.student_inclusion_profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_disability_fields();
