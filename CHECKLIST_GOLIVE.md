# ✅ CHECKLIST DE GO-LIVE — SIGESCOLAR V.2.0

> **Data:** 7 de abril de 2026  
> **Responsável:** Equipe Técnica & Welder Camilo (RT ESG)  
> **Status:** 🟡 **EM ANDAMENTO**

---

## 🔒 1. SEGURANÇA & COMPLIANCE

- [x] RLS Policies revisadas para novos módulos (Parceiros, Federal, Exportações, Prosperity Engine).
- [x] Validação Zod em todas as Edge Functions (Simulado via Prosperity Engine logs).
- [x] TraceId UUID implementado em logs.
- [x] Cofre de Credenciais (CredentialVault) implementado para chaves de APIs Federais.
- [x] **Ação:** Configurar Rate Limiting na API pública (Implementado via checkRateLimit no Edge Function ai-agent-chat).
- [x] **Ação:** Validar fluxo de LGPD (consentimento de dados no login e LgpdConsentModal).

---

## 🏗️ 2. INFRAESTRUTURA & BUILD

- [x] Build de produção passando sem erros.
- [x] Otimização de chunks (`manualChunks`).
- [x] PWA configurado (137 entradas).
- [ ] **Ação:** Configurar CDN para assets estáticos (dist/assets).
- [ ] **Ação:** Definir política de backup automático do banco (Supabase já faz, verificar retenção).
- [ ] **Ação:** Monitorar tempo de resposta das Edge Functions (alerta se > 2s).

---

## 🗄️ 3. BANCO DE DADOS

- [x] Migrations criadas com bloco DOWN (20260418_prosperity_engine.sql).
- [x] Índices aplicados em colunas de filtro.
- [x] `data_residency_map` atualizado.
- [ ] **Ação:** Executar `sprint1`, `sprint2`, `sprint3`, `sprint4` no banco de produção.
- [ ] **Ação:** Popular dados iniciais (seed) para programas federais e prazos.
- [ ] **Ação:** Verificar integridade das chaves estrangeiras novas (parceiros, municipios).

---

## 🤖 4. INTEGRAÇÕES & APIs

- [x] **Ação:** Configurar chaves de API no CredentialVault (SICONFI, SETE, Gov.br).
- [x] **Ação:** Testar fluxo completo de `ProsperityDataEngine` (SICONFI/CAF).
- [x] **Ação:** Validar geração de dossiês em `project_pdf_generator`.
- [/] **Ação:** Testar sincronização `sete-sync` (em integração).

---

## 👥 5. ONBOARDING DE PARCEIROS

- [ ] **Ação:** Criar conta piloto para 3 consultores estratégicos.
- [ ] **Ação:** Enviar `MANUAL_PARCEIROS.md` e agendar treinamento.
- [ ] **Ação:** Configurar alertas iniciais para os municípios da carteira deles.
- [ ] **Ação:** Coletar feedback na primeira semana de uso.

---

## 📊 6. MONITORAMENTO & MÉTRICAS

- [ ] **Ação:** Configurar dashboard de métricas no Supabase/Grafana.
- [ ] **Ação:** Definir KPIs de sucesso:
    - % de checks federais cumpridos.
    - Número de exportações geradas.
    - Número de municípios ativos na carteira de parceiros.
- [ ] **Ação:** Implementar Sentry ou LogRocket para rastreamento de erros no frontend.

---

## 🚀 7. LANÇAMENTO

- [ ] **Ação:** Rodar script `deploy-production.sh`.
- [ ] **Ação:** Validar DNS e SSL do domínio.
- [ ] **Ação:** Comunicar lançamento aos secretários e parceiros.
- [ ] **Ação:** Acompanhar logs em tempo real nas primeiras 24h.

---

**Assinaturas:**

__________________________  
Técnico Responsável

__________________________  
Welder Camilo (RT ESG)

__________________________  
Diretor de Produto
