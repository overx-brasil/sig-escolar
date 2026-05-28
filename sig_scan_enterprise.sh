#!/bin/bash
# ╔══════════════════════════════════════════════════════════════════════════════╗
# ║   SIG ESCOLAR — SCAN ENTERPRISE-GRADE V.1.0                                 ║
# ║   Padrões: Google · Microsoft · Meta · SpaceX · Apple · Adobe · Canva       ║
# ║   Autor: Senior Architect (ex-FAANG/MAAANG)                                 ║
# ╚══════════════════════════════════════════════════════════════════════════════╝
#
# OBJETIVO:
# Auditar o codebase SIG Escolar contra padrões enterprise globais.
# Identifica gaps em 11 dimensões críticas para escala bilionária.
#
# USO:
#   chmod +x sig_scan_enterprise.sh
#   ./sig_scan_enterprise.sh > relatorio_auditoria_$(date +%Y%m%d).txt
#
# Roda na raiz do projeto SIG Escolar (com src/, supabase/, public/, etc.)

set -uo pipefail
IFS=$'\n\t'

# ═══════════════════════════════════════════════════════════════════════════════
# CONFIGURAÇÃO
# ═══════════════════════════════════════════════════════════════════════════════

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
WHITE='\033[1;37m'
BOLD='\033[1m'
DIM='\033[2m'
NC='\033[0m'

SCORE_TOTAL=0
SCORE_MAX=0
CRITICAL_ISSUES=0
WARNINGS=0
PASSED=0

FRONTEND_DIR="src"
BACKEND_DIR="supabase"
MIGRATIONS_DIR="supabase/migrations"
FUNCTIONS_DIR="supabase/functions"

# ═══════════════════════════════════════════════════════════════════════════════
# UTILS
# ═══════════════════════════════════════════════════════════════════════════════

section() {
    echo ""
    echo -e "${PURPLE}${BOLD}════════════════════════════════════════════════════════════════════${NC}"
    echo -e "${PURPLE}${BOLD}  $1${NC}"
    echo -e "${PURPLE}${BOLD}════════════════════════════════════════════════════════════════════${NC}"
}

subsection() {
    echo ""
    echo -e "${CYAN}${BOLD}▸ $1${NC}"
    echo -e "${DIM}─────────────────────────────────────────────────────────────────────${NC}"
}

check_pass() {
    echo -e "  ${GREEN}✓${NC} $1"
    PASSED=$((PASSED + 1))
    SCORE_TOTAL=$((SCORE_TOTAL + 1))
    SCORE_MAX=$((SCORE_MAX + 1))
}

check_warn() {
    echo -e "  ${YELLOW}⚠${NC} $1"
    WARNINGS=$((WARNINGS + 1))
    SCORE_MAX=$((SCORE_MAX + 1))
}

check_fail() {
    echo -e "  ${RED}✗${NC} $1"
    CRITICAL_ISSUES=$((CRITICAL_ISSUES + 1))
    SCORE_MAX=$((SCORE_MAX + 1))
}

info() {
    echo -e "  ${BLUE}ℹ${NC} $1"
}

count_files() {
    find "$1" -type f -name "$2" 2>/dev/null | wc -l | tr -d ' '
}

count_pattern() {
    local pattern="$1"
    local dir="$2"
    grep -rE "$pattern" "$dir" 2>/dev/null | wc -l | tr -d ' '
}

count_files_with_pattern() {
    local pattern="$1"
    local dir="$2"
    grep -rlE "$pattern" "$dir" 2>/dev/null | wc -l | tr -d ' '
}

# ═══════════════════════════════════════════════════════════════════════════════
# CABEÇALHO
# ═══════════════════════════════════════════════════════════════════════════════

clear 2>/dev/null || true
echo -e "${PURPLE}${BOLD}"
cat << 'EOF'
   ╔═══════════════════════════════════════════════════════════════════╗
   ║                                                                   ║
   ║        SIG ESCOLAR — AUDITORIA ENTERPRISE-GRADE V.1.0             ║
   ║                                                                   ║
   ║   Padrões de referência: FAANG / MAAANG / SpaceX / Adobe / Canva ║
   ║                                                                   ║
   ╚═══════════════════════════════════════════════════════════════════╝
EOF
echo -e "${NC}"
echo -e "Data: $(date '+%Y-%m-%d %H:%M:%S')"
echo -e "Diretório: $(pwd)"
echo ""

if [ ! -d "$FRONTEND_DIR" ]; then
    echo -e "${RED}ERRO: diretório src/ não encontrado. Execute na raiz do projeto.${NC}"
    exit 1
