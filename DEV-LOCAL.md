# 🔒 DESENVOLVIMENTO LOCAL - SIGESCOLAR-V.2.0

> **CONFIDENCIAL** - Uso interno apenas  
> **NÃO EXPOR** - Infraestrutura privada

---

## 📋 SCRIPTS LOCAIS CRIADOS

Todos os scripts estão na pasta `scripts/` e são **100% locais**:

### 1. `build-local.bat`
**Função:** Build de produção completo
```bash
# Executar
.\scripts\build-local.bat

# O que faz:
# - Limpa build anterior
# - Instala dependências
# - Executa build
# - Verifica arquivos gerados
```

### 2. `run-tests.bat`
**Função:** Executar todos os testes automatizados
```bash
# Executar
.\scripts\run-tests.bat

# O que faz:
# - Roda testes unitários (Vitest)
# - Gera relatório de coverage
# - Mostra resumo dos testes
```

### 3. `quality-check.bat`
**Função:** Verificação completa de qualidade
```bash
# Executar
.\scripts\quality-check.bat

# O que faz:
# - Lint (ESLint)
# - TypeScript (tsc --noEmit)
# - Testes unitários
# - Verifica dependências
# - Build completo
# - Relatório de métricas
```

---

## 🧪 TESTES DISPONÍVEIS

### Testes Unitários (179+ testes)

```bash
# Rodar todos os testes
npm test

# Rodar em modo watch (desenvolvimento)
npm run test:watch

# Rodar com coverage
npm test -- --coverage

# Rodar arquivo específico
npm test -- src/schemas/__tests__/schemas.test.ts

# Rodar arquivos que mudaram
npm test -- --watch
```

**Arquivos de teste criados:**

| Arquivo                                            | Testes | Cobertura                    |
| -------------------------------------------------- | ------ | ---------------------------- |
| `src/test/example.test.tsx`                        | 11     | Core utilities (cn(), React) |
| `src/lib/__tests__/validators.test.ts`             | 23     | CPF, email, phone, required  |
| `src/lib/__tests__/haversine.test.ts`              | 4      | Geolocalização               |
| `src/lib/__tests__/investmentCalculations.test.ts` | 11     | FUNDEB, ESG, IQE             |
| `src/lib/__tests__/dropoutRisk.test.ts`            | 9      | Risco de evasão              |
| `src/lib/__tests__/exportAndSecurity.test.ts`      | 6      | CSV, PDF, verification codes |
| `src/lib/__tests__/securityRegression.test.ts`     | 12     | Segurança de dados           |
| `src/lib/__tests__/auditLog.test.ts`               | 3      | Auditoria                    |
| `src/lib/__tests__/roleHelpers.test.ts`            | 4      | Master roles                 |
| `src/lib/__tests__/utils.test.ts`                  | 8      | Utilitários gerais           |
| `src/schemas/__tests__/schemas.test.ts`            | 42     | 8 schemas Zod                |
| `src/hooks/__tests__/usePermissions.test.tsx`      | 2      | Permissões                   |
| `src/hooks/__tests__/useSignedPhotoUrl.test.tsx`   | 12     | Fotos assinadas              |
| `src/hooks/__tests__/useTheme.test.tsx`            | 12     | Tema claro/escuro            |
| `src/stores/__tests__/useGodModeStore.test.ts`     | 12     | Store Zustand                |
| `src/contexts/__tests__/AuthContext.test.tsx`      | 12     | Autenticação                 |
| `src/components/__tests__/ErrorBoundary.test.tsx`  | 8      | Componentes UI               |

### Testes E2E (~45 testes)

```bash
# Rodar todos os testes E2E
npx playwright test

# Rodar com UI
npx playwright test --ui

# Rodar arquivo específico
npx playwright test e2e/authenticated-flow.spec.ts

# Rodar em modo headed (ver navegador)
npx playwright test --headed
```

**Arquivos E2E:**

| Arquivo | Testes | Cobertura |
|---------|--------|-----------|
| `e2e/login.spec.ts` | 6 | Login page |
| `e2e/public-pages.spec.ts` | 4 | Páginas públicas |
| `e2e/navigation.spec.ts` | 3 | Proteção de rotas |
| `e2e/validation-and-a11y.spec.ts` | 4 | Acessibilidade |
| `e2e/authenticated-flow.spec.ts` | 16 | Fluxo autenticado |
| `e2e/crud-flows.spec.ts` | 12 | Cadastros CRUD |

