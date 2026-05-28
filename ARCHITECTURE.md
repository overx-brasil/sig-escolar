# 🏗️ ARCHITECTURE.md — SIG Escolar v3.0.0

> Documento de referência arquitetural para desenvolvedores, QA e stakeholders técnicos.
> Version: 3.0.0 | Revision: May 2026 | Author: SIG Escolar Core Engineering

---

## 1. Visão Geral

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (SPA)                       │
│  React 18 + TypeScript + Vite + Tailwind + shadcn/ui    │
│  ┌──────────┐ ┌──────────┐ ┌──────────────┐            │
│  │  Pages   │→│  Hooks   │→│ Supabase SDK │            │
│  │ (40+)    │ │ (TanStack│ │  (client.ts) │            │
│  │          │ │  Query)  │ │              │            │
│  └──────────┘ └──────────┘ └──────┬───────┘            │
└──────────────────────────────────┬──────────────────────┘
                                   │ HTTPS / WSS
┌──────────────────────────────────▼──────────────────────┐
│                  LOVABLE CLOUD (Supabase)                │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐  │
│  │ PostGres │ │   Auth   │ │ Storage  │ │  Edge Fns │  │
│  │ 141 tabs │ │  (email) │ │ 7 buckets│ │  32 funcs │  │
│  │ 344 RLS  │ │  +gov.br │ │          │ │  (Deno)   │  │
│  └──────────┘ └──────────┘ └──────────┘ └───────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## 2. Stack Tecnológico

| Camada          | Tecnologia               | Versão             |
| --------------- | ------------------------ | ------------------ |
| Framework       | React                    | 18.x               |
| Linguagem       | TypeScript               | 5.x (strict)       |
| Bundler         | Vite                     | 5.x                |
| Estilos         | Tailwind CSS             | 3.x                |
| Componentes UI  | shadcn/ui                | latest             |
| Estado servidor | TanStack Query           | 5.x                |
| Roteamento      | React Router             | 6.x                |
| Gráficos        | Recharts                 | 2.x                |
| PDFs            | jsPDF + jspdf-autotable  | —                  |
| Ícones          | Lucide React             | —                  |
| Backend         | Supabase (Lovable Cloud) | —                  |
| Edge Runtime    | Deno                     | —                  |
| IA              | Google Gemini 2.5 Flash  | via Edge Functions |
| Testes E2E      | Playwright               | —                  |
| Testes Unit     | Vitest + Testing Library | —                  |

---

## 3. Estrutura de Pastas

```
src/
├── pages/              # Páginas (uma por rota)
│   ├── professor/      # Sub-rotas do perfil professor
│   └── responsavel/    # Sub-rotas do perfil pai/responsável
├── components/
│   ├── ui/             # shadcn/ui (não editar diretamente)
│   ├── layout/         # AppLayout, Sidebar, Header, Breadcrumbs
│   ├── dashboard/      # Dashboards por perfil
│   ├── alunos/         # Componentes do módulo alunos
│   ├── ...             # Um diretório por módulo
│   └── admin-dev/      # Painel do desenvolvedor
├── hooks/              # Custom hooks (usePermissions, useAuth, etc.)
├── lib/                # Utilitários (exportCsv, validators, auditLog, etc.)
├── config/             # Constantes (sidebarMenus, userRoles, helpContent)
├── contexts/           # React Contexts (AuthContext)
├── integrations/
│   └── supabase/
│       ├── client.ts   # ⚠️ AUTO-GERADO — NÃO EDITAR
│       └── types.ts    # ⚠️ AUTO-GERADO — NÃO EDITAR
└── assets/             # Imagens e fontes

supabase/
├── config.toml         # Configuração do projeto
├── migrations/         # Migrações SQL (cronológicas)
└── functions/
    ├── _shared/        # Helpers compartilhados (CORS, response, auth)
    ├── ai-agent-chat/  # Assistente Edu (IA)
    ├── health-check/   # Endpoint de saúde do sistema
    ├── create-managed-user/ # Criação de usuários (admin)
    ├── seed-production/ # Seed de dados de produção (go-live)
    └── ...             # 32 funções no total
```

---

## 4. Fluxo de Dados

```
Usuário → Componente React → Hook (useQuery/useMutation)
  → Supabase SDK (client.ts) → PostgreSQL (RLS filtra por role/school)
  → Resposta → TanStack Query cache → Re-render
```

