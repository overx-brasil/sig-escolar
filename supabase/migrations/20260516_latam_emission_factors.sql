-- ============================================================================
-- SCRIPT SQL: EXPANSÃO LATAM - NOVOS FATORES DE EMISSÃO REGIONAIS
-- ============================================================================

-- Inserir fatores para o CHILE (CL)
INSERT INTO emission_factors (id, name, scope, unit, factor, source, category, subcategory) VALUES
(101, 'Energía Eléctrica (Chile - Red Central)', 2, 'kWh', 0.0385, 'Ministerio de Energía Chile', 'ESCOPO 2', 'Rede Elétrica CL'),
(102, 'Diesel Transporte (Chile)', 1, 'Litros', 2.65, 'GHG Protocol Chile', 'ESCOPO 1', 'Combustão Móvel CL');

-- Inserir fatores para a COLÔMBIA (CO)
INSERT INTO emission_factors (id, name, scope, unit, factor, source, category, subcategory) VALUES
(201, 'Energía Eléctrica (Colombia - SIN)', 2, 'kWh', 0.164, 'UPME Colombia', 'ESCOPO 2', 'Rede Elétrica CO'),
(202, 'Gas Natural Residencial (Colombia)', 1, 'm³', 2.05, 'MinEnergía Colombia', 'ESCOPO 1', 'Combustão Estacionária CO');

COMMENT ON COLUMN emission_factors.source IS 'Fonte do fator (incluindo órgãos internacionais para LATAM)';
