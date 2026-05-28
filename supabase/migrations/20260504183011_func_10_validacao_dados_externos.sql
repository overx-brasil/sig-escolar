-- FUNC 10: Validação de Dados Externos (SICONFI, INEP, SETE/UFG)

-- Tabelas para armazenar dados externos
CREATE TABLE external_siconfi_rreo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  governo_id uuid REFERENCES governments(id),
  exercicio INT NOT NULL,
  periodo INT NOT NULL, -- 1 a 12 (mensal) ou 1 a 4 (trimestral)
  receita_corrente_liquida NUMERIC(15,2),
  despesa_corrente_liquida NUMERIC(15,2),
  saldo_recuperacao_creditos NUMERIC(15,2),
  outras_receitas NUMERIC(15,2),
  total_receitas NUMERIC(15,2),
  total_despesas NUMERIC(15,2),
  resultado_primario NUMERIC(15,2),
  resultado_nominal NUMERIC(15,2),
  fonte_dado TEXT DEFAULT 'SICONFI',
  imported_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (governo_id, exercicio, periodo)
);

CREATE TABLE external_inep_censo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  escola_id uuid REFERENCES schools(id),
  ano_censo INT NOT NULL,
  matriculas_infantil INT,
  matriculas_fundamental_i INT,
  matriculas_fundamental_ii INT,
  matriculas_medio INT,
  matriculas_especial INT,
  total_matriculas INT,
  funcionarios_docentes INT,
  funcionarios_nao_docentes INT,
  fonte_dado TEXT DEFAULT 'INEP',
  imported_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (escola_id, ano_censo)
);

CREATE TABLE external_sete_ufg_rotas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cidade_id uuid REFERENCES cities(id),
  rota_codigo TEXT NOT NULL,
  rota_descricao TEXT,
  pontos_parada JSONB, -- [{latitude, longitude, endereco, horario}]
  distancia_km NUMERIC(8,2),
  tempo_estimado_min INT,
  veiculo_tipo TEXT,
  capacidade_passageiros INT,
  fonte_dado TEXT DEFAULT 'SETE_UFG',
  imported_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (cidade_id, rota_codigo)
);

-- Tabelas de validação e reconciliação
CREATE TABLE data_validation_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  validation_type TEXT NOT NULL, -- 'siconfi_fiscal', 'inep_censo', 'sete_transporte'
  reference_period TEXT NOT NULL, -- formato YYYY-MM ou YYYY
  local_total NUMERIC(15,2),
  external_total NUMERIC(15,2),
  difference_amount NUMERIC(15,2),
  difference_percent NUMERIC(6,2),
  status TEXT CHECK (status IN ('pendente','em_validacao','validado','divergencia')),
  validation_details JSONB, -- detalhes das diferenças por categoria
  validated_by uuid REFERENCES users_profile(id),
  validated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE data_validation_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid REFERENCES data_validation_reports(id),
  alert_type TEXT CHECK (alert_type IN ('valor_divergente','dados_faltantes','atraso_importacao')),
  severity TEXT CHECK (severity IN ('baixa','media','alta','critica')),
  message TEXT,
  is_resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Habilitar Row Level Security nas novas tabelas
ALTER TABLE external_siconfi_rreo ENABLE ROW LEVEL SECURITY;
ALTER TABLE external_inep_censo ENABLE ROW LEVEL SECURITY;
ALTER TABLE external_sete_ufg_rotas ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_validation_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_validation_alerts ENABLE ROW LEVEL SECURITY;

-- Políticas de segurança para as tabelas de dados externos
CREATE POLICY "Authenticated can view external SICONFI data" ON external_siconfi_rreo
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Secretaria can manage external SICONFI data" ON external_siconfi_rreo
  FOR ALL USING (auth.jwt() ->> 'role' = 'secretaria');

CREATE POLICY "Authenticated can view external INEP data" ON external_inep_censo
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Secretaria can manage external INEP data" ON external_inep_censo
  FOR ALL USING (auth.jwt() ->> 'role' = 'secretaria');

CREATE POLICY "Authenticated can view external SETE/UFG data" ON external_sete_ufg_rotas
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Secretaria can manage external SETE/UFG data" ON external_sete_ufg_rotas
  FOR ALL USING (auth.jwt() ->> 'role' = 'secretaria');

-- Políticas de segurança para as tabelas de validação
CREATE POLICY "Authenticated can view validation reports" ON data_validation_reports
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Secretaria can manage validation reports" ON data_validation_reports
  FOR ALL USING (auth.jwt() ->> 'role' = 'secretaria');

CREATE POLICY "Authenticated can view validation alerts" ON data_validation_alerts
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Secretaria can manage validation alerts" ON data_validation_alerts
  FOR ALL USING (auth.jwt() ->> 'role' = 'secretaria');

-- Índices para melhor performance nas consultas de validação
CREATE INDEX idx_external_siconfi_rreo_governo_periodo ON external_siconfi_rreo(governo_id, exercicio, periodo);
CREATE INDEX idx_external_inep_censo_escola_ano ON external_inep_censo(escola_id, ano_censo);
CREATE INDEX idx_external_sete_ufg_rotas_cidade_codigo ON external_sete_ufg_rotas(cidade_id, rota_codigo);
CREATE INDEX idx_data_validation_reports_type_periodo ON data_validation_reports(validation_type, reference_period);
CREATE INDEX idx_data_validation_alerts_report_id ON data_validation_alerts(report_id);
CREATE INDEX idx_data_validation_alerts_severity ON data_validation_alerts(severity);