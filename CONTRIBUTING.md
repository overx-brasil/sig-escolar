# 🤝 CONTRIBUTING.md — Guia de Contribuição

> Como contribuir com o SIG Escolar de forma organizada e segura.

---

## 1. Setup do Projeto

```bash
# Clone e instale
git clone <repo-url>
cd sig-escolar
npm install

# Variáveis de ambiente (auto-configuradas pelo Lovable Cloud)
# .env já contém VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY

# Rodar em desenvolvimento
npm run dev

# Rodar testes unitários
npm test

# Rodar testes E2E
npx playwright test
```

---

## 2. Estrutura de Pastas

```
src/pages/          → Uma página por rota (PascalCase)
src/components/     → Componentes organizados por módulo
src/hooks/          → Custom hooks reutilizáveis
src/lib/            → Utilitários puros (sem React)
src/config/         → Constantes e configurações
src/contexts/       → React Contexts
supabase/functions/ → Edge Functions (Deno)
supabase/migrations/→ Migrações SQL
```

---

## 3. Convenções de Código

### Nomeação

| Item | Convenção | Exemplo |
|------|-----------|---------|
| Componentes | PascalCase | `StudentForm.tsx` |
| Hooks | camelCase com `use` | `usePermissions.ts` |
| Utils | camelCase | `exportCsv.ts` |
| Tabelas SQL | snake_case plural | `students`, `pei_plans` |
| Colunas SQL | snake_case | `full_name`, `school_id` |
| Constantes | UPPER_SNAKE_CASE | `MAX_RETRY` |

### Idioma

- **Código**: Inglês (variáveis, funções, componentes)
- **Interface**: Português do Brasil (labels, mensagens, toasts)

---

## 4. Como Adicionar uma Nova Página

1. Criar componente em `src/pages/NovaPagina.tsx`
2. Adicionar rota em `src/App.tsx`
3. Adicionar item no menu em `src/config/sidebarMenus.ts` (para cada role)
4. Configurar permissões no banco (`role_permissions`)
5. Adicionar conteúdo de ajuda em `src/config/helpContent.ts`

---

## 5. Como Criar uma Edge Function

1. Criar pasta `supabase/functions/nome-funcao/index.ts`
2. Importar helpers: `import { corsHeaders, jsonResponse, errorResponse, handleCors } from "../_shared/response.ts"`
3. Implementar handler com CORS + validação + try/catch
4. Testar via `supabase.functions.invoke("nome-funcao", { body: {...} })`

### Template

```typescript
import { corsHeaders, jsonResponse, errorResponse, handleCors, validateAuth, createServiceClient } from "../_shared/response.ts";

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  const auth = await validateAuth(req);
  if (auth.error) return auth.error;

  try {
    const supabase = createServiceClient();
    // ... lógica
    return jsonResponse({ success: true });
  } catch (err) {
    console.error("nome-funcao error:", err);
    return errorResponse("Erro interno", 500);
  }
});
```

---

## 6. Como Adicionar uma Migração SQL

- Use a ferramenta de migração do Lovable (não edite arquivos de migração manualmente)
- Sempre use `CREATE TABLE IF NOT EXISTS` e `ALTER TABLE ADD COLUMN IF NOT EXISTS`
- Nunca faça `DROP TABLE` em produção
- Sempre adicione RLS às novas tabelas
- Sempre inclua `id UUID PRIMARY KEY DEFAULT gen_random_uuid()` e `created_at TIMESTAMPTZ DEFAULT now()`

---

## 7. Checklist de PR

Antes de submeter qualquer alteração, verifique:

### Funcionalidade
- [ ] A funcionalidade compila sem erros (`npx tsc --noEmit`)
- [ ] A página abre e dados carregam corretamente
- [ ] Testes unitários passam (`npm test`)
- [ ] Testes E2E passam (`npx playwright test`)

### Segurança
- [ ] Novas tabelas têm RLS configurado
- [ ] Não há `WITH CHECK (true)` em INSERT/UPDATE/DELETE
- [ ] Dados sensíveis verificados via `canViewSensitiveData()`
- [ ] API keys em Secrets, nunca no código

### Auditoria
- [ ] Operações CRUD chamam `logAudit()`
- [ ] Módulo identificado corretamente no log

### UX
- [ ] Interface responsiva (testar em mobile 375px)
- [ ] Mensagens em português do Brasil
- [ ] Toast de sucesso/erro nas operações
- [ ] Confirmação para exclusões (Dialog)
- [ ] Loading states com skeleton/spinner
- [ ] Empty states com ação sugerida

### Acessibilidade
- [ ] Botões de ícone têm `aria-label`
- [ ] Focus visible em elementos interativos
- [ ] Contraste mínimo WCAG AA

### Exportação
- [ ] Tabelas com botão de exportação CSV
- [ ] Relatórios com exportação PDF

---

## 8. Padrões de Commit

```
feat: adicionar módulo de fardamento
fix: corrigir cálculo FUNDEB para integral
refactor: extrair ApiOverviewTab para arquivo próprio
docs: atualizar ARCHITECTURE.md
test: adicionar testes para validators
security: blindar RLS em asset_disposals
```

---

## 9. Contato

- Dúvidas técnicas: consulte `ARCHITECTURE.md`
- Permissões e roles: consulte `src/config/userRoles.ts`
- Debug: consulte seção 9 do `ARCHITECTURE.md`

---

*Atualizado em: 2026-03-28 — Lote 14*
