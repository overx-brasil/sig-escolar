import type { ManualScreenshot } from "./manualUsuarioContent";

const STORAGE_BASE = "https://klacqncziyukwjzkscou.supabase.co/storage/v1/object/public/manual-screenshots";

export interface ManualSection {
  id: string;
  title: string;
  icon: string;
  content: string;
  screenshots?: ManualScreenshot[];
}

export const manualDesenvolvedorSections: ManualSection[] = [
  {
    id: "arquitetura",
    title: "Visão Geral da Arquitetura",
    icon: "🏗️",
    content: `
## Stack Tecnológico

| Camada | Tecnologia |
|--------|-----------|
| Frontend | React 18 + TypeScript (strict mode) |
| Bundler | Vite 5 |
| Estilos | Tailwind CSS (utility-first) |
| Componentes UI | shadcn/ui |
| Backend | Supabase (PostgreSQL + Auth + Edge Functions + Storage) |
| Roteamento | React Router v6 |
| Estado server-side | TanStack Query (React Query) |
| Gráficos | Recharts |
| PDFs | jsPDF + jsPDF-AutoTable |
| Ícones | Lucide React |
| IA | Google Gemini 2.5 Flash (via Edge Functions) |

## Estrutura de Pastas

\`\`\`
src/
├── pages/              # Páginas (1 arquivo = 1 rota)
├── components/
│   ├── ui/             # shadcn/ui (NÃO editar manualmente)
│   ├── layout/         # AppLayout, AppSidebar, AppHeader
│   ├── dashboard/      # Dashboards por perfil
│   └── [módulo]/       # Componentes agrupados por módulo
├── hooks/              # Custom hooks (usePermissions, useAuth, etc.)
├── lib/                # Utilitários puros (auditLog, exportCsv, validators)
├── config/             # Configurações (menus, roles, help, BNCC)
├── contexts/           # React Contexts (AuthContext)
├── integrations/
│   └── supabase/       # Client e Types (AUTO-GERADOS, NÃO editar)
supabase/
├── functions/          # Edge Functions (Deno/TypeScript)
│   └── _shared/        # Código compartilhado entre functions
├── migrations/         # Migrações SQL (NÃO editar diretamente)
└── config.toml         # Configuração do projeto
\`\`\`

## Fluxo de Dados

1. **Usuário** → React Component → \`useQuery\` / \`useMutation\`
2. **TanStack Query** → \`supabase.from('table').select()\`
3. **Supabase** → PostgreSQL (com RLS aplicado)
4. **Resposta** → Cache do React Query → Re-render do componente

Para operações sensíveis ou integrações externas:
1. **Component** → \`supabase.functions.invoke('function-name')\`
2. **Edge Function** → API externa (MEC, Gemini, etc.)
3. **Resposta** → Component
    `,
    screenshots: [
      {
        url: `${STORAGE_BASE}/dev-estrutura-anotado.jpg`,
        alt: "Estrutura de pastas do projeto SIG Escolar",
        caption: "Estrutura de pastas — pages, components, hooks e lib",
      },
    ],
  },
  {
    id: "convencoes",
    title: "Convenções de Código",
    icon: "📏",
    content: `
## Nomeação

| Contexto | Padrão | Exemplo |
|----------|--------|---------|
| Componentes React | PascalCase | \`StudentForm.tsx\` |
| Funções/variáveis | camelCase | \`handleSubmit\`, \`fetchStudents\` |
| Tabelas SQL | snake_case plural | \`students\`, \`pei_plans\` |
| Colunas SQL | snake_case | \`full_name\`, \`created_at\` |
| Constantes | UPPER_SNAKE_CASE | \`MAX_RETRY\`, \`API_BASE_URL\` |
| Tipos/Interfaces | PascalCase descritivo | \`StudentFormData\` |
| Hooks | camelCase com \`use\` | \`usePermissions\` |

## Idioma

- **Código** (variáveis, funções, componentes): **Inglês**
- **Interface** (labels, textos, mensagens): **Português do Brasil**
- **Comentários**: Português ou Inglês (consistente por arquivo)

## Formatação de Dados (padrão BR)

| Tipo | Interface | Banco |
|------|-----------|-------|
| Data | DD/MM/AAAA | ISO TIMESTAMPTZ |
| Moeda | R$ 1.234,56 | number |
| CPF | 000.000.000-00 | string (só números) |
| Telefone | (00) 00000-0000 | string (só números) |
| CEP | 00000-000 | string (só números) |

## Imports

\`\`\`typescript
// 1. Bibliotecas externas
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

// 2. Componentes UI
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

// 3. Componentes do projeto
import { PageTransition } from "@/components/ui/page-transition";

// 4. Hooks e utilitários
import { usePermissions } from "@/hooks/usePermissions";
import { supabase } from "@/integrations/supabase/client";
\`\`\`
    `,
  },
  {
    id: "padroes",
    title: "Padrões Obrigatórios",
    icon: "✅",
    content: `
## Permissões (RLS + Frontend)

Toda página deve verificar permissões ANTES de renderizar conteúdo sensível:

\`\`\`typescript
import { usePermissions } from "@/hooks/usePermissions";

const { can } = usePermissions();

// Verificar ação específica
if (can("students", "create")) {
  // Mostrar botão de criar
}
\`\`\`

**Regra**: Nunca confiar apenas em esconder botões. O backend (RLS) é a camada real de segurança.

## Auditoria

Toda operação CRUD deve registrar no log de auditoria:

\`\`\`typescript
import { logAudit } from "@/lib/auditLog";

// Após inserção
await logAudit("students", "INSERT", null, newStudent);

// Após atualização
await logAudit("students", "UPDATE", oldData, newData);

// Após exclusão
await logAudit("students", "DELETE", deletedData, null);
\`\`\`

## Tratamento de Erros

Usar \`QueryStateHandler\` para estados de loading/error/empty:

\`\`\`typescript
import { QueryStateHandler } from "@/components/QueryStateHandler";

<QueryStateHandler
  isLoading={isLoading}
  error={error}
  data={data}
  renderData={(data) => <MyComponent data={data} />}
/>
\`\`\`

Usar \`ErrorBoundary\` em volta de seções que podem falhar.

## Validação

\`\`\`typescript
import { validateCPF, validateEmail, validatePhone } from "@/lib/validators";

// Validar no frontend E no backend (constraints SQL + RLS)
if (!validateCPF(cpf)) {
  toast({ title: "CPF inválido", variant: "destructive" });
  return;
}
\`\`\`

## Exportação

Toda tabela de dados deve oferecer exportação CSV e PDF:

\`\`\`typescript
import { exportCsv } from "@/lib/exportCsv";
import { exportPdf } from "@/lib/exportPdf";
\`\`\`
    `,
  },
  {
    id: "banco",
    title: "Banco de Dados",
    icon: "🗄️",
    content: `
## Convenções SQL

- Sempre usar \`CREATE TABLE IF NOT EXISTS\`
- Migrações: \`ALTER TABLE ADD COLUMN IF NOT EXISTS\`
- **NUNCA** fazer \`DROP\` em produção
- Seeds: usar \`ON CONFLICT DO NOTHING\`
- Toda tabela deve ter: \`id UUID PRIMARY KEY DEFAULT gen_random_uuid()\`, \`created_at TIMESTAMPTZ DEFAULT now()\`

## RLS (Row Level Security)

Modelo de acesso por perfil:

| Perfil | Acesso |
|--------|--------|
| \`secretaria_educacao\` | Todos os dados da rede |
| \`desenvolvedor\` | Todos os dados (mapeado como secretaria no RLS) |
| \`diretor\` | Dados da própria escola |
| \`professor\` | Dados das suas turmas/alunos |
| \`pai_responsavel\` | Dados dos seus filhos |

## Tabelas Principais

- \`profiles\` — Perfis de usuário (referencia \`auth.users\`)
- \`schools\` — Escolas da rede
- \`students\` — Alunos
- \`classes\` — Turmas
- \`attendance\` — Frequência
- \`grades\` — Notas
- \`enrollments\` — Matrículas
- \`subjects\` — Disciplinas
- \`budget_programs\` — Programas orçamentários

## Tipos Auto-Gerados

O arquivo \`src/integrations/supabase/types.ts\` é **auto-gerado**. NUNCA edite manualmente.
Use-o para tipagem:

\`\`\`typescript
import type { Database } from "@/integrations/supabase/types";
type Student = Database["public"]["Tables"]["students"]["Row"];
\`\`\`
    `,
  },
  {
    id: "edge-functions",
    title: "Edge Functions",
    icon: "⚡",
    content: `
## Criando uma Edge Function

As Edge Functions ficam em \`supabase/functions/{nome}/index.ts\` e usam Deno.

\`\`\`typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/response.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { param } = await req.json();
    // Lógica aqui...

    return new Response(
      JSON.stringify({ data: result }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
\`\`\`

## Deploy

O deploy é **automático** ao salvar. Não é necessário rodar comandos manuais.

## Secrets

Chaves de API (Gemini, MEC) são configuradas como Secrets no painel.
Acessar via \`Deno.env.get("NOME_DA_SECRET")\`.

**NUNCA** colocar chaves de API no código frontend.

## Chamando do Frontend

\`\`\`typescript
const { data, error } = await supabase.functions.invoke("nome-da-funcao", {
  body: { param: "valor" },
});
\`\`\`
    `,
  },
  {
    id: "componentes",
    title: "Componentes Reutilizáveis",
    icon: "🧩",
    content: `
## shadcn/ui

Componentes base em \`src/components/ui/\`. Principais:

- \`Button\`, \`Card\`, \`Dialog\`, \`Sheet\`
- \`Table\`, \`Tabs\`, \`Accordion\`
- \`Input\`, \`Select\`, \`Textarea\`, \`Checkbox\`
- \`Toast\`, \`Badge\`, \`Tooltip\`
- \`Skeleton\`, \`ScrollArea\`, \`Separator\`

## Componentes Custom

| Componente | Uso |
|-----------|-----|
| \`PageTransition\` | Wrapper com animação fade-in para todas as páginas |
| \`AccessibilityBar\` | Barra de acessibilidade (contraste, tamanho fonte) |
| \`QueryStateHandler\` | Loading/Error/Empty states padronizados |
| \`ErrorBoundary\` | Captura erros de render e mostra fallback |
| \`EmptyState\` | Estado vazio com ícone + texto + ação |
| \`MecField\` | Campo com indicador de conformidade MEC |
| \`MetricCard\` | Card de métrica do dashboard |
| \`DashboardSkeleton\` | Skeleton para dashboards |
| \`TableSkeleton\` | Skeleton para tabelas |

## Padrão de Página

\`\`\`tsx
import { PageTransition } from "@/components/ui/page-transition";
import { AccessibilityBar } from "@/components/AccessibilityBar";

export default function MinhaPage() {
  return (
    <PageTransition>
      <AccessibilityBar />
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-foreground">Título</h1>
        {/* Conteúdo */}
      </div>
    </PageTransition>
  );
}
\`\`\`
    `,
  },
  {
    id: "fluxos",
    title: "Fluxos Importantes",
    icon: "🔄",
    content: `
## Autenticação

O \`AuthContext\` gerencia sessão, perfil e role:

\`\`\`typescript
import { useAuth } from "@/contexts/AuthContext";

const { session, profile, effectiveRole, loading } = useAuth();
\`\`\`

- Login via email/senha (Supabase Auth)
- Troca de senha obrigatória no primeiro acesso (\`ForcePasswordChange\`)
- Modal LGPD no primeiro login (\`LgpdConsentModal\`)
- Perfil \`pai_responsavel\` redireciona para \`/responsavel\`

## Permissões

\`\`\`typescript
import { usePermissions } from "@/hooks/usePermissions";
const { can, loading } = usePermissions();

// can(módulo, ação) → boolean
can("students", "view");    // pode ver alunos?
can("students", "create");  // pode criar?
can("students", "export");  // pode exportar?
\`\`\`

Sistema de 2 níveis:
1. \`role_permissions\` — permissões padrão por perfil
2. \`user_permissions\` — sobrescritas por usuário específico

## Geração de Documentos

\`\`\`typescript
import { exportPdf } from "@/lib/exportPdf";
import { pdfReportGenerator } from "@/lib/pdfReportGenerator";
\`\`\`

Template padrão: header (logo + rede + data) → corpo → rodapé (página + data + "Confidencial").

## Integração Gov/MEC

Sempre via Edge Function. Nunca chamar API externa do frontend.
Functions existentes: \`gov-cpf-validate\`, \`gov-cep-lookup\`, \`gov-cnpj-lookup\`, \`mec-test-connection\`, \`inep-indicators\`.
    `,
  },
  {
    id: "debug",
    title: "Guia de Debug",
    icon: "🐛",
    content: `
## Console e DevTools

- React Query DevTools: ativo em dev, mostra cache e estado das queries
- Console: erros de RLS aparecem como \`{code: "42501"}\`
- Network: verificar payload das requisições ao Supabase

## Componentes de Erro

| Componente | Quando usar |
|-----------|-------------|
| \`ErrorBoundary\` | Erro de render (componente quebrou) |
| \`QueryErrorHandler\` | Erro global de React Query |
| \`QueryStateHandler\` | Loading/Error/Empty por query |

## Erros Comuns

| Erro | Causa | Solução |
|------|-------|---------|
| \`42501\` | RLS bloqueando acesso | Verificar política RLS da tabela |
| \`23505\` | Violação de unique constraint | Verificar dados duplicados |
| \`23503\` | FK não encontrada | Verificar se registro referenciado existe |
| \`PGRST116\` | Nenhum resultado encontrado | Verificar filtros da query |
| 401 em Edge Function | Token inválido/expirado | Verificar \`verify_jwt\` no config |

## Logs de Auditoria

Consultar ações do sistema em \`/auditoria\`. Filtra por tabela, ação, usuário e período.

## Checklist de Debug

1. ✅ Verificar console do navegador
2. ✅ Verificar aba Network (status codes)
3. ✅ Verificar políticas RLS da tabela envolvida
4. ✅ Verificar se o perfil do usuário tem permissão
5. ✅ Testar com perfil \`desenvolvedor\` (acesso total)
6. ✅ Verificar logs da Edge Function (se aplicável)
    `,
    screenshots: [
      {
        url: `${STORAGE_BASE}/dev-admin-anotado.jpg`,
        alt: "Painel do Desenvolvedor com anotações",
        caption: "Painel Dev — métricas do sistema, checklist e monitoramento",
      },
    ],
  },
];