Para operações sensíveis:
```
Componente → supabase.functions.invoke("edge-fn-name")
  → Edge Function (Deno) → Service Role Key → DB sem RLS
  → Resposta filtrada → Frontend
```

---

## 5. Sistema de Permissões

### Modelo de dois níveis

1. **`role_permissions`** — Permissões padrão por perfil (role)
2. **`user_permissions`** — Sobrescritas customizadas por usuário

### Hook `usePermissions()`

```typescript
const { canView, canCreate, canEdit, canDelete, canExport } = usePermissions();
if (canView("alunos")) { /* renderizar */ }
```

### Perfis (roles)

| Role | Escopo | Descrição |
|------|--------|-----------|
| `secretaria_educacao` | Rede | Acesso total à rede municipal |
| `desenvolvedor` | Rede | Idem + painel dev |
| `diretor` | Escola | Gestão da escola vinculada |
| `secretario_escolar` | Escola | Matrículas, documentos, frequência |
| `coordenador_pedagogico` | Escola | Pedagógico, notas, planejamento |
| `professor` | Turmas | Chamada, notas, planejamento |
| `nutricionista` | Rede | Cardápio, estoque, PNAE |
| `bibliotecario` | Escola | Biblioteca, acervo, empréstimos |
| `coordenador_transporte` | Rede | Rotas, veículos, viagens |
| `contador` | Rede | Financeiro, relatórios |
| `monitor` | Escola | Frequência, comunicados |
| `pai_responsavel` | Filhos | Visualização de dados dos filhos |
| `presidente_cae` | Rede | Merenda, fiscalização |
| `conselheiro_fundeb` | Rede | FUNDEB, financeiro, fiscalização |

### RLS (Row Level Security)

- **344 políticas** ativas em **141 tabelas**
- O nó mestre `super_master` visualiza e delega Franquias (Limites de cotas de implantação B2B).
- `consultores` gerenciam as Redes de `tenants` (Municípios) que operam abaixo deles, garantindo que os dados de uma Prefeitura A não vazem para a Prefeitura B do mesmo ou de outro consultor.
- Demais perfis (Secretarias/Escolas) filtram por `tenant_id`, `school_id` ou `student_id`.
- Função auxiliar: `get_user_role(auth.uid())` — retorna role sem recursão
- Isolamento Top-Down: Multicontas de Consultores isoladas a nível de *Row Level Security*.

---

## 6. Módulos Funcionais

| # | Módulo | Rota | Tabelas Principais |
|---|--------|------|--------------------|
| 1 | Dashboard | `/` | profiles, schools, students, attendance |
| 2 | Escolas | `/escolas` | schools |
| 3 | Alunos | `/alunos` | students |
| 4 | Professores | `/professores` | teachers |
| 5 | Turmas | `/turmas` | classes, class_schedule |
| 6 | Matrículas | `/matriculas` | enrollments, pre_enrollments |
| 7 | Frequência | `/frequencia` | attendance |
| 8 | Notas | `/notas` | grades, subjects |
| 9 | Avaliações | `/avaliacoes` | assessments, question_bank |
| 10 | Inclusão | `/inclusao` | pei_plans, aee_sessions, inclusion_profiles |
| 11 | Saúde Mental | `/saude-mental` | mental_health_screenings, mental_health_referrals |
| 12 | Merenda | `/merenda` | food_inventory, food_movements, meal_servings |
| 13 | Cardápio | `/cardapio` | menu_items, meal_acceptability |
| 14 | Transporte | `/transporte` | transport_routes, transport_vehicles, transport_students |
| 15 | Biblioteca | `/biblioteca` | library_books, book_loans, library_reservations |
| 16 | Fardamento | `/fardamento` | uniform_items, uniform_distributions |
| 17 | Financeiro | `/financeiro` | financial_transactions, budget_programs |
| 18 | FUNDEB | `/fundeb` | students (cálculos), budget_programs |
| 19 | Comunicados | `/comunicados` | communications |
| 20 | Busca Ativa | `/busca-ativa` | busca_ativa_cases, busca_ativa_actions |
| 21 | Documentos | `/documentos` | document_generation_log |
| 22 | Calendário | `/calendario` | calendar_events |
| 23 | Relatórios | `/relatorios` | Agregações multi-tabela |
| 24 | ESG | `/esg` | carbon_footprint, carbon_inventory, sustainability_goals |
| 25 | Contratos | `/contratos` | contracts, bidding_processes, contract_addendums |
| 26 | Patrimônio | `/patrimonio` | school_assets, asset_maintenance, asset_transfers |
| 27 | Auditoria | `/auditoria` | audit_log |
| 28 | Usuários | `/usuarios` | profiles, role_permissions, user_permissions |
| 29 | Configurações | `/configuracoes` | institution_config, alert_configs |
| 30 | Indicadores | `/indicadores-inep` | inep_indicators |
| 31 | MEC | `/mec-gestao-presente` | mec_sync tables |
| 32 | LGPD | `/lgpd-compliance` | lgpd_* tables |
| 33 | ECA Digital | `/eca-digital` | eca_* tables |
| 34 | Conselhos | `/conselhos` | council_members, council_documents |
| 35 | Planejamento | `/planejamento` | lesson_plans |
| 36 | Monitor APIs | `/api-monitor` | api_health_checks |
| 37 | Painel Dev | `/admin-dev` | ai_agent_usage_log, ai_credits, production_checklist |
| 38 | Recursos Federais | `/recursos-federais` | budget_programs |
| 39 | Currículo Computação | `/curriculo-computacao` | cieb_axes, cieb_skills |
| 40 | Franquias & Cotas | `/super-admin` | franchises, tenant_quotas, billing_subscriptions |
| 41 | Knowledge Ops (RAG) | `/super-admin` | knowledge_documents, document_embeddings (pgvector) |

