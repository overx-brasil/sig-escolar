# 🏛️ ARCH 01: Estrutura Super Admin & Consultores

## 📖 Descrição
O SigEscolar V2.0 utiliza uma arquitetura Multi-Tenant com um painel de controle centralizado para a Matriz (Super Admin) e um portal dedicado para franqueados/parceiros (Consultores).

## 👥 Papéis e Acessos

### 👑 Super Master (Matriz)
- **Objetivo:** Gestão de infraestrutura, billing e expansão.
- **Funcionalidades:**
  - **Console Matriz:** Visão global de MRR e consultores.
  - **Franquias:** Gestão de cotas de municípios e tokens de IA.
  - **Knowledge Ops (RAG):** Injeção de manuais MEC/FNDE via pgvector para nutrir a IA nacional.
  - **Marketplace ODS/ESG:** Biblioteca de projetos de prateleira para municípios.
  - **Monitor D.O.:** Varredura em tempo real via Querido Diário (OKBR).
  - **Credenciais APIs:** Gestão centralizada de chaves (MEC, Twilio, OpenAI, etc).

### 🤝 Consultor (Franqueado/Parceiro)
- **Objetivo:** Gestão operacional dos municípios sob sua responsabilidade.
- **Funcionalidades:**
  - **Painel de Operações:** Visão geral de saúde dos municípios.
  - **Meus Municípios:** Detalhamento de cada prefeitura parceira.
  - **Implantação:** Checklist e progresso de onboarding técnico.
  - **Relatórios:** Dashboards de performance e BI.
  - **Suporte:** Chamados e apoio técnico direto.

## 🔗 Sincronia de Navegação
A navegação é controlada pelo `AppSidebar` e sincronizada com o `SuperAdminPage` através de:
1. **useAuth:** Identifica o role (`super_master`, `desenvolvedor`, `consultor`).
2. **sidebarMenus.ts:** Define a estrutura do menu lateral por role.
3. **SuperAdminPage tabs:** Renderiza condicionalmente o conteúdo com base no papel e na URL.

## 🛡️ Segurança e Governança de Dados (RLS)
Para garantir o isolamento e a privacidade no modelo Multi-Tenant:
1. **Diretores e Professores:** Isolados ao nível da unidade (`school_id`).
2. **Consultores (Multi-Município):** Acesso validado via tabela associativa `partner_municipios`. A função SQL `is_consultor_of_municipio` assegura que os consultores visualizem apenas os dados das escolas/prefeituras de sua carteira operacional, abrangendo módulos como Planejamento, Vistorias e Alunos. O hook frontend `usePermissions` também foi ajustado para conceder visibilidade transversal (mas não edição direta sem contexto) para o papel `consultor`.
3. **Secretaria / Super Admin:** Acesso global irrestrito, validado pelas regras de `MASTER_ROLES`.

## 🛠️ Tecnologias Envolvidas
- **Supabase pgvector:** Memória de longo prazo para o RAG.
- **Supabase RLS:** Políticas de segurança em nível de linha (Row Level Security).
- **Lucide-react:** Iconografia premium.
- **Shadcn/UI:** Componentes de interface de alta fidelidade.
- **React Router:** Sincronia de estado via URL.

## ✅ Status de Implementação
- [x] Estrutura base de roles
- [x] Sincronia Sidebar/Tabs
- [x] Console Matriz (MVP)
- [x] Alimentação RAG (Simulação)
- [x] Módulo "Meus Municípios" (Consultor)
- [x] Módulo "Implantação" (Consultor)
- [x] Módulo "Relatórios & BI" (Consultor)
- [x] Módulo "Suporte Técnico" (Consultor)
- [x] Módulo "Billing & Cotas" (Financeiro)
- [x] Módulo "Gestão de Consultores" (Super Master)
- [x] Auditoria de Segurança RLS (Vistorias)
- [x] Acesso Transversal Multi-Tenant (Consultor RLS via partner_municipios)
- [x] Hook usePermissions para Consultores