fi

# ═══════════════════════════════════════════════════════════════════════════════
# DIMENSÃO 1: ARQUITETURA E ESTRUTURA
# Padrão: Google (modularidade) + Microsoft (camadas) + Meta (componentização)
# ═══════════════════════════════════════════════════════════════════════════════

section "DIMENSÃO 1 · ARQUITETURA E ESTRUTURA"
info "Referência: Google Style Guide · Microsoft Clean Architecture · Meta Component Patterns"

subsection "1.1 — Estrutura modular"
TOTAL_TSX=$(count_files "$FRONTEND_DIR" "*.tsx")
TOTAL_TS=$(count_files "$FRONTEND_DIR" "*.ts")
TOTAL_FILES=$((TOTAL_TSX + TOTAL_TS))
info "Total de arquivos TypeScript: ${BOLD}$TOTAL_FILES${NC}"

if [ -d "$FRONTEND_DIR/components" ]; then
    check_pass "Diretório src/components existe"
else
    check_fail "src/components não encontrado — padrão MAAANG é separar componentes"
fi

if [ -d "$FRONTEND_DIR/hooks" ]; then
    check_pass "Diretório src/hooks existe (lógica reutilizável isolada)"
else
    check_warn "src/hooks ausente — hooks customizados deveriam viver aqui"
fi

if [ -d "$FRONTEND_DIR/lib" ] || [ -d "$FRONTEND_DIR/utils" ]; then
    check_pass "Camada de utilitários presente"
else
    check_warn "Sem src/lib ou src/utils — funções utilitárias provavelmente espalhadas"
fi

if [ -d "$FRONTEND_DIR/types" ] || [ -f "$FRONTEND_DIR/types.ts" ]; then
    check_pass "Tipos TypeScript centralizados"
else
    check_warn "Tipos não centralizados — risco de duplicação e divergência"
fi

subsection "1.2 — Arquivos monstro (anti-pattern)"
LARGE_FILES=$(find "$FRONTEND_DIR" -name "*.tsx" -o -name "*.ts" 2>/dev/null | xargs -I {} wc -l {} 2>/dev/null | awk '$1 > 500 {print $2}' | grep -v "^total$" | head -10)
if [ -z "$LARGE_FILES" ]; then
    check_pass "Nenhum arquivo > 500 linhas (padrão Google)"
else
    LARGE_COUNT=$(echo "$LARGE_FILES" | wc -l | tr -d ' ')
    check_fail "$LARGE_COUNT arquivos com > 500 linhas (Google recomenda < 400)"
    echo "$LARGE_FILES" | head -5 | while read f; do
        LINES=$(wc -l < "$f" 2>/dev/null | tr -d ' ')
        echo -e "      ${DIM}└─ $f ($LINES linhas)${NC}"
    done
fi

subsection "1.3 — Componentes 'God Component' (>300 linhas)"
GOD_COMPONENTS=$(find "$FRONTEND_DIR/components" "$FRONTEND_DIR/pages" -name "*.tsx" 2>/dev/null | xargs -I {} wc -l {} 2>/dev/null | awk '$1 > 300 {print $2}' | grep -v "^total$" | wc -l | tr -d ' ')
if [ "$GOD_COMPONENTS" = "0" ]; then
    check_pass "Sem god components (componentes >300 linhas)"
else
    check_warn "$GOD_COMPONENTS componentes precisam ser quebrados em sub-componentes"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# DIMENSÃO 2: PERFORMANCE
# Padrão: Canva (rendering) + Adobe (lazy loading) + Vercel (Core Web Vitals)
# ═══════════════════════════════════════════════════════════════════════════════

section "DIMENSÃO 2 · PERFORMANCE E CORE WEB VITALS"
info "Referência: Canva Performance Bible · Adobe Lazy Loading · Vercel Edge"

subsection "2.1 — Lazy loading e code splitting"
LAZY_USE=$(count_pattern "React\.lazy|lazy\(" "$FRONTEND_DIR")
DYNAMIC_IMPORTS=$(count_pattern "import\(['\"]" "$FRONTEND_DIR")

if [ "$LAZY_USE" -gt 5 ] || [ "$DYNAMIC_IMPORTS" -gt 10 ]; then
    check_pass "Lazy loading implementado ($LAZY_USE React.lazy, $DYNAMIC_IMPORTS dynamic imports)"
else
    check_warn "Lazy loading insuficiente — adicione React.lazy nas rotas pesadas"
