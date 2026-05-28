# 🚌 FUNC 09: Transporte Rural e Elegibilidade de Funding

## 📖 Descrição
Cálculo de distância moradia-escola, identificação de escolas rurais (50%+ alunos) e elegibilidade para recursos federais (FUNDEB, PDDE Água, PDDE Campo).

## 🔗 Conexões
- **Módulo:** [[MODULO_TRANSPORTE]]
- **Conexão:** [[MODULO_MATRICULAS]], [[INTEGRACAO_FNDE]]
- **Leis Aplicadas:** [[LEI_04_INDEXING_STRATEGY]], [[LEI_02_TRACEID_LOGGING]]

## 🗄️ Migrations (Proposta)
```sql
ALTER TABLE students ADD COLUMN distancia_moradia NUMERIC(8,2); -- km
ALTER TABLE students ADD COLUMN zona_rural BOOLEAN DEFAULT false;

CREATE TABLE school_rural_status (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES schools(id) UNIQUE,
  pct_alunos_rurais NUMERIC(5,2),
  elegivel_fundeb BOOLEAN DEFAULT false,
  elegivel_pdde_agua BOOLEAN DEFAULT false,
  elegivel_pdde_campo BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

## ⚡ Edge Functions
- `calculate-rural-eligibility`: Calcula % rural, define elegibilidade, notifica secretaria.

## 📱 UI Components
- `/transporte/rural-funding`: Mapa distâncias, lista escolas rurais, badges elegibilidade, relatório FNDE.

## ✅ Checklist de Implementação
- [x] Coleta de dados de distância/zona (migrações executadas em supabase/migrations/20260407_9_critical_features.sql)
- [ ] Cálculo automático de elegibilidade
- [ ] UI de monitoramento de funding
- [ ] Alertas de elegibilidade perdida
