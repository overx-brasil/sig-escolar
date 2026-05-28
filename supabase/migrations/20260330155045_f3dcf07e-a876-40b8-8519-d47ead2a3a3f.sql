
-- 1. Add UNIQUE constraint for upsert to work
ALTER TABLE public.education_indicators 
ADD CONSTRAINT education_indicators_unique_indicator 
UNIQUE (indicator_code, municipality_code, period);

-- 2. Seed IDEB goals with official Ceará data
INSERT INTO public.ideb_goals (year, education_level, entity_type, entity_name, inep_code, projected_goal, actual_result, previous_result, source)
VALUES
  -- Anos Iniciais - Ceará
  (2005, 'Anos Iniciais', 'Estado', 'Ceará', '23', NULL, 3.2, NULL, 'INEP/MEC'),
  (2007, 'Anos Iniciais', 'Estado', 'Ceará', '23', 3.3, 3.8, 3.2, 'INEP/MEC'),
  (2009, 'Anos Iniciais', 'Estado', 'Ceará', '23', 3.7, 4.1, 3.8, 'INEP/MEC'),
  (2011, 'Anos Iniciais', 'Estado', 'Ceará', '23', 4.0, 4.7, 4.1, 'INEP/MEC'),
  (2013, 'Anos Iniciais', 'Estado', 'Ceará', '23', 4.3, 5.0, 4.7, 'INEP/MEC'),
  (2015, 'Anos Iniciais', 'Estado', 'Ceará', '23', 4.6, 5.7, 5.0, 'INEP/MEC'),
  (2017, 'Anos Iniciais', 'Estado', 'Ceará', '23', 4.8, 6.1, 5.7, 'INEP/MEC'),
  (2019, 'Anos Iniciais', 'Estado', 'Ceará', '23', 5.1, 6.3, 6.1, 'INEP/MEC'),
  (2021, 'Anos Iniciais', 'Estado', 'Ceará', '23', 5.4, 5.8, 6.3, 'INEP/MEC'),
  -- Anos Finais - Ceará
  (2005, 'Anos Finais', 'Estado', 'Ceará', '23', NULL, 3.1, NULL, 'INEP/MEC'),
  (2007, 'Anos Finais', 'Estado', 'Ceará', '23', 3.2, 3.4, 3.1, 'INEP/MEC'),
  (2009, 'Anos Finais', 'Estado', 'Ceará', '23', 3.3, 3.6, 3.4, 'INEP/MEC'),
  (2011, 'Anos Finais', 'Estado', 'Ceará', '23', 3.6, 4.0, 3.6, 'INEP/MEC'),
  (2013, 'Anos Finais', 'Estado', 'Ceará', '23', 3.9, 4.1, 4.0, 'INEP/MEC'),
  (2015, 'Anos Finais', 'Estado', 'Ceará', '23', 4.2, 4.5, 4.1, 'INEP/MEC'),
  (2017, 'Anos Finais', 'Estado', 'Ceará', '23', 4.5, 4.9, 4.5, 'INEP/MEC'),
  (2019, 'Anos Finais', 'Estado', 'Ceará', '23', 4.8, 5.2, 4.9, 'INEP/MEC'),
  (2021, 'Anos Finais', 'Estado', 'Ceará', '23', 5.1, 4.8, 5.2, 'INEP/MEC')
ON CONFLICT DO NOTHING;
