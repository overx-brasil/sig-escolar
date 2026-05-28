# 🎓 SIG Escolar V2.0 — Sistema de Gestão Escolar

> Sistema completo de gestão educacional para redes municipais de ensino, com IA integrada, conformidade LGPD e modelo preditivo de evasão.

**🔒 Projeto privado** — Repositório não público.

[![License](https://img.shields.io/badge/license-proprietary-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E?logo=supabase)](https://supabase.com/)

---

## 📋 Visão Geral

O **SIG Escolar** é uma plataforma SaaS de gestão escolar desenvolvida para prefeituras e redes municipais de ensino. Com **39 módulos funcionais** e **13 perfis de usuário**, o sistema cobre 100% da operação escolar: do acadêmico ao financeiro, com conformidade regulatória nativa (LGPD, MEC, FUNDEB, PNAE).

### 🎯 Público-Alvo
- **Prefeituras municipais** (500–10.000 alunos)
- **Secretarias de Educação**
- **Escolas públicas** (ensino infantil ao fundamental)
- **Conselhos municipais** (CAE, FUNDEB, CAE-PNAE)

---

## ✨ Diferenciais

| Feature | Descrição |
|---------|-----------|
| 🤖 **Assistente IA (Edu)** | Chat contextual com dados da rede via Google Gemini 2.5 Flash |
| 📊 **Modelo Preditivo de Evasão** | Identifica alunos em risco com base em frequência, notas e contexto socioeconômico |
| 🔒 **Conformidade LGPD Nativa** | Consentimento, auditoria e controle de dados sensíveis |
| 🏛️ **Integração MEC/FUNDEB** | Cálculos automáticos e relatórios para prestação de contas |
| 🍽️ **Gestão PNAE Completa** | Cardápio, estoque, prestação de contas e aceitabilidade |
| 🚌 **Transporte Escolar** | Rotas, veículos, otimização geoespacial e atendimento |
| 📚 **Biblioteca Integrada** | Acervo, empréstimos e reservas |
| ♿ **Inclusão e Saúde Mental** | PEI, AEE, triagens e encaminhamentos |
| 🌱 **ESG e Sustentabilidade** | Pegada de carbono, metas e relatórios |
| 🔐 **Auth gov.br** | Login via conta gov.br (OAuth2) |

---

## 🏗️ Stack Tecnológico

| Camada | Tecnologia |
|--------|-----------|
| **Frontend** | React 18 + TypeScript + Vite 5 + Tailwind CSS 3 |
| **Componentes UI** | shadcn/ui + Radix UI |
| **Estado** | TanStack Query 5 + Zustand |
| **Roteamento** | React Router 6 |
| **Backend** | Supabase (PostgreSQL + Auth + Storage + Edge Functions) |
| **IA** | Google Gemini 2.5 Flash (via Edge Functions) |
| **PWA** | vite-plugin-pwa (offline-capable) |
| **Testes** | Vitest (unit) + Playwright (E2E) |
| **CI/CD** | Scripts locais (`build.bat`) |

---

## 📦 Módulos Funcionais (39)

| # | Módulo | Rota |
|---|--------|------|
| 1 | Dashboard | `/` |
| 2 | Escolas | `/escolas` |
| 3 | Alunos | `/alunos` |
| 4 | Professores | `/professores` |
| 5 | Turmas | `/turmas` |
| 6 | Matrículas | `/matriculas` |
| 7 | Frequência | `/frequencia` |
| 8 | Notas | `/notas` |
| 9 | Avaliações | `/avaliacoes` |
| 10 | Inclusão (PEI/AEE) | `/inclusao` |
| 11 | Saúde Mental | `/saude-mental` |
| 12 | Merenda (PNAE) | `/merenda` |
| 13 | Cardápio | `/cardapio` |
| 14 | Transporte | `/transporte` |
| 15 | Biblioteca | `/biblioteca` |
| 16 | Fardamento | `/fardamento` |
| 17 | Financeiro | `/financeiro` |
| 18 | FUNDEB | `/fundeb` |
| 19 | Comunicados | `/comunicados` |
| 20 | Busca Ativa | `/busca-ativa` |
| 21 | Documentos | `/documentos` |
| 22 | Calendário | `/calendario` |
| 23 | Relatórios | `/relatorios` |
| 24 | ESG | `/esg` |
| 25 | Contratos | `/contratos` |
| 26 | Patrimônio | `/patrimonio` |
| 27 | Auditoria | `/auditoria` |
| 28 | Usuários | `/usuarios` |
| 29 | Configurações | `/configuracoes` |
| 30 | Indicadores INEP | `/indicadores-inep` |
| 31 | MEC Gestão Presente | `/mec-gestao-presente` |
| 32 | LGPD Compliance | `/lgpd-compliance` |
| 33 | ECA Digital | `/eca-digital` |
| 34 | Conselhos | `/conselhos` |
| 35 | Planejamento | `/planejamento` |
| 36 | Monitor APIs | `/api-monitor` |
| 37 | Painel Dev | `/admin-dev` |
| 38 | Recursos Federais | `/recursos-federais` |
| 39 | Currículo Computação | `/curriculo-computacao` |

---

## 🚀 Instalação

### Pré-requisitos
- Node.js >= 18.x
- npm >= 9.x
- Conta Supabase (ou Lovable Cloud)

> **Nota de Package Manager:** O projeto possui arquivos de lock do npm (`package-lock.json`) e do bun (`bun.lock` / `bun.lockb`). O recomendado oficialmente é o **npm** para maior estabilidade no CI/CD e compatibilidade plena. Evite usar `bun install` se quiser manter os padrões do projeto.

### Passos

```bash
# 1. Clonar o repositório
git clone https://github.com/seu-org/sig-escolar.git
cd sig-escolar

# 2. Instalar dependências
npm install

# 3. Configurar variáveis de ambiente
cp .env.example .env
# Edite .env com suas credenciais Supabase:
# VITE_SUPABASE_URL=sua-url-aqui
# VITE_SUPABASE_PUBLISHABLE_KEY=sua-key-aqui

# 4. Iniciar servidor de desenvolvimento
npm run dev
```

O sistema estará disponível em `http://localhost:8080`.

---

## 🧪 Testes

```bash
# Testes unitários
npm test

# Testes E2E
npx playwright test

# Verificar tipos
npx tsc --noEmit

# Lint
npm run lint
```

## 🏭 Build de Produção

### Windows
```bash
build.bat
```

### Linux / Mac
```bash
npm run build
```

Os arquivos serão gerados em `dist/`, prontos para deploy em servidor local (Nginx), Docker, ou hosting (Vercel, Netlify).

Consulte [DEPLOY.md](DEPLOY.md) para instruções completas de deploy.

---

## 📁 Estrutura do Projeto

```
SIGESCOLAR-V.2.0/
├── src/
│   ├── pages/              # Páginas (uma por rota)
│   ├── components/         # Componentes React por módulo
│   ├── hooks/              # Custom hooks
│   ├── lib/                # Utilitários (validadores, exports, audit)
│   ├── integrations/
│   │   └── supabase/       # SDK Supabase (auto-gerado)
│   ├── contexts/           # Contexts React (Auth, etc.)
│   └── config/             # Constantes e configurações
├── supabase/
│   ├── migrations/         # Migrações SQL (145+)
│   └── functions/          # Edge Functions (32+)
├── build.bat               # Script de build local (Windows)
├── DEPLOY.md               # Guia de deploy e hosting
├── ARCHITECTURE.md         # Documentação arquitetural
└── package.json
```

---

## 🔐 Segurança

- **RLS (Row Level Security)**: 344 políticas em 141 tabelas
- **Auditoria completa**: Toda operação CRUD logada
- **Dados sensíveis**: Filtrados por `canViewSensitiveData()`
- **IA segura**: API key nunca exposta (Edge Functions)
- **Consentimento LGPD**: Modal no primeiro login

---

## 📊 Métricas do Projeto

| Métrica | Valor |
|---------|-------|
| Arquivos TypeScript/TSX | 515 |
| Migrações SQL | 145 |
| Edge Functions | 32 |
| Políticas RLS | 344 |
| Tabelas no banco | 141 |
| Perfis de usuário | 13 |
| Testes unitários | 11 suites |
| Testes E2E | 4 suites |

---

## 📄 Licença

Este software é proprietário e destinado ao uso licenciado por prefeituras e redes municipais de ensino.

---

## 🤝 Contribuindo

Consulte [CONTRIBUTING.md](CONTRIBUTING.md) para diretrizes de desenvolvimento.

---

## 📞 Suporte

- **Documentação técnica**: [ARCHITECTURE.md](ARCHITECTURE.md)
- **Guia do desenvolvedor**: Painel Dev → `/admin-dev`
- **Issue tracker**: GitHub Issues

---

*Desenvolvido para transformar a gestão educacional no Brasil. 🇧🇷*
