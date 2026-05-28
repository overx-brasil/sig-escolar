# 📊 FUNC 08: PME/PNE (Plano Municipal de Educação)

## 📖 Descrição
Gestão de metas do PME/PNE com auto-cálculo baseado em dados reais do SIG, relatório PDF e conexão com audiências.

## 🔗 Conexões
- **Módulo:** [[MODULO_INDICADORES]]
- **Conexão:** [[FUNC_07_Audiencia_Publica]], [[MODULO_MATRICULAS]], [[MODULO_PROFESSORES]]
- **Leis Aplicadas:** [[LEI_07_INTENTION_TESTS]], [[LEI_04_INDEXING_STRATEGY]]

## 🗄️ Migrations
```sql
CREATE TABLE pme_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES schools(id),
  numero_meta INT NOT NULL,
  descricao_meta TEXT NOT NULL,
  prazo_pne DATE, prazo_pme DATE,
  indicador TEXT, valor_base NUMERIC(8,2),
  valor_meta NUMERIC(8,2), valor_atual NUMERIC(8,2),
  pct_atingimento NUMERIC(5,2) GENERATED ALWAYS AS (
    CASE WHEN valor_meta > 0 THEN (valor_atual / valor_meta * 100) ELSE 0 END
  ) STORED,
  status TEXT CHECK (status IN ('no_prazo','atencao','critico','atingida','nao_iniciada')),
  responsavel TEXT, fonte_dado TEXT, ultima_atualizacao DATE, observacoes TEXT
);
```

## 📱 UI Components
- `/pme-pne`: Grid de metas, barra progresso, status, modal histórico, relatório PDF.

## ✅ Checklist de Implementação
- [x] Auto-cálculo de metas baseado em dados do SIG (tabela criada em supabase/migrations/20260407_9_critical_features.sql)
- [ ] UI de acompanhamento de metas
- [ ] Relatório PDF completo
- [ ] Integração com agendamento de audiências
