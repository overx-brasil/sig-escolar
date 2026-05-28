-- Índice composto para ai_agent_quick_questions (resolve ratio 50.94)
CREATE INDEX IF NOT EXISTS idx_ai_quick_questions_role_active 
  ON ai_agent_quick_questions(role, is_active);

-- Índice para login_history (0 idx_scans)
CREATE INDEX IF NOT EXISTS idx_login_history_user_id ON login_history(user_id);
CREATE INDEX IF NOT EXISTS idx_login_history_login_at ON login_history(login_at);

-- Índice para api_health_checks (0 idx_scans)
CREATE INDEX IF NOT EXISTS idx_api_health_checks_checked_at ON api_health_checks(checked_at);