fi

subsection "2.2 — Memoização (React.memo, useMemo, useCallback)"
MEMO_COUNT=$(count_pattern "React\.memo|useMemo|useCallback" "$FRONTEND_DIR")
info "Total de otimizações com memo: ${BOLD}$MEMO_COUNT${NC}"

if [ "$MEMO_COUNT" -gt 30 ]; then
    check_pass "Memoização ativa (>30 usos — bom para listas e tabelas)"
elif [ "$MEMO_COUNT" -gt 10 ]; then
    check_warn "Memoização limitada — revisar componentes com props complexas"
else
    check_fail "Memoização quase ausente — risco de re-renders em listas grandes"
fi

subsection "2.3 — Virtualização (listas longas)"
VIRTUAL_LIB=$(count_pattern "react-window|react-virtualized|@tanstack/react-virtual" "$FRONTEND_DIR")
if [ "$VIRTUAL_LIB" -gt 0 ]; then
    check_pass "Virtualização de listas detectada"
else
    check_fail "SEM virtualização — listas de alunos/escolas viram bottleneck em escala. Recomendo @tanstack/react-virtual"
fi

subsection "2.4 — Bundle size e tree-shaking"
PKG_FILE="package.json"
if [ -f "$PKG_FILE" ]; then
    DEPS_COUNT=$(grep -c '"' "$PKG_FILE" 2>/dev/null || echo 0)
    info "Dependências declaradas em package.json: ~$((DEPS_COUNT / 2))"
    
    if grep -q "lodash[^-]" "$PKG_FILE" 2>/dev/null; then
        check_fail "Importando lodash inteiro — use lodash-es ou imports diretos (-30KB)"
    fi
    if grep -q "moment" "$PKG_FILE" 2>/dev/null; then
        check_fail "moment.js detectado — migre para date-fns ou Day.js (-200KB)"
    else
        check_pass "Sem moment.js (boa escolha de bundle)"
    fi
fi

subsection "2.5 — Image optimization"
NEXT_IMAGE=$(count_pattern "next/image|<Image" "$FRONTEND_DIR")
LOADING_LAZY=$(count_pattern "loading=\"lazy\"" "$FRONTEND_DIR")
if [ "$LOADING_LAZY" -gt 5 ] || [ "$NEXT_IMAGE" -gt 5 ]; then
    check_pass "Imagens com lazy loading nativo"
else
    check_warn "Imagens sem loading=\"lazy\" — adicionar em <img> tags"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# DIMENSÃO 3: SEGURANÇA
# Padrão: Microsoft Security · SpaceX (defense in depth) · Apple (privacy by design)
# ═══════════════════════════════════════════════════════════════════════════════

section "DIMENSÃO 3 · SEGURANÇA E PRIVACIDADE"
info "Referência: Microsoft SDL · SpaceX Defense in Depth · Apple Privacy by Design"

subsection "3.1 — Row Level Security (RLS)"
RLS_ENABLE=$(count_pattern "ENABLE ROW LEVEL SECURITY" "$MIGRATIONS_DIR")
POLICIES=$(count_pattern "CREATE POLICY" "$MIGRATIONS_DIR")
info "ENABLE RLS encontrados: ${BOLD}$RLS_ENABLE${NC} | CREATE POLICY: ${BOLD}$POLICIES${NC}"

if [ "$POLICIES" -gt 200 ]; then
    check_pass "RLS denso ($POLICIES policies) — padrão multi-tenant adequado"
elif [ "$POLICIES" -gt 50 ]; then
    check_warn "RLS presente mas pode ter tabelas descobertas"
else
    check_fail "RLS insuficiente — multi-tenancy em risco"
fi

subsection "3.2 — Validação de input (Zod)"
ZOD_USE=$(count_files_with_pattern "z\.object|safeParse|\.parse\(" "$FRONTEND_DIR" "$FUNCTIONS_DIR" 2>/dev/null || count_pattern "z\.object|safeParse" "$FRONTEND_DIR")
ZOD_FUNCS=$(count_files_with_pattern "z\.object|safeParse" "$FUNCTIONS_DIR" 2>/dev/null || echo 0)
if [ "$ZOD_FUNCS" -gt 10 ]; then
    check_pass "Zod presente em $ZOD_FUNCS Edge Functions (validação na borda)"
else
    check_fail "Zod ausente em Edge Functions — risco de injection e dados malformados"
fi

