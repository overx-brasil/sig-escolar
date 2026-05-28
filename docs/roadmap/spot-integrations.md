# Integrações SIG Escolar × Spot Virtual — Roadmap

> **Status geral:** Proposta técnica  
> **Data:** Março 2026  
> **Autor:** Equipe SIG Escolar

---

## Visão Geral da Plataforma Spot

| Conceito    | Descrição                                      |
|-------------|-------------------------------------------------|
| **Worlds**  | Salas virtuais 3D posicionáveis via API          |
| **Entities**| Objetos com propriedades programáveis            |
| **Threads** | Canais de chat integráveis                       |
| **REST API**| Uma Edge Function resolve tudo                   |

**Base URL:** `https://api.spot.io/v1` (autenticação via Bearer Token)

---

## Integrações Propostas

### 1. Chamada Automática por Presença no Mundo Virtual

| Campo          | Valor                                    |
|----------------|------------------------------------------|
| **Tags**       | 🇧🇷 Inédito no Brasil · ✅ Alta viabilidade |
| **Edge Function** | `spot-sync-attendance`               |
| **Status**     | 📋 Proposta                              |

**Descrição:** Professor entra na sala virtual do Spot → SIG registra presença automaticamente. Fim da chamada manual para aulas online ou híbridas.

**Tabelas necessárias:**
- `enrollments` — adicionar coluna `spot_user_id TEXT`
- `attendance` — adicionar coluna `source TEXT DEFAULT 'manual'` (valores: `manual`, `spot`, `qrcode`)

**Código de referência:**

```typescript
// supabase/functions/spot-sync-attendance/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

serve(async (req) => {
  const SPOT_TOKEN = Deno.env.get("SPOT_TOKEN");
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // 1. Buscar usuários presentes no World da turma
  const worldId = "WORLD_ID_DA_TURMA";
  const res = await fetch(`https://api.spot.io/v1/worlds/${worldId}/users`, {
    headers: { Authorization: `Bearer ${SPOT_TOKEN}` },
  });
  const { users } = await res.json();

  // 2. Para cada usuário presente, registrar frequência
  for (const user of users) {
    const { data: enrollment } = await supabase
      .from("enrollments")
      .select("student_id, class_id")
      .eq("spot_user_id", user.id)
      .single();

    if (enrollment) {
      await supabase.from("attendance").upsert({
        student_id: enrollment.student_id,
        class_id: enrollment.class_id,
        date: new Date().toISOString().split("T")[0],
        status: "present",
        source: "spot",
      }, { onConflict: "student_id,class_id,date" });
    }
  }

  return new Response(JSON.stringify({ synced: users.length }), { status: 200 });
});
```

---

### 2. Bot Edu no Chat do Spot

| Campo          | Valor                                        |
|----------------|----------------------------------------------|
| **Tags**       | 🤖 IA + Metaverso · 🏆 Diferenciação máxima  |
| **Edge Function** | `spot-edu-bot`                            |
| **Dependência**| Edge Function `ai-agent-chat` existente       |
| **Status**     | 📋 Proposta                                  |

**Descrição:** O assistente Edu do SIG passa a existir dentro do Spot. Diretor digita no canal "qual a frequência da turma 3A esta semana?" — o bot responde com dados reais do banco em segundos.

**Código de referência:**

```typescript
// supabase/functions/spot-edu-bot/index.ts
// Webhook recebe mensagens do Spot Thread
serve(async (req) => {
  const { thread_id, message, user } = await req.json();
  const SPOT_TOKEN = Deno.env.get("SPOT_TOKEN");

  // 1. Chamar ai-agent-chat para processar a pergunta
  const aiResponse = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/ai-agent-chat`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: message.text,
      userId: user.id,
      role: "diretor", // mapear do perfil SIG
    }),
  });
  const { response } = await aiResponse.json();

  // 2. Postar resposta no Thread do Spot
  await fetch(`https://api.spot.io/v1/threads/${thread_id}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SPOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text: response }),
  });

  return new Response("ok");
});
```

---

### 3. Painel de Risco de Evasão Visual

| Campo          | Valor                                      |
|----------------|--------------------------------------------|
| **Tags**       | 🎯 Alto impacto social · 🌐 World API      |
| **Edge Function** | `spot-risk-dashboard`                  |
| **Status**     | 📋 Proposta                                |

**Descrição:** Entidades no World do Spot mudam de cor automaticamente quando um aluno entra em risco. Um "painel" virtual na secretaria de educação fica vermelho quando há casos críticos — sem abrir o SIG.

**Tabelas necessárias:**
- `spot_entities` — nova tabela para mapear entidades Spot ↔ escolas/turmas

```sql
CREATE TABLE IF NOT EXISTS spot_entities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL, -- 'school', 'class', 'dashboard'
  spot_entity_id TEXT NOT NULL,
  spot_world_id TEXT NOT NULL,
  school_id UUID REFERENCES schools(id),
  class_id UUID REFERENCES classes(id),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);
