-- 1. Índice parcial para teachers (filtra is_active em 13 arquivos)
CREATE INDEX IF NOT EXISTS idx_teachers_active 
  ON teachers(is_active) WHERE is_active = true;

-- 2. Autovacuum agressivo para tabelas pequenas com bloat
ALTER TABLE school_goals SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE schools SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE teacher_gamification SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE landing_page_config SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE subjects SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE esg_scores SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE carbon_inventory SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE vaar_conditionalities SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE user_invitations SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE federal_programs_tracking SET (autovacuum_vacuum_threshold = 5, autovacuum_vacuum_scale_factor = 0.1);