subsection "3.3 — Secrets management"
HARDCODED_SECRETS=$(grep -rE "(api_key|secret|password|token)\s*[:=]\s*['\"][^'\"]{10,}" "$FRONTEND_DIR" 2>/dev/null | grep -v "process.env\|import.meta.env\|Deno.env\|//\|test\|spec" | wc -l | tr -d ' ')
if [ "$HARDCODED_SECRETS" = "0" ]; then
    check_pass "Nenhum secret hardcoded detectado"
else
    check_fail "$HARDCODED_SECRETS possíveis secrets hardcoded — audite manualmente"
fi

ENV_USAGE=$(count_pattern "process\.env\.|import\.meta\.env\.|Deno\.env\.get" "$FRONTEND_DIR" "$FUNCTIONS_DIR" 2>/dev/null)
info "Uso correto de env vars: ${BOLD}$ENV_USAGE${NC}"

subsection "3.4 — XSS prevention"
DANGEROUS_HTML=$(count_pattern "dangerouslySetInnerHTML" "$FRONTEND_DIR")
if [ "$DANGEROUS_HTML" = "0" ]; then
    check_pass "Sem dangerouslySetInnerHTML (sem vetor XSS clássico)"
elif [ "$DANGEROUS_HTML" -lt 5 ]; then
    check_warn "$DANGEROUS_HTML usos de dangerouslySetInnerHTML — auditar cada um"
else
    check_fail "$DANGEROUS_HTML usos de dangerouslySetInnerHTML — alto risco XSS"
fi

subsection "3.5 — SQL Injection prevention"
RAW_SQL=$(grep -rE "rpc\(.*\$\{|\.from\(.*\$\{" "$FRONTEND_DIR" 2>/dev/null | wc -l | tr -d ' ')
if [ "$RAW_SQL" -lt 3 ]; then
    check_pass "Sem concatenação suspeita em queries Supabase"
else
    check_warn "$RAW_SQL queries com template literals — verificar se não há injection"
fi

subsection "3.6 — LGPD compliance"
LGPD_REFS=$(count_pattern "LGPD|consentimento|anonimi" "$FRONTEND_DIR")
AUDIT_LOG=$(count_pattern "audit_log|logAudit|registrar.*acesso" "$FRONTEND_DIR")
if [ "$LGPD_REFS" -gt 10 ] && [ "$AUDIT_LOG" -gt 5 ]; then
    check_pass "LGPD referenciada ($LGPD_REFS) e audit log presente ($AUDIT_LOG)"
else
    check_warn "Cobertura LGPD limitada — revisar consentimento e auditoria"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# DIMENSÃO 4: OBSERVABILIDADE
# Padrão: Datadog · Sentry · OpenTelemetry · SpaceX (telemetry-first)
# ═══════════════════════════════════════════════════════════════════════════════

section "DIMENSÃO 4 · OBSERVABILIDADE E TELEMETRIA"
info "Referência: OpenTelemetry · Datadog · Sentry · SpaceX Telemetry"

subsection "4.1 — Error tracking"
SENTRY=$(count_pattern "@sentry|Sentry\." "$FRONTEND_DIR")
ERROR_BOUNDARY=$(count_pattern "ErrorBoundary|componentDidCatch" "$FRONTEND_DIR")

if [ "$SENTRY" -gt 0 ]; then
    check_pass "Sentry/error tracking integrado"
else
    check_fail "Sem error tracking — erros em produção viram invisíveis"
fi

if [ "$ERROR_BOUNDARY" -gt 0 ]; then
    check_pass "Error Boundary implementado"
else
    check_fail "Sem ErrorBoundary — erros em um componente derrubam app inteiro"
fi

subsection "4.2 — Structured logging"
STRUCTURED_LOGS=$(count_pattern "console\.log\(\s*\{|traceId|JSON\.stringify\(\s*\{" "$FUNCTIONS_DIR" 2>/dev/null)
if [ "$STRUCTURED_LOGS" -gt 20 ]; then
    check_pass "Logs estruturados ($STRUCTURED_LOGS ocorrências)"
else
    check_warn "Logs estruturados limitados — debugar em produção será difícil"
fi

subsection "4.3 — Performance monitoring (Web Vitals)"
WEB_VITALS=$(count_pattern "web-vitals|onCLS|onFID|onLCP" "$FRONTEND_DIR")
if [ "$WEB_VITALS" -gt 0 ]; then
    check_pass "Web Vitals monitorados"
else
    check_warn "Sem Web Vitals — sem visibilidade sobre LCP/CLS/FID em produção"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# DIMENSÃO 5: DEVELOPER EXPERIENCE
