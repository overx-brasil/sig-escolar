#!/bin/bash
# ============================================================
# SIG ESCOLAR — Validação das 11 Leis Invioláveis
# Rodar: bash scripts/validate-11-laws.sh
# ============================================================

echo "╔══════════════════════════════════════════════════╗"
echo "║  VALIDAÇÃO DAS 11 LEIS INVIOLÁVEIS              ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""

PASS=0
FAIL=0

check() {
  local lei=$1
  local desc=$2
  local result=$3
  if [ "$result" -gt 0 ]; then
    echo "✅ Lei $lei: $desc ($result ocorrências)"
    PASS=$((PASS+1))
  else
    echo "❌ Lei $lei: $desc (NENHUMA ocorrência — VERIFICAR)"
    FAIL=$((FAIL+1))
  fi
}

check_zero() {
  local lei=$1
  local desc=$2
  local result=$3
  if [ "$result" -eq 0 ]; then
    echo "✅ Lei $lei: $desc (0 ocorrências — correto)"
    PASS=$((PASS+1))
  else
    echo "❌ Lei $lei: $desc ($result ocorrências encontradas — CORRIGIR)"
    FAIL=$((FAIL+1))
  fi
}

# Lei I: Zod em Edge Functions
ZOD_COUNT=$(grep -rl "safeParse\|\.parse(" supabase/functions/ 2>/dev/null | wc -l)
check "I" "Zod em Edge Functions" $ZOD_COUNT

# Lei II: TraceId em Edge Functions
TRACE_COUNT=$(grep -rl "traceId\|crypto.randomUUID" supabase/functions/ 2>/dev/null | wc -l)
check "II" "TraceId em Edge Functions" $TRACE_COUNT

# Lei II: Audit log no frontend
AUDIT_COUNT=$(grep -rl "logAudit" src/ 2>/dev/null | wc -l)
check "II" "logAudit no frontend" $AUDIT_COUNT

# Lei III: Zero mocks em production
MOCK_COUNT=$(grep -rl "mock\|fake\|dummy\|placeholder" src/ supabase/ 2>/dev/null | grep -v test | grep -v spec | grep -v demo | wc -l)
check_zero "III" "Zero mocks em código de produção" $MOCK_COUNT

# Lei IV: staleTime em useQuery
CACHE_COUNT=$(grep -rl "staleTime" src/ 2>/dev/null | wc -l)
check "IV" "staleTime em hooks (TanStack Query)" $CACHE_COUNT

# Lei V: RLS em migrations
RLS_COUNT=$(grep -c "ENABLE ROW LEVEL SECURITY" supabase/migrations/*.sql 2>/dev/null)
check "V" "ENABLE ROW LEVEL SECURITY em migrations" $RLS_COUNT

# Lei VI: Paleta de cores (primary #6C5CE7)
COLOR_COUNT=$(grep -rl "6C5CE7\|primary" src/components/ 2>/dev/null | wc -l)
check "VI" "Paleta primary (#6C5CE7) em componentes" $COLOR_COUNT

# Lei VII: Integrações gov.br
GOV_COUNT=$(grep -rl "gov.br\|viaCEP\|ibge\|govbr" supabase/functions/ src/ 2>/dev/null | wc -l)
check "VII" "Integrações gov.br no codebase" $GOV_COUNT

# Lei VIII: Testes existem
TEST_COUNT=$(find . -name "*.test.ts" -o -name "*.spec.ts" 2>/dev/null | wc -l)
check "VIII" "Arquivos de teste" $TEST_COUNT

# Lei IX: Exportação PDF com hash
PDF_COUNT=$(grep -rl "jsPDF\|QRCode\|hash" src/ 2>/dev/null | wc -l)
check "IX" "Exportação PDF + hash + QR" $PDF_COUNT

# Lei X: Fallback offline
OFFLINE_COUNT=$(grep -rl "IndexedDB\|navigator.onLine\|offLine\|persistQueryClient" src/ 2>/dev/null | wc -l)
check "X" "Fallback offline (IndexedDB/onLine)" $OFFLINE_COUNT

# Lei XI: World Model / JEPA
JEPA_COUNT=$(grep -rl "world_model\|JEPA\|protocolo\|World Model" supabase/functions/ src/ 2>/dev/null | wc -l)
check "XI" "Referências World Model/JEPA" $JEPA_COUNT

# Linguagem humanizada: zero termos proibidos no UI
PROIBIDOS=$(grep -rl "Error 500\|Error 404\|Timeout\|Loading\.\.\.\|Submit\|Delete\|Permission denied\|Query returned" src/components/ src/pages/ 2>/dev/null | grep -v node_modules | wc -l)
check_zero "UX" "Termos técnicos proibidos no UI" $PROIBIDOS

echo ""
echo "════════════════════════════════════════════════"
echo "  RESULTADO: $PASS aprovadas | $FAIL reprovadas"
echo "════════════════════════════════════════════════"

if [ $FAIL -gt 0 ]; then
  echo "⚠️  Existem leis não cumpridas. Corrigir antes do deploy."
  exit 1
else
  echo "✅ Todas as leis validadas. Pronto para deploy."
  exit 0
fi