```

**Código de referência:**

```typescript
// supabase/functions/spot-risk-dashboard/index.ts
// Chamado por cron ou trigger quando busca_ativa_cases muda
serve(async (req) => {
  const SPOT_TOKEN = Deno.env.get("SPOT_TOKEN");
  const supabase = createClient(/*...*/);

  // 1. Contar casos ativos por escola
  const { data: cases } = await supabase
    .from("busca_ativa_cases")
    .select("school_id, status")
    .eq("status", "aberto");

  const riskBySchool = cases.reduce((acc, c) => {
    acc[c.school_id] = (acc[c.school_id] || 0) + 1;
    return acc;
  }, {});

  // 2. Atualizar cor das entidades no Spot
  for (const [schoolId, count] of Object.entries(riskBySchool)) {
    const { data: entity } = await supabase
      .from("spot_entities")
      .select("spot_entity_id, spot_world_id")
      .eq("school_id", schoolId)
      .eq("entity_type", "dashboard")
      .single();

    if (entity) {
      const color = count >= 10 ? "#E74C3C" : count >= 5 ? "#F39C12" : "#1DB954";
      await fetch(`https://api.spot.io/v1/worlds/${entity.spot_world_id}/entities/${entity.spot_entity_id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${SPOT_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          properties: { color, label: `${count} casos ativos` },
        }),
      });
    }
  }

  return new Response(JSON.stringify({ updated: Object.keys(riskBySchool).length }));
});
```

---

### 4. Reunião de Pais com Dados Automáticos

| Campo          | Valor                                          |
|----------------|-------------------------------------------------|
| **Tags**       | 👨‍👩‍👧 Experiência inédita · 📱 Sem app extra     |
| **Edge Function** | `spot-parent-meeting`                      |
| **Status**     | 📋 Proposta                                    |

**Descrição:** Pai entra no World da escola para reunião. O SIG detecta a entrada e posta automaticamente no canal privado da reunião o boletim e frequência do filho — sem o professor precisar abrir nada.

**Tabelas necessárias:**
- `parent_student_links` — adicionar coluna `spot_user_id TEXT`

**Código de referência:**

```typescript
// supabase/functions/spot-parent-meeting/index.ts
// Webhook do Spot quando user entra no World
serve(async (req) => {
  const { world_id, user_id, event } = await req.json();
  if (event !== "user_joined") return new Response("ignored");

  const SPOT_TOKEN = Deno.env.get("SPOT_TOKEN");
  const supabase = createClient(/*...*/);

  // 1. Identificar o pai e o aluno
  const { data: link } = await supabase
    .from("parent_student_links")
    .select("student_id, students(full_name)")
    .eq("spot_user_id", user_id)
    .single();

  if (!link) return new Response("not a parent");

  // 2. Buscar dados do aluno (notas + frequência)
  const { data: grades } = await supabase
    .from("grades")
    .select("subject:subjects(name), score")
    .eq("student_id", link.student_id)
    .order("created_at", { ascending: false })
    .limit(10);

  const { data: attendance } = await supabase
    .from("attendance")
    .select("status")
    .eq("student_id", link.student_id);

  const total = attendance?.length || 1;
  const present = attendance?.filter(a => a.status === "present").length || 0;
  const freq = ((present / total) * 100).toFixed(1);

  // 3. Postar resumo no Thread da reunião
  const gradesList = grades?.map(g => `• ${g.subject.name}: ${g.score}`).join("\n") || "Sem notas";
  const message = `📊 **Resumo de ${link.students.full_name}**\n\n📈 Frequência: ${freq}%\n\n📝 Últimas notas:\n${gradesList}`;

  // Criar thread privado ou postar no existente
  await fetch(`https://api.spot.io/v1/worlds/${world_id}/threads`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SPOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: message,
      visibility: "private",
      participants: [user_id],
    }),
  });

  return new Response("ok");
});
```

---

### 5. Provisionamento Automático de Escola Virtual

| Campo          | Valor                                    |
|----------------|------------------------------------------|
| **Tags**       | 🌐 World API · 🏰 Moat competitivo       |
| **Edge Function** | `spot-provision-school`              |
| **Status**     | 📋 Proposta                              |

**Descrição:** Quando um município é cadastrado no SIG, uma Edge Function cria automaticamente a escola virtual no Spot — salas por turma, canal por série, entidades por escola. A escola digital nasce junto com a escola no sistema.

**Tabelas necessárias:**
- `spot_entities` (mesma tabela da integração 3)

**Código de referência:**

```typescript
// supabase/functions/spot-provision-school/index.ts
// Chamado por trigger quando nova escola é inserida
serve(async (req) => {
  const { school_id, school_name } = await req.json();
  const SPOT_TOKEN = Deno.env.get("SPOT_TOKEN");
  const supabase = createClient(/*...*/);

  // 1. Criar World para a escola
  const worldRes = await fetch("https://api.spot.io/v1/worlds", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SPOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name: school_name, template: "school_default" }),
  });
  const { id: worldId } = await worldRes.json();

  // 2. Buscar turmas da escola
  const { data: classes } = await supabase
    .from("classes")
    .select("id, name")
    .eq("school_id", school_id);

  // 3. Criar uma entidade (sala) para cada turma
  for (const cls of classes || []) {
    const entityRes = await fetch(`https://api.spot.io/v1/worlds/${worldId}/entities`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${SPOT_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: cls.name,
        type: "classroom",
        properties: { class_id: cls.id },
      }),
    });
    const entity = await entityRes.json();

    // 4. Salvar mapeamento
    await supabase.from("spot_entities").insert({
      entity_type: "class",
      spot_entity_id: entity.id,
      spot_world_id: worldId,
      school_id,
      class_id: cls.id,
    });
  }

  // 5. Salvar mapeamento da escola
  await supabase.from("spot_entities").insert({
    entity_type: "school",
    spot_entity_id: worldId,
    spot_world_id: worldId,
    school_id,
  });

  return new Response(JSON.stringify({ worldId, classes: classes?.length }));
});
```

---

## Pré-requisitos Comuns

| Requisito | Descrição |
|-----------|-----------|
| **SPOT_TOKEN** | Secret configurado nas Edge Functions via Lovable Cloud |
| **Mapeamento de usuários** | Coluna `spot_user_id` nas tabelas de enrollment e parent_student_links |
| **Mapeamento de entidades** | Tabela `spot_entities` para vincular Worlds/Entities ↔ escolas/turmas |
| **Webhooks Spot** | Configurar webhooks no painel Spot apontando para as Edge Functions |

---

## Priorização Sugerida

| Prioridade | Integração | Justificativa |
|:----------:|------------|---------------|
| 🥇 1 | Chamada automática | Maior ROI imediato — elimina trabalho manual diário |
| 🥈 2 | Bot Edu | Já tem `ai-agent-chat` pronto — menor esforço |
| 🥉 3 | Painel de risco | Visual e impactante — demonstração de valor social |
| 4 | Reunião de pais | Depende de onboarding de pais no Spot |
| 5 | Provisionamento | Depende de escala municipal e contrato Spot |

---

## Estimativa de Esforço

| Integração | Edge Functions | Tabelas/Colunas | Estimativa |
|------------|:--------------:|:---------------:|:----------:|
| Chamada automática | 1 | 2 colunas | 2-3 dias |
| Bot Edu | 1 | 0 | 1-2 dias |
| Painel de risco | 1 | 1 tabela | 2-3 dias |
| Reunião de pais | 1 | 1 coluna | 2-3 dias |
| Provisionamento | 1 | 1 tabela (reuso) | 3-4 dias |

---

*Documento gerado como roadmap técnico. Implementação sujeita a contrato com Spot Virtual e aprovação do município.*
