# 🏫 FUNC 04: Check de Condições do Local

## 📖 Descrição
Vistorias digitais mobile-first com templates dinâmicos, score calculado em tempo real e mapa de calor escolar.

## 🔗 Conexões
- **Módulo:** [[MODULO_VISTORIAS]]
- **Conexão:** [[FUNC_05_Vistoria_Bombeiros]] (usa template bombeiros)
- **Leis Aplicadas:** [[LEI_07_INTENTION_TESTS]], [[LEI_01_ZOD_VALIDATION]]

## 🗄️ Migrations
```sql
CREATE TABLE facility_check_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo_check TEXT UNIQUE NOT NULL,
  nome TEXT, descricao TEXT,
  itens JSONB -- [{key, label, obrigatorio: bool, peso: int}]
);

CREATE TABLE facility_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES schools(id),
  tipo_check TEXT NOT NULL,
  inspetor_id uuid REFERENCES users_profile(id),
  data_check DATE DEFAULT CURRENT_DATE,
  turno TEXT CHECK (turno IN ('manha','tarde','noite')),
  itens_check JSONB NOT NULL, -- [{item, ok: bool, obs: text, foto_url: text}]
  score_total NUMERIC(5,2),
  resultado TEXT CHECK (resultado IN ('aprovado','aprovado_ressalvas','reprovado','emergencia')),
  plano_acao TEXT,
  prazo_correcao DATE,
  assinado BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

## 📱 UI Components
- `/escolas/vistoria`: Mobile-first, um item por tela, foto obrigatória, PDF com QR Code.

## ✅ Checklist de Implementação
- [x] Templates seed inseridos (cozinha, bombeiros, banheiros, sala de aula) - verificados em supabase/migrations/20260407_9_critical_features.sql
- [ ] UI mobile-first de vistoria
- [ ] Geração de PDF com QR Code
- [ ] Mapa de calor escolar