---

## 📊 MÉTRICAS ATUAIS

### Qualidade de Código

| Métrica | Valor |
|---------|-------|
| **Testes Unitários** | 179+ passando |
| **Testes E2E** | ~45 testes |
| **Coverage Threshold** | 50% (lines, functions, statements) |
| **Branches Coverage** | 40% |
| **Strict Mode Flags** | 6 ativas |
| **Build Status** | ✅ Funcionando |
| **Chunks > 500 KB** | 4 (otimizado) |

### Áreas com Cobertura de Testes

- ✅ `src/lib/` - Validadores, utilitários, cálculos
- ✅ `src/hooks/` - usePermissions, useSignedPhotoUrl, useTheme
- ✅ `src/schemas/` - 8 schemas Zod
- ✅ `src/stores/` - useGodModeStore (Zustand)
- ✅ `src/contexts/` - AuthContext
- ✅ `src/components/` - ErrorBoundary, UI patterns

### Build Otimizado

| Chunk | Tamanho | Conteúdo |
|-------|---------|----------|
| `react-vendor` | 164 KB | React, ReactDOM, Router |
| `ui-vendor` | 143 KB | Radix UI |
| `charts` | 444 KB | Recharts |
| `maps` | 149 KB | Leaflet |
| `pdf` | 447 KB | jsPDF |
| `forms` | 53 KB | react-hook-form + zod |
| `dates` | 30 KB | date-fns |
| `animations` | 129 KB | framer-motion |
| `state` | 46 KB | TanStack Query + Zustand |
| `icons` | 106 KB | Lucide React |

---

## 🛠️ COMANDOS ÚTEIS

### Desenvolvimento

```bash
# Servidor de desenvolvimento
npm run dev

# Build de produção
npm run build

# Build com análise
npm run build && npx vite-bundle-analyzer dist

# Preview do build
npm run preview

# Lint
npm run lint

# Type check
npx tsc --noEmit
```

### Testes

```bash
# Testes unitários
npm test

# Testes watch
npm run test:watch

# Testes E2E
npx playwright test

# Testes E2E com UI
npx playwright test --ui
```

### Scripts Locais

```bash
# Build completo
.\scripts\build-local.bat

# Rodar testes
.\scripts\run-tests.bat

# Verificação de qualidade
.\scripts\quality-check.bat
```

---

## 🔒 SEGURANÇA E SIGILO

### O que é MANTIDO LOCAL:
- ✅ Scripts de automação (.bat)
- ✅ Testes e cobertura
- ✅ Configurações de build
- ✅ Documentação interna
- ✅ .env com credenciais

### O que NÃO DEVE SER EXPOSTO:
- ❌ Arquivos .env
- ❌ Credenciais Supabase
- ❌ Chaves de API
- ❌ Dados de produção
- ❌ Infraestrutura interna

---

## 📈 PRÓXIMOS PASSOS (LOCAL)

### Prioridade Alta:
1. Adicionar mais testes de componentes
2. Aumentar coverage para 70%+
3. Testes de integração locais
4. Documentação de módulos

### Prioridade Média:
1. Otimizar chunks restantes > 500 KB
2. Testes de performance
3. Scripts de deploy privado
4. Monitoramento local

### Prioridade Baixa:
1. Storybook local (não expor)
2. Testes visuais
3. Benchmark de performance

---

## 📝 NOTAS DE DESENVOLVIMENTO

### TypeScript Strict Mode Ativo:
- `noImplicitAny: true`
- `strictNullChecks: true`
- `noUnusedLocals: true`
- `noImplicitReturns: true`
- `noFallthroughCasesInSwitch: true`
- `forceConsistentCasingInFileNames: true`

### Otimizações de Build:
- Manual chunks configurados
- Lazy loading de rotas
- Code splitting automático
- PWA configurado

### Padrões de Teste:
- Mock de Supabase completo
- Isolamento de testes
- beforeEach para cleanup
- Testes determinísticos

---

**Última atualização:** 7 de abril de 2026  
**Status:** ✅ Todos os scripts e testes funcionando  
**Método:** 100% local, sem exposição pública
