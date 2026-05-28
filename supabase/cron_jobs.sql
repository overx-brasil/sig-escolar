-- ==========================================
-- CRON JOBS PARA FUNCIONALIDADES CRÍTICAS
-- ==========================================

-- Extensão pg_cron (se não existir)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Job diário para verificação de validade do estoque (6h da manhã)
SELECT cron.job(
  'check-stock-validity-daily',
  '0 6 * * *',
  $$
  SELECT net.http_post(
    url := 'https://' || current_setting('supabase.projectId') || '.supabase.co/functions/v1/check-stock-validity',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('supabase.anon_key')
    )
  ) AS response;
  $$
);

-- Verificar jobs agendados
SELECT * FROM cron.job ORDER BY jobid;