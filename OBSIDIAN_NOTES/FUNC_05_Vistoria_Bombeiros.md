# 🚒 FUNC 05: Vistoria Corpo de Bombeiros

## 📖 Descrição
Gestão de certificados de segurança contra incêndio com alertas de validade e integração com vistorias internas.

## 🔗 Conexões
- **Módulo:** [[MODULO_VISTORIAS]]
- **Conexão:** [[FUNC_04_Check_Condicoes_Local]] (template bombeiros)
- **Leis Aplicadas:** [[LEI_03_MIGRATION_DOWN]], [[LEI_02_TRACEID_LOGGING]]

## 🗄️ Migrations
```sql
CREATE TABLE fire_safety_certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES schools(id),
  numero_certificado TEXT UNIQUE,
  orgao_emissor TEXT DEFAULT 'Corpo de Bombeiros',
  data_emissao DATE,
  data_validade DATE NOT NULL,
  status TEXT CHECK (status IN ('valido','vencido','em_renovacao','pendente')),
  arquivo_url TEXT,
  check_id uuid REFERENCES facility_checks(id),
  created_at TIMESTAMPTZ DEFAULT now()
);
```

## ⚡ Edge Functions
- `check-fire-safety-alerts`: pg_cron diário, alertas 60d/30d/vencido.

## 📱 UI Components
- Tab "Segurança" em `/escolas/:id`: Card certificado, última vistoria, extintores, botão iniciar vistoria.

## ✅ Checklist de Implementação
- [x] Migration executada (verificada em supabase/migrations/20260407_9_critical_features.sql)
- [ ] Alertas de vencimento configurados
- [ ] UI de gestão de certificados
- [ ] Integração com vistorias internas
