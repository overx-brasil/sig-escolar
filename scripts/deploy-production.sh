#!/bin/bash
# ============================================================================
# SCRIPT DE DEPLOY AUTOMATIZADO — SIGESCOLAR V.2.0
# ============================================================================
# Executa build, migrations e deploy de Edge Functions no Supabase
# Uso: ./scripts/deploy-production.sh
# ============================================================================

set -e

echo "🚀 Iniciando Deploy do SIGESCOLAR V.2.0..."

# 1. Verificar CLI do Supabase
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI não encontrada. Instale com: npm i -g supabase"
    exit 1
fi

# 2. Build Frontend
echo "🔨 Rodando build de produção..."
npm run build

# 3. Executar Migrations
echo "🗄️ Aplicando Migrations no Banco..."
supabase db push

# 4. Deploy Edge Functions
echo "⚡ Fazendo Deploy de Edge Functions..."
supabase functions deploy check-federal-eligibility
supabase functions deploy export-federal
supabase functions deploy sete-sync
supabase functions deploy optimize-routes-v2
supabase functions deploy govbr-assinatura

# 5. Verificação de Saúde
echo " Verificando Saúde do Sistema..."
curl -f https://unkkymwudchikuzxsjpd.supabase.co/rest/v1/ || { echo "❌ API Indisponível"; exit 1; }

echo "✅ Deploy Concluído com Sucesso!"
echo "📦 Pacote: dist/ | Migrations: Supabase | Functions: Edge Runtime"