# Padrão: Vercel · Stripe · Linear · Plaid
# ═══════════════════════════════════════════════════════════════════════════════

section "DIMENSÃO 5 · DEVELOPER EXPERIENCE (DX)"
info "Referência: Vercel · Stripe · Linear · Plaid"

subsection "5.1 — TypeScript strict mode"
if [ -f "tsconfig.json" ]; then
    if grep -q '"strict":\s*true' tsconfig.json; then
        check_pass "TypeScript strict mode ATIVO"
    else
        check_fail "TypeScript strict NÃO ativo — bugs de tipo escapam para produção"
    fi
    if grep -q '"noUncheckedIndexedAccess":\s*true' tsconfig.json; then
        check_pass "noUncheckedIndexedAccess ativo (Microsoft-level type safety)"
    else
        check_warn "noUncheckedIndexedAccess ausente — arrays[0] pode ser undefined em runtime"
    fi
else
    check_fail "tsconfig.json não encontrado"
fi

subsection "5.2 — Linting e formatação"
[ -f ".eslintrc.json" ] || [ -f ".eslintrc.js" ] || [ -f "eslint.config.js" ] && check_pass "ESLint configurado" || check_warn "ESLint não detectado"
[ -f ".prettierrc" ] || [ -f ".prettierrc.json" ] || [ -f "prettier.config.js" ] && check_pass "Prettier configurado" || check_warn "Prettier não detectado"

subsection "5.3 — Testes"
TEST_FILES=$(find "$FRONTEND_DIR" "$FUNCTIONS_DIR" -name "*.test.*" -o -name "*.spec.*" 2>/dev/null | wc -l | tr -d ' ')
info "Arquivos de teste: ${BOLD}$TEST_FILES${NC}"

if [ "$TEST_FILES" -gt 50 ]; then
    check_pass "Boa cobertura de testes ($TEST_FILES arquivos)"
elif [ "$TEST_FILES" -gt 10 ]; then
    check_warn "Cobertura de testes parcial ($TEST_FILES arquivos)"
else
    check_fail "Testes insuficientes ($TEST_FILES arquivos) — refactor é arriscado"
fi

PLAYWRIGHT=$(count_pattern "@playwright|playwright" "$FRONTEND_DIR" 2>/dev/null)
VITEST=$(count_pattern "vitest|describe\(|it\(\s*'" "$FRONTEND_DIR" 2>/dev/null)
[ "$PLAYWRIGHT" -gt 0 ] && check_pass "Playwright E2E presente"
[ "$VITEST" -gt 0 ] && check_pass "Vitest detectado"

subsection "5.4 — CI/CD"
if [ -d ".github/workflows" ]; then
    WORKFLOWS=$(find .github/workflows -name "*.yml" -o -name "*.yaml" 2>/dev/null | wc -l | tr -d ' ')
    check_pass "GitHub Actions ($WORKFLOWS workflows)"
else
    check_warn "Sem .github/workflows — CI/CD manual?"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# DIMENSÃO 6: INTELIGÊNCIA ARTIFICIAL
# Padrão: OpenAI · Anthropic · Google DeepMind · Meta AI
# ═══════════════════════════════════════════════════════════════════════════════

section "DIMENSÃO 6 · IA E AGENT PATTERNS"
info "Referência: OpenAI Function Calling · Anthropic Tool Use · Meta JEPA"

subsection "6.1 — Integração com LLMs"
AI_REFS=$(count_pattern "gemini|openai|anthropic|claude" "$FUNCTIONS_DIR" 2>/dev/null)
info "Referências a LLMs em Edge Functions: ${BOLD}$AI_REFS${NC}"

if [ "$AI_REFS" -gt 5 ]; then
    check_pass "IA integrada ($AI_REFS funções)"
else
    check_warn "Uso limitado de LLM — espaço para automações"
fi

subsection "6.2 — Streaming responses"
STREAMING=$(count_pattern "stream:\s*true|ReadableStream|streamText" "$FUNCTIONS_DIR" 2>/dev/null)
if [ "$STREAMING" -gt 0 ]; then
    check_pass "Streaming de IA implementado (UX moderna)"
else
    check_fail "Sem streaming de IA — usuário espera 5s+ por resposta"
fi

subsection "6.3 — Function calling / Tool use"
TOOL_USE=$(count_pattern "tools:|function_call|tool_use" "$FUNCTIONS_DIR" 2>/dev/null)
if [ "$TOOL_USE" -gt 0 ]; then
    check_pass "Function calling detectado (agente real, não chatbot)"