---

## 7. Edge Functions (32)

| Função | Tipo | Descrição |
|--------|------|-----------|
| `ai-agent-chat` | IA | Assistente Edu — chat contextual com dados da rede |
| `generate-ai-report` | IA | Geração de laudos PEI/inclusão via Gemini |
| `create-managed-user` | Auth | Criação/reset de usuários pelo admin |
| `health-check` | Infra | Verificação de saúde do sistema |
| `seed-production` | Infra | Seed de dados de produção (admin, disciplinas, calendário) |
| `notify-parent-attendance` | Notif | Notifica pais sobre frequência |
| `send-whatsapp-queue` | Notif | Processa fila de WhatsApp via Twilio |
| `check-dropout-risk` | Análise | Predição de risco de evasão |
| `predict-dropout-risk` | Análise | Modelo preditivo de evasão |
| `check-overdue-books` | Alerta | Verifica livros com empréstimo vencido |
| `check-school-alerts` | Alerta | Verifica alertas configurados por escola |
| `get-parent-student-data` | Query | Dados do aluno para o perfil pai |
| `optimize-routes` | Geo | Otimização de rotas de transporte (Haversine) |
| `seed-demo-data` | Dev | Seed de dados de demonstração |
| `seed-teachers` | Dev | Seed de professores |
| `seed-users` | Dev | Seed de usuários |
| `import-microdados` | Dados | Importação de microdados INEP |
| `inep-indicators` | Dados | Consulta indicadores INEP |
| `mec-test-connection` | MEC | Teste de conexão com APIs MEC |
| `gov-*` (10 funções) | Gov | Integrações gov.br (CPF, CEP, CNPJ, CadÚnico, etc.) |
| `govbr-auth-*` (2 funções) | Auth | Autenticação via gov.br (OAuth2) |

---

## 8. Padrões Obrigatórios

### Auditoria
```typescript
import { logAudit } from "@/lib/auditLog";
await logAudit({ action: "CREATE", table_name: "students", record_id: id, module: "alunos", new_values: data });
```

### Tratamento de Erros
- Componentes: `<ErrorBoundary>` + `<QueryStateHandler>`
- Edge Functions: `try/catch` + `errorResponse()` do `_shared/response.ts`

### Exportação
- CSV: `exportCsv(data, filename)`
- PDF: `exportPdf(...)` com template padronizado (header, corpo, rodapé)

### Validação
- Frontend: `validators.ts` (CPF, email, phone, required)
- Backend: RLS + constraints SQL + Zod em Edge Functions

---

## 9. Guia de Debug por Camada

| Camada | Ferramenta | O que verificar |
|--------|-----------|----------------|
| **UI** | Console do navegador | Erros React, warnings |
| **Dados** | React Query DevTools | Cache, estado das queries |
| **Rede** | Network tab | Status HTTP, payloads |
| **RLS** | Supabase logs | Políticas rejeitando acesso |
| **Edge Functions** | `edge_function_logs` | Erros de runtime, timeouts |
| **Banco** | SQL direto | Dados ausentes, constraints |
| **Auth** | Supabase Auth logs | Tokens, sessões |

