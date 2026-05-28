# 🍽️ FUNC 01: Cardápio via WhatsApp para Pais

## 📖 Descrição
Envio automático do cardápio semanal via WhatsApp para todos os responsáveis, com aprovação do nutricionista e rastreabilidade PNAE.

## 🔗 Conexões
- **Módulo:** [[MODULO_MERENDA]]
- **Integração:** [[INTEGRACAO_TWILIO_WHATSAPP]]
- **Leis Aplicadas:** [[LEI_01_ZOD_VALIDATION]], [[LEI_02_TRACEID_LOGGING]]

## 🗄️ Migrations
```sql
ALTER TABLE meal_items ADD COLUMN whatsapp_approved BOOLEAN DEFAULT false;
ALTER TABLE meal_items ADD COLUMN whatsapp_approved_by uuid REFERENCES users_profile(id);
ALTER TABLE meal_items ADD COLUMN whatsapp_approved_at TIMESTAMPTZ;

CREATE TABLE whatsapp_cardapio_sends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES schools(id),
  semana_inicio DATE NOT NULL,
  semana_fim DATE NOT NULL,
  cardapio_json JSONB NOT NULL,
  mensagem_texto TEXT,
  enviado_por uuid REFERENCES users_profile(id),
  total_destinatarios INT DEFAULT 0,
  total_entregues INT DEFAULT 0,
  total_erros INT DEFAULT 0,
  status TEXT CHECK (status IN ('processando','concluido','erro')),
  created_at TIMESTAMPTZ DEFAULT now()
);
```

## ⚡ Edge Functions
- `send-cardapio-whatsapp`: Busca cardápio aprovado, monta mensagem, envia via Twilio.

## 📱 UI Components
- `/cardapio/enviar-whatsapp`: Seletor de semana, preview bolha, badge aprovação, progress bar realtime.

## ✅ Checklist de Implementação
- [x] Migration executada (verificada em supabase/migrations)
- [x] Edge Function criada (supabase/functions/send-cardapio-whatsapp/index.ts)
- [x] UI de envio implementada
- [ ] Testes de integração Twilio