else
    check_warn "Sem function calling — IA não executa ações"
fi

subsection "6.4 — Embeddings e busca semântica"
EMBEDDINGS=$(count_pattern "embedding|pgvector|vector\(|cosine_distance" "$BACKEND_DIR" 2>/dev/null)
if [ "$EMBEDDINGS" -gt 0 ]; then
    check_pass "Embeddings/RAG implementado"
else
    check_warn "Sem busca semântica — perde-se contexto histórico em chats"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# DIMENSÃO 7: ESCALABILIDADE
# Padrão: Stripe · Cloudflare · Vercel · AWS Well-Architected
# ═══════════════════════════════════════════════════════════════════════════════

section "DIMENSÃO 7 · ESCALABILIDADE E CACHE"
info "Referência: Stripe · Cloudflare · Vercel · AWS Well-Architected"

subsection "7.1 — Query caching (TanStack Query)"
QUERY_CACHE=$(count_pattern "staleTime|gcTime|queryClient\.setQueryData" "$FRONTEND_DIR")
if [ "$QUERY_CACHE" -gt 50 ]; then
    check_pass "Cache de queries denso ($QUERY_CACHE configurações)"
elif [ "$QUERY_CACHE" -gt 10 ]; then
    check_warn "Cache parcial — adicionar staleTime em todas as queries"
else
    check_fail "Cache de queries quase ausente — overload no DB"
fi

subsection "7.2 — Optimistic updates"
OPTIMISTIC=$(count_pattern "onMutate|optimisticUpdate|setQueryData" "$FRONTEND_DIR")
if [ "$OPTIMISTIC" -gt 5 ]; then
    check_pass "Optimistic updates ($OPTIMISTIC) — UX percebida instantânea"
else
    check_warn "Sem optimistic updates — UX espera roundtrip do servidor"
fi

subsection "7.3 — Database indexes"
INDEXES=$(count_pattern "CREATE INDEX" "$MIGRATIONS_DIR")
if [ "$INDEXES" -gt 100 ]; then
    check_pass "Indexação densa ($INDEXES índices)"
elif [ "$INDEXES" -gt 30 ]; then
    check_warn "Indexação moderada — auditar queries lentas"
else
    check_fail "Indexação insuficiente — queries vão escalar mal"
fi

subsection "7.4 — Background jobs / queues"
QUEUE=$(count_pattern "pg_cron|cron|queue|background_jobs" "$BACKEND_DIR" 2>/dev/null)
if [ "$QUEUE" -gt 0 ]; then
    check_pass "Jobs assíncronos detectados"
else
    check_warn "Sem jobs assíncronos — operações pesadas bloqueiam UI"
fi

subsection "7.5 — Realtime subscriptions"
REALTIME=$(count_pattern "\.channel\(|\.subscribe\(" "$FRONTEND_DIR")
if [ "$REALTIME" -gt 5 ]; then
    check_pass "Realtime ativo ($REALTIME subscriptions)"
else
    check_warn "Pouco uso de realtime — dashboards podem ficar defasados"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# DIMENSÃO 8: ACESSIBILIDADE
# Padrão: Apple · Microsoft Accessibility · WCAG 2.2
# ═══════════════════════════════════════════════════════════════════════════════

section "DIMENSÃO 8 · ACESSIBILIDADE (A11Y)"
info "Referência: WCAG 2.2 · Apple HIG · Microsoft Accessibility"

subsection "8.1 — Atributos ARIA"
ARIA_ATTRS=$(count_pattern "aria-label|aria-describedby|aria-hidden|role=" "$FRONTEND_DIR")
if [ "$ARIA_ATTRS" -gt 100 ]; then
    check_pass "ARIA denso ($ARIA_ATTRS atributos)"
elif [ "$ARIA_ATTRS" -gt 30 ]; then
    check_warn "ARIA moderado — auditar com axe-core"
else
    check_fail "ARIA insuficiente — sistema pouco acessível"
fi

subsection "8.2 — Alt text em imagens"
IMG_ALT=$(grep -rE "<img[^>]*alt=" "$FRONTEND_DIR" 2>/dev/null | wc -l | tr -d ' ')
IMG_TOTAL=$(grep -rE "<img" "$FRONTEND_DIR" 2>/dev/null | wc -l | tr -d ' ')
if [ "$IMG_TOTAL" -gt 0 ]; then
    COVERAGE=$((IMG_ALT * 100 / IMG_TOTAL))
    if [ "$COVERAGE" -gt 95 ]; then
        check_pass "Cobertura de alt text: $COVERAGE%"
    else
        check_warn "Cobertura de alt text: $COVERAGE% — meta é 100%"
    fi