### Checklist de Debug

1. ✅ O usuário está autenticado?
2. ✅ O perfil (role) tem permissão para o módulo?
3. ✅ A RLS permite a operação para este school_id?
4. ✅ Os dados existem no banco?
5. ✅ A Edge Function retorna 200?
6. ✅ O TanStack Query está cacheando dados antigos?

---

## 10. Segurança

- **RLS**: 344 políticas ativas, 0 vulneráveis (blindagem Lote 9)
- **Auth**: Email + senha, gov.br OAuth2
- **Dados sensíveis**: CPF, CID, medicações — filtrados por `canViewSensitiveData()`
- **IA**: Gemini via Edge Function, nunca expor API key
- **LGPD**: Modal de consentimento no primeiro login
- **Auditoria**: Toda operação CRUD logada em `audit_log`

---

## 11. Storage Buckets

| Bucket | Público | Uso |
|--------|---------|-----|
| `student-photos` | ❌ | Fotos dos alunos (Acesso Restrito/Tokens Temporários) |
| `institutional-assets` | ✅ | Logo e assets da instituição |
| `expense-quotes` | ❌ | Cotações de despesas |
| `medical-reports` | ❌ | Laudos médicos (PcD) |
| `vaar-evidence` | ❌ | Evidências VAAR |
| `invoice-files` | ❌ | Notas fiscais |
| `pre-enrollment-docs` | ❌ | Documentos pré-matrícula |

---

---

## 12. Testes

### Testes Unitários (Vitest)

```bash
npm test
```

Cobrem: validadores (CPF, email), cálculos financeiros (FUNDEB), geolocalização (Haversine), ESG, Índice de Qualidade (IQE).

### Testes E2E (Playwright)

```bash
npx playwright test
```

| Arquivo | Cobertura |
|---------|-----------|
| `e2e/login.spec.ts` | Login, toggle senha, credenciais inválidas, gov.br |
| `e2e/public-pages.spec.ts` | Landing, privacidade, pré-matrícula, 404 |
| `e2e/navigation.spec.ts` | Redirect de rotas protegidas para login |
| `e2e/validation-and-a11y.spec.ts` | Validação docs/selos, labels, teclado |

---

## 13. Checklist de Produção

O sistema inclui uma checklist de go-live persistida no banco (`production_checklist`), acessível via **Painel Dev → Produção**. Cobre:

- **Segurança**: HIBP, Rate Limiting, Email Confirmation, RLS
- **Infraestrutura**: Backups, Instance Size, Domínio, E-mail
- **Dados**: Seed de produção, Admin user
- **Compliance**: LGPD modal, DPO
- **Monitoring**: Health-check, Alertas

O seed de produção (`seed-production`) cria automaticamente: usuário admin, 22 disciplinas BNCC e calendário letivo completo.

---

## 14. As 11 Leis Invioláveis do SigEscolar (The 11 Inviolable Laws)

A espinha dorsal ética, tecnológica e jurídica deste software. Nenhuma lei pode ser violada.

1. **Lei I — ZOD ABSOLUTO (Input Validation):** "Nenhuma string atinge o Supabase sem ser rasgada na malha de tipagem e limites do Zod."
2. **Lei II — OMNIPRESENT TRACEID (Audit Logging):** "Cada requisição crítica ou alteração material no município será rastreada nominalmente com IP e geolocalização exata no audit log."
3. **Lei III — MOCKS SÃO TEMPORÁRIOS (Data Integrity):** "A inserção em massa substitui rapidamente as abstrações matemáticas. Carga oficial via ferramentas De/Para é obrigatória. Mocks proibidos em produção."
4. **Lei IV — INTELLIGENT CACHING (Performance & Resilience):** "O usuário do Estado sofre com internet no interior. Requisições duplicadas são proibidas. Tudo usa TanStack Query com matriz de staleTime rigorosa."
5. **Lei V — RLS CLOSED BY DEFAULT (Security):** "Tudo é privado. O programador precisa lutar para justificar abrir uma chave. RLS é a fundação do isolamento multi-tenant."
6. **Lei VI — IMMACULATE GLASS DESIGN (Lúcid Art):** "A estética é governança. Interfaces cinzas cartoriais estão extintas. Obrigatório 3 estados (loading/error/empty) e Glassmorphism responsivo."
7. **Lei VII — TOTAL INTEGRATION (Gov.br & MEC):** "Repetir o trabalho do estado federal é amadorismo. Usa-se APIs oficiais (ViaCEP, Receita Federal, Inep) em vez de validações redundantes."
8. **Lei VIII — INTENTION TESTS & CI/CD (Quality):** "O código do SIG protege informações sigilosas. Testes mapeiam falsos positivos antes do deploy contínuo (Playwright/Vitest)."
9. **Lei IX — EXPORTS WITH LEGAL VALUE (Document Integrity):** "Nada no SigEscolar existe apenas na tela. Uma nota ou prestação de contas deve se chancelar em arquivos universais autenticados com SHA-256."
10. **Lei X — PERPETUAL FALLBACK (Resilience):** "A dependência da nuvem e intermitência nas escolas requer falhas graciosas. Se a conexão sumir, a UI preserva o estado informando o perigo."
11. **Lei XI — PROSPERITY MACHINE (JEPA / World Model):** "A IA (Edu) não atua por 'Auto-Regressão Linguística Cega'. O motor cria um *World Model* dos dados reais do município (população, IDEB, caixa) projetando o plano estratégico de Estado."

