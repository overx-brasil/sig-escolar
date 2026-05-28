# 👨‍🏫 FUNC 02: Avaliação Estágio Probatório (3 Anos)

## 📖 Descrição
Gestão completa do estágio probatório de professores com 8 dimensões de avaliação, workflow de assinaturas e alertas de prazos.

## 🔗 Conexões
- **Módulo:** [[MODULO_PROFESSORES]]
- **Conexão:** [[FUNC_08_PME_PNE_Metas]] (Meta formação)
- **Leis Aplicadas:** [[LEI_03_MIGRATION_DOWN]], [[LEI_06_RLS_GRANULAR]]

## 🗄️ Migrations
```sql
CREATE TABLE probation_schedule (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid REFERENCES teachers(id) UNIQUE,
  data_admissao DATE NOT NULL,
  data_fim_estagio DATE GENERATED ALWAYS AS (data_admissao + INTERVAL '3 years') STORED,
  avaliacao_1_prazo DATE GENERATED ALWAYS AS (data_admissao + INTERVAL '12 months') STORED,
  avaliacao_2_prazo DATE GENERATED ALWAYS AS (data_admissao + INTERVAL '24 months') STORED,
  avaliacao_3_prazo DATE GENERATED ALWAYS AS (data_admissao + INTERVAL '36 months') STORED,
  status_geral TEXT CHECK (status_geral IN ('em_estagio','aprovado','reprovado','exonerado'))
);

CREATE TABLE probation_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid REFERENCES teachers(id),
  avaliador_id uuid REFERENCES users_profile(id),
  periodo INT CHECK (periodo IN (1,2,3)),
  data_avaliacao DATE,
  -- 8 DIMENSÕES (score 1.0 a 10.0)
  pontualidade NUMERIC(4,1), assiduidade NUMERIC(4,1),
  disciplina NUMERIC(4,1), iniciativa NUMERIC(4,1),
  produtividade NUMERIC(4,1), qualidade_trabalho NUMERIC(4,1),
  relacionamento NUMERIC(4,1), conhecimento_tecnico NUMERIC(4,1),
  media_geral NUMERIC(4,2) GENERATED ALWAYS AS (
    (pontualidade+assiduidade+disciplina+iniciativa+
     produtividade+qualidade_trabalho+relacionamento+conhecimento_tecnico)/8
  ) STORED,
  pontos_fortes TEXT, areas_melhoria TEXT,
  plano_desenvolvimento TEXT, observacoes TEXT, resposta_avaliado TEXT,
  resultado TEXT CHECK (resultado IN ('aprovado','aprovado_ressalvas','reprovado','aguardando')),
  assinado_avaliador BOOLEAN DEFAULT false,
  assinado_avaliado BOOLEAN DEFAULT false,
  assinado_em TIMESTAMPTZ,
  status TEXT CHECK (status IN ('rascunho','em_revisao','assinado','homologado')),
  created_at TIMESTAMPTZ DEFAULT now()
);
```

## ⚡ Edge Functions
- `check-probation-deadlines`: pg_cron diário, alertas 30d/7d/vencido.

## 📱 UI Components
- `/professores/estagio-probatorio`: Timeline visual, formulário 8 sliders, PDF com QR Code.

## ✅ Checklist de Implementação
- [x] Migrations executadas (verificada em supabase/migrations/20260407_9_critical_features.sql)
- [ ] Edge Function pg_cron configurada
- [ ] UI de avaliação e timeline
- [ ] Geração de PDF assinado