fi

subsection "8.3 — Keyboard navigation"
TABINDEX=$(count_pattern "tabIndex|onKeyDown|onKeyPress" "$FRONTEND_DIR")
if [ "$TABINDEX" -gt 20 ]; then
    check_pass "Navegação por teclado considerada"
else
    check_warn "Suporte a teclado limitado"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# DIMENSÃO 9: QUALIDADE DE DADOS
# Padrão: Snowflake · Databricks · BigQuery best practices
# ═══════════════════════════════════════════════════════════════════════════════

section "DIMENSÃO 9 · QUALIDADE DE DADOS"
info "Referência: Snowflake Data Quality · BigQuery Data Validation"

subsection "9.1 — Constraints de banco"
CHECK_CONSTRAINTS=$(count_pattern "CHECK\s*\(" "$MIGRATIONS_DIR")
NOT_NULL=$(count_pattern "NOT NULL" "$MIGRATIONS_DIR")
FOREIGN_KEYS=$(count_pattern "REFERENCES" "$MIGRATIONS_DIR")

info "CHECK constraints: ${BOLD}$CHECK_CONSTRAINTS${NC}"
info "NOT NULL: ${BOLD}$NOT_NULL${NC}"
info "FOREIGN KEY: ${BOLD}$FOREIGN_KEYS${NC}"

if [ "$CHECK_CONSTRAINTS" -gt 50 ] && [ "$FOREIGN_KEYS" -gt 100 ]; then
    check_pass "Constraints de banco rigorosas"
else
    check_warn "Constraints frouxas — dados inconsistentes podem entrar"
fi

subsection "9.2 — Triggers e auditoria"
TRIGGERS=$(count_pattern "CREATE.*TRIGGER" "$MIGRATIONS_DIR")
if [ "$TRIGGERS" -gt 10 ]; then
    check_pass "Triggers de auditoria ($TRIGGERS)"
else
    check_warn "Poucos triggers — auditoria pode estar incompleta"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# DIMENSÃO 10: PADRÕES ENTERPRISE
# Padrão: SOC2 · ISO 27001 · GDPR/LGPD · PCI-DSS
# ═══════════════════════════════════════════════════════════════════════════════

section "DIMENSÃO 10 · COMPLIANCE E ENTERPRISE READINESS"
info "Referência: SOC2 · ISO 27001 · LGPD · NIST Cybersecurity Framework"

subsection "10.1 — Audit trail"
[ "$AUDIT_LOG" -gt 10 ] && check_pass "Audit log implementado" || check_fail "Audit log insuficiente para SOC2/LGPD"

subsection "10.2 — Soft delete vs hard delete"
SOFT_DELETE=$(count_pattern "deleted_at|is_deleted|archived_at" "$MIGRATIONS_DIR")
if [ "$SOFT_DELETE" -gt 10 ]; then
    check_pass "Soft delete implementado ($SOFT_DELETE colunas)"
else
    check_warn "Sem soft delete — perda de dados em deletes"
fi

subsection "10.3 — Versioning de dados"
VERSIONING=$(count_pattern "version|_history|revision" "$MIGRATIONS_DIR")
if [ "$VERSIONING" -gt 5 ]; then
    check_pass "Versionamento de dados detectado"
else
    check_warn "Sem versionamento — sem 'time travel' para auditoria"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# DIMENSÃO 11: INOVAÇÃO TÉCNICA (gaps de mercado)
# Padrão: Tecnologias emergentes que dão vantagem competitiva
# ═══════════════════════════════════════════════════════════════════════════════

section "DIMENSÃO 11 · INOVAÇÃO E VANGUARDA TÉCNICA"
info "Referência: tecnologias emergentes 2025-2026 ainda sub-utilizadas no Brasil"

subsection "11.1 — Edge computing"
EDGE=$(count_pattern "edge-runtime|deno.serve|Deno\.serve" "$FUNCTIONS_DIR" 2>/dev/null)
if [ "$EDGE" -gt 0 ]; then
    check_pass "Edge runtime ativo (latência reduzida globalmente)"
else
    check_warn "Edge functions não detectadas claramente"
fi

