# 🔍 FUNC 10: Validação de Dados Externos

## 📖 Descrição
Sistema de validação e reconciliação entre dados de fontes governamentais oficiais (SICONFI, INEP, SETE/UFG) e dados locais do SIGESCOLAR, garantindo integridade, consistência e confiabilidade das informações para tomada de decisão e prestação de contas.

## 🔗 Conexões
- **Módulo:** [[MODULO_INDICADORES]], [[MODULO_TRANSPORTE]], [[MODULO_FISCAL]]
- **Integração:** [[INTEGRACAO_SICONFI]], [[INTEGRACAO_INEP]], [[INTEGRACAO_SETE_UFG]]
- **Leis Aplicadas:** [[LEI_02_TRACEID_LOGGING]], [[LEI_04_INDEXING_STRATEGY]], [[LEI_07_INTENTION_TESTS]]

## 🗄️ Migrations
```sql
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
```

## ⚡ Edge Functions
- `validate-siconfi-fiscal`: Compara RREO do SICONFI (Anexo 8) com despesas locais consolidadas
- `validate-inep-censo`: Compara matrículas do Censo Escolar INEP com alunos ativos no SIG
- `validate-sete-ufg`: Compara rotas do sistema SETE (UFG) com rotas locais de transporte
- `reconcile-data-differences`: Sugere ajustes baseados em regras de negócio
- `generate-validation-report`: Produz relatório de validação para gestão e auditoria

## 📱 UI Components
- `/validacao-dados`: Dashboard com status das validações, gráficos de divergência, centro de resolução
- `/validacao-dados/siconfi`: Comparação detalhada RREO vs Despesas Locais por categoria
- `/validacao-dados/inep`: Matrículas por série/etapa INEP vs Alunos Ativos
- `/validacao-dados/sete`: Sobreposição de rotas SETE vs Rotas Locais no mapa
- `/validacao-dados/relatorios`: Histórico de validações, exportação PDF/Excel

## ✅ Checklist de Implementação
- [x] Tabelas de dados externos criadas (verificada em supabase/migrations/20260504183011_func_10_validacao_dados_externos.sql)
- [x] Tabelas de validação e reconciliação criadas (verificada em supabase/migrations/20260504183011_func_10_validacao_dados_externos.sql)
- [x] Edge Function de validação SICONFI fiscal criada (supabase/functions/validate-siconfi-fiscal/index.ts)
- [ ] Edge Function de validação Censo INEP
- [ ] Edge Function de validação SETE/UFG transporte
- [ ] UI de dashboard de validação
- [ ] UI de comparação detalhada por fonte
- [ ] Sistema de alertas de divergência
- [ ] Geração de relatórios de validação
- [ ] Integração com calendário de validações periódicas

## 📊 Fluxo de Validação de Dados

```mermaid
flowchart TD
    A[Fontes Externas] --> B[SICONFI (Anexo 8 RREO)]
    A --> C[INEP (Censo Escolar)]
    A --> D[SETE/UFG (Rotas Transporte)]
    
    B --> E[Edge Function: validate-siconfi-fiscal]
    C --> E
    D --> E
    
    E --> F[Banco de Dados Local:<br/>despesas_locais, matriculas_ativas, rotas_locais]
    F --> G[Cálculo de Diferenças<br/>Valor e Percentual]
    
    G --> H{Status da Validação}
    H -->|Diferença < Tolerância| I[Status: Validado]
    H -->|Diferença >= Tolerância| J[Status: Divergência]
    
    I --> K[Registro em data_validation_reports<br/>status: 'validado']
    J --> K
    J --> L[Geração de Alertas<br/>em data_validation_alerts]
    
    K --> M[Dashboard de Validação<br/>/validacao-dados]
    L --> M
    
    M --> N[Ação do Usuário<br/>Investigar, Ajustar, Justificar]
    N --> O[Atualização de Dados Locais<br/>ou Solicitação de Correção Externa]
    O --> F
    
    style A fill:#e3f2fd,stroke:#1565c0,stroke-width:1px
    style B,C,D fill:#bbdefb,stroke:#1565c0,stroke-width:1px
    style E fill:#c8e6c9,stroke:#2e7d32,stroke-width:1px
    style F fill:#fff3e0,stroke:#ef6c00,stroke-width:1px
    style G,H fill:#ffecb3,stroke:#f57c00,stroke-width:1px
    style I,J fill:#a5d6a7,stroke:#33691e,stroke-width:1px
    style K,L fill:#bcaaa4,stroke:#6d4c41,stroke-width:1px
    style M,N,O fill:#d7ccc8,stroke:#5d4037,stroke-width:1px
```

## 🔗 Ligações com outras Funcionalidades
- [[FUNC_06_IEGM_Mapa_Interativo]] - Validação de indicadores educacionais
- [[FUNC_08_PME_PNE_Metas]] - Validação de metas contra dados oficiais
- [[FUNC_09_Transporte_Rural_Funding]] - Validação de elegibilidade com dados de transporte
- [[MOC_-_Framework_Tecnico]] - Aplicação das Leis de Validação (LEI_02, LEI_04, LEI_07)

---
*Funcionalidade FUNC_10: Validação de Dados Externos - Integridade dos Dados para Governança e Prestação de Contas*