---

## 15. Status de Implementação: Módulo Trilhas de Habilidades (Quark SIG)

Abaixo, a conformidade do novo módulo com as 11 Leis Invioláveis:

| Lei | Status | Implementação |
|---|---|---|
| I. Zod Absoluto | ✅ | 7 schemas Zod aplicados na Edge Function `process-step-completion`. |
| II. TraceId Onipresente | ✅ | Logs estruturados JSON e emissão de xAPI statements (IEEE 9274.1.1). |
| III. Mocks são Temporários | ✅ | Migration 126 inclui Seed oficial BNCC + CASEL. Sem placeholders. |
| IV. Caching Inteligente | ✅ | 18 índices em colunas de filtro e partial indexes para performance. |
| V. RLS Fechado por Padrão | ✅ | 20 policies em 13 tabelas. Comentários `data_residency` aplicados. |
| VI. Glass Design | ✅ | Implementado no `SoftSkillsPassportPage.tsx` (Lúcid Art). |
| VII. Integração Gov.br | ✅ | Badges com `alignment` para URLs oficiais da Base Nacional (BNCC). |
| VIII. Intention Tests | ⏳ | Cobertura de testes unitários e E2E agendada para próxima sprint. |
| IX. Exportações Legais | ✅ | `badge_assertions` com hash SHA-256 e suporte a Open Badges 3.0. |
| X. Fallback Perpétuo | ✅ | Idempotência via `UNIQUE` constraints e fallback de IA gracioso. |
| XI. World Model (JEPA) | ✅ | Feedbacks gerados via Gemini contextualizados com dados do SIG. |
| XI. World Model (JEPA) | ✅ | Feedbacks gerados via Gemini contextualizados com dados do SIG. |

---

## 16. Welcoming Language Dictionary (UX Writing)

Para atender usuários com baixa maturidade digital (secretarias e escolas), o SigEscolar v3.0 adota uma camada de **Linguagem Acolhedora**.

### Dicionário de Tradução Oficial:
| Nunca Mostrar (Jargão) | Sempre Mostrar (Humanizado) |
|---|---|
| Corpo Discente | Nossos Alunos |
| Discente / Docente | Aluno / Professor |
| Novo Registro / Submit | Adicionar Aluno / Salvar [ação específica] |
| Auditoria / TraceId | Conferência / Segurança |
| Risco Institucional | Proteção contra Problemas |
| Gestão Dimensional | Resumo Completo |
| Micro-certificações | Diplomas e Conquistas |
| Erro 403 Forbidden | Você não tem permissão. Fale com o administrador. |
| Session timeout / 401 | Por segurança, sua sessão expirou. Faça login novamente. |
| null / undefined / NaN | – ou Não informado |
| 500 Internal Server Error | Algo deu errado. Nossa equipe foi notificada. |
| Jurisdicionado | Escola ou Município |
| Execução orçamentária | Como o dinheiro está sendo usado |
| CAPAG | Situação financeira do município (CAPAG) |

### Voz da IA Edu:
- Direta, acolhedora e não robótica. Fala sobre as consequências para os alunos, não apenas compliance. Nunca diz "não posso ajudar" — redireciona para o que pode fazer.

---

*Atualizado em: Maio de 2026 — Global ODS Intelligence Milestone (Version 3.0.0)*