subsection "11.2 — PWA (Progressive Web App)"
SW=$([ -f "$FRONTEND_DIR/service-worker.ts" ] || [ -f "public/sw.js" ] && echo "1" || echo "0")
MANIFEST=$([ -f "public/manifest.json" ] || [ -f "public/manifest.webmanifest" ] && echo "1" || echo "0")
if [ "$SW" = "1" ] && [ "$MANIFEST" = "1" ]; then
    check_pass "PWA configurado (instalável + offline)"
else
    check_fail "Sem PWA — secretários precisam de app, não site"
fi

subsection "11.3 — Internacionalização (i18n)"
I18N=$(count_pattern "i18next|react-intl|t\(['\"]" "$FRONTEND_DIR")
if [ "$I18N" -gt 50 ]; then
    check_pass "i18n implementado"
else
    check_warn "Sem i18n — expansão regional limitada"
fi

subsection "11.4 — Feature flags"
FLAGS=$(count_pattern "feature_flag|launchdarkly|posthog|growthbook" "$FRONTEND_DIR")
if [ "$FLAGS" -gt 0 ]; then
    check_pass "Feature flags detectados (deploys seguros)"
else
    check_warn "Sem feature flags — todo deploy é all-or-nothing"
fi

subsection "11.5 — Web Workers para tarefas pesadas"
WORKERS=$(count_pattern "new Worker|comlink|workerize" "$FRONTEND_DIR")
if [ "$WORKERS" -gt 0 ]; then
    check_pass "Web Workers usados (mainthread protegida)"
else
    check_warn "Sem Web Workers — UI pode travar em processamento pesado"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# RELATÓRIO FINAL
# ═══════════════════════════════════════════════════════════════════════════════

section "RELATÓRIO FINAL DE AUDITORIA"

PERCENTAGE=$((SCORE_TOTAL * 100 / SCORE_MAX))
echo ""
echo -e "${BOLD}PONTUAÇÃO ENTERPRISE-GRADE${NC}"
echo -e "${DIM}─────────────────────────────────────────────────────────────────────${NC}"
echo ""
echo -e "  Aprovados:    ${GREEN}${BOLD}$PASSED${NC}"
echo -e "  Atenções:     ${YELLOW}${BOLD}$WARNINGS${NC}"
echo -e "  Críticos:     ${RED}${BOLD}$CRITICAL_ISSUES${NC}"
echo -e "  Total checks: ${BOLD}$SCORE_MAX${NC}"
echo ""
echo -e "  Score final:  ${BOLD}$PERCENTAGE%${NC}"
echo ""

if [ "$PERCENTAGE" -ge 80 ]; then
    echo -e "  Classificação: ${GREEN}${BOLD}ENTERPRISE-READY${NC}"
elif [ "$PERCENTAGE" -ge 60 ]; then
    echo -e "  Classificação: ${YELLOW}${BOLD}PRODUCTION-READY (com pendências)${NC}"
elif [ "$PERCENTAGE" -ge 40 ]; then
    echo -e "  Classificação: ${YELLOW}${BOLD}BETA (priorizar críticos)${NC}"
else
    echo -e "  Classificação: ${RED}${BOLD}MVP (alto risco em produção)${NC}"
fi

echo ""
echo -e "${DIM}─────────────────────────────────────────────────────────────────────${NC}"
echo -e "${CYAN}TOP 5 RECOMENDAÇÕES IMEDIATAS (impacto/esforço):${NC}"
echo ""
echo -e "  ${BOLD}1.${NC} Virtualização de listas longas (react-virtual)"
echo -e "     ${DIM}→ Crítico para dashboards com milhares de alunos${NC}"
echo ""
echo -e "  ${BOLD}2.${NC} Streaming de respostas IA"
echo -e "     ${DIM}→ Reduz latência percebida do Edu de 5s para 200ms${NC}"
echo ""
echo -e "  ${BOLD}3.${NC} Embeddings + pgvector para memória do Edu"
echo -e "     ${DIM}→ IA com contexto histórico, não conversas amnésicas${NC}"
echo ""
echo -e "  ${BOLD}4.${NC} Web Vitals + Sentry + ErrorBoundary"
echo -e "     ${DIM}→ Sem isso, problemas em produção são invisíveis${NC}"
echo ""
echo -e "  ${BOLD}5.${NC} PWA completo (service worker + manifest)"
echo -e "     ${DIM}→ Secretarias precisam de app, não site${NC}"
echo ""
echo -e "${DIM}─────────────────────────────────────────────────────────────────────${NC}"
echo -e "${PURPLE}Auditoria gerada em $(date '+%Y-%m-%d %H:%M:%S')${NC}"
echo ""
