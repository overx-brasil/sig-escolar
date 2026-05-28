# 🗺️ FUNC 06: IEG-M (TCE-SP) + Mapa Interativo

## 📖 Descrição
Importação automática de dados IEG-M do TCE-SP com mapa coroplético interativo e plano de melhoria por indicador.

## 🔗 Conexões
- **Módulo:** [[MODULO_INDICADORES]]
- **Integração:** [[INTEGRACAO_TCE_SP]]
- **Leis Aplicadas:** [[LEI_02_TRACEID_LOGGING]], [[LEI_08_CACHE_STRATEGY]]

## 🗄️ Migrations
```sql
CREATE TABLE iegm_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  municipio_cod TEXT NOT NULL,
  municipio_nome TEXT NOT NULL,
  ano INT NOT NULL,
  d_educacao NUMERIC(3,1), d_saude NUMERIC(3,1),
  d_planejamento NUMERIC(3,1), d_gestao_fiscal NUMERIC(3,1),
  d_defesa_civil NUMERIC(3,1), d_meio_ambiente NUMERIC(3,1),
  d_governanca_ti NUMERIC(3,1),
  conceito_geral TEXT CHECK (conceito_geral IN ('A','B','C','D','E')),
  score_geral NUMERIC(4,2),
  fonte TEXT DEFAULT 'TCE-SP',
  imported_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (municipio_cod, ano)
);
```

## ⚡ Edge Functions
- `import-iegm-data`: Importação TCE-SP, Zod validation, upsert.

## 📱 UI Components
- `/indicadores-iegm`: Gauge score, radar chart 7 dimensões, mapa Leaflet, plano de melhoria.

## ✅ Checklist de Implementação
- [x] Importação automática de dados TCE-SP (verificada em supabase/migrations/20260407_9_critical_features.sql)
- [ ] Mapa coroplético Leaflet
- [ ] Plano de melhoria automático
- [ ] Alertas de conceito baixo
