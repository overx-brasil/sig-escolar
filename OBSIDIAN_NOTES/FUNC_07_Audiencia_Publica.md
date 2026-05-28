# 🎙️ FUNC 07: Audiência Pública

## 📖 Descrição
Gestão completa de audiências públicas com modo Ao Vivo, ata digital, deliberações em tempo real e PDF autenticado.

## 🔗 Conexões
- **Módulo:** [[MODULO_AUDITORIA]]
- **Conexão:** [[FUNC_08_PME_PNE_Metas]] (agendamento PME)
- **Leis Aplicadas:** [[LEI_01_ZOD_VALIDATION]], [[LEI_03_MIGRATION_DOWN]]

## 🗄️ Migrations
```sql
CREATE TABLE public_hearings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES schools(id),
  tipo TEXT CHECK (tipo IN (
    'pme_avaliacao','pne_metas','orcamento_fundeb_mde',
    'infraestrutura','seguranca','tecnologia','assembleia_geral'
  )),
  titulo TEXT NOT NULL, descricao TEXT,
  data_audiencia TIMESTAMPTZ NOT NULL,
  local TEXT, modo TEXT CHECK (modo IN ('presencial','online','hibrido')),
  link_online TEXT,
  pauta JSONB, -- [{item, responsavel, tempo_estimado_min, discutido: bool}]
  status TEXT CHECK (status IN ('agendada','em_andamento','realizada','cancelada')),
  quorum_esperado INT, quorum_presente INT,
  ata_texto TEXT, ata_aprovada BOOLEAN DEFAULT false,
  deliberacoes JSONB, -- [{titulo, decisao, responsavel, prazo}]
  arquivos_urls JSONB,
  created_by uuid REFERENCES users_profile(id),
  created_at TIMESTAMPTZ DEFAULT now()
);
```

## 📱 UI Components
- `/audiencia-publica`: Lista, criar (modal), modo Ao Vivo (checklist), editor de ata, PDF com QR Code.

## ✅ Checklist de Implementação
- [x] CRUD de audiências (tabela criada em supabase/migrations/20260407_9_critical_features.sql)
- [ ] Modo "Ao Vivo" para registro em tempo real
- [ ] Geração de ata com QR Code
- [ ] Publicação automática em documentos
