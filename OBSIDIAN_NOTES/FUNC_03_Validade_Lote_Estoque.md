# 📦 FUNC 03: Validade, Lote e Fornecedor (Estoque)

## 📖 Descrição
Controle sanitário completo do estoque de merenda com rastreamento de lote, validade, fornecedor e alertas automáticos.

## 🔗 Conexões
- **Módulo:** [[MODULO_ESTOQUE]]
- **Integração:** [[INTEGRACAO_TWILIO_WHATSAPP]] (alertas)
- **Leis Aplicadas:** [[LEI_04_INDEXING_STRATEGY]], [[LEI_02_TRACEID_LOGGING]]

## 🗄️ Migrations
```sql
ALTER TABLE meal_inventory ADD COLUMN lote TEXT;
ALTER TABLE meal_inventory ADD COLUMN data_validade DATE;
ALTER TABLE meal_inventory ADD COLUMN fornecedor_id uuid REFERENCES suppliers(id);
ALTER TABLE meal_inventory ADD COLUMN nota_fiscal TEXT;
ALTER TABLE meal_inventory ADD COLUMN data_entrada DATE DEFAULT CURRENT_DATE;
ALTER TABLE meal_inventory ADD COLUMN temperatura_entrada NUMERIC(4,1);
ALTER TABLE meal_inventory ADD COLUMN condicao_entrega TEXT
  CHECK (condicao_entrega IN ('otima','boa','regular','recusada'));
ALTER TABLE meal_inventory ADD COLUMN recusado BOOLEAN DEFAULT false;
ALTER TABLE meal_inventory ADD COLUMN motivo_recusa TEXT;

CREATE TABLE meal_inventory_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id uuid REFERENCES meal_inventory(id),
  tipo TEXT CHECK (tipo IN ('vencimento_7d','vencimento_3d','vencido','lote_suspeito')),
  produto TEXT, lote TEXT, data_validade DATE,
  school_id uuid REFERENCES schools(id),
  resolvido BOOLEAN DEFAULT false,
  resolvido_em TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

## ⚡ Edge Functions
- `check-product-validity`: pg_cron diário 6h, alertas escalonados.

## 📱 UI Components
- `/merenda/estoque-validade`: Banner sticky, tabela completa, modal entrada com foto NF, score fornecedor.

## ✅ Checklist de Implementação
- [x] Migrations executadas (verificada em supabase/migrations/20260319220700_d02fb977-14a2-4e7f-a499-2193a9f563f3.sql e 20260407_9_critical_features.sql)
- [ ] Cron job de validação ativo
- [ ] UI de entrada de estoque com validação
- [ ] Score de fornecedor implementado
