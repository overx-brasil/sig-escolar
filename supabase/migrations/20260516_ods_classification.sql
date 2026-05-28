-- ============================================================================
-- SCRIPT SQL: CLASSIFICAÇÃO DE FATORES (GHG vs ODS)
-- ============================================================================
-- Item 497 do EAP: Vincula os 12 fatores de emissão aos Objetivos de Desenvolvimento Sustentável (ONU).

-- 1. Adicionar coluna de correlação ODS
ALTER TABLE emission_factors ADD COLUMN IF NOT EXISTS ods_correlation TEXT[];

-- 2. Mapeamento Científico
UPDATE emission_factors SET ods_correlation = '{"ODS 11", "ODS 13"}' WHERE id = 1; -- Diesel ônibus
UPDATE emission_factors SET ods_correlation = '{"ODS 2", "ODS 13"}' WHERE id = 2;  -- GLP cozinha
UPDATE emission_factors SET ods_correlation = '{"ODS 7", "ODS 13"}' WHERE id = 3;  -- Gerador
UPDATE emission_factors SET ods_correlation = '{"ODS 13"}' WHERE id = 4;           -- Gases HFC
UPDATE emission_factors SET ods_correlation = '{"ODS 7", "ODS 13"}' WHERE id = 5;  -- Energia
UPDATE emission_factors SET ods_correlation = '{"ODS 4", "ODS 11", "ODS 13"}' WHERE id = 6; -- Deslocamento alunos
UPDATE emission_factors SET ods_correlation = '{"ODS 2", "ODS 12", "ODS 13"}' WHERE id = 7; -- Merenda
UPDATE emission_factors SET ods_correlation = '{"ODS 12", "ODS 15"}' WHERE id = 8; -- Papel
UPDATE emission_factors SET ods_correlation = '{"ODS 6", "ODS 12"}' WHERE id = 9;  -- Água
UPDATE emission_factors SET ods_correlation = '{"ODS 11", "ODS 12"}' WHERE id = 10; -- Resíduos
UPDATE emission_factors SET ods_correlation = '{"ODS 13"}' WHERE id = 11;          -- Viagens
UPDATE emission_factors SET ods_correlation = '{"ODS 9", "ODS 11"}' WHERE id = 12; -- Construção

COMMENT ON COLUMN emission_factors.ods_correlation IS 'Mapeamento dos fatores de emissão com os Objetivos de Desenvolvimento Sustentável (ONU)';
