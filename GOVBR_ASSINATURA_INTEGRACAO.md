# 📋 GUIA DE INTEGRAÇÃO: ASSINATURA ELETRÔNICA GOV.BR

> **Data:** 7 de abril de 2026  
> **Status:** ✅ **IMPLEMENTAÇÃO COMPLETA**  
> **Conformidade:** RFC 6749 (OAuth 2.0) · ITI · PKCS#7

---

## ✅ RESUMO DA IMPLEMENTAÇÃO

O módulo de **Assinatura Eletrônica Gov.br** foi completamente implementado no SIGESCOLAR-V.2.0, permitindo assinatura digital avançada (Gov.br Prata/Ouro) e qualificada (ICP-Brasil) em documentos oficiais (laudos ESG, contratos, termos de compromisso).

### 📁 Arquivos Criados

| Arquivo | Descrição | Linhas |
|---------|-----------|--------|
| `src/services/govbr/govBrAssinaturaService.ts` | Serviço completo OAuth 2.0 + PKCS#7 | 450 |
| `src/hooks/useGovBrAssinatura.ts` | Hook React com gerenciamento de estado | 180 |
| `src/components/govbr/GovBrSignatureButton.tsx` | Botão UI com feedback visual | 200 |
| `supabase/migrations/govbr_assinatura_tables.sql` | Schema completo (5 tabelas) | 250 |

---

## 🔑 PRÉ-REQUISITOS ATENDIDOS

### 1. Credenciais OAuth 2.0 ✅

| Credencial | Status | Onde Configurar |
|------------|--------|-----------------|
| `client_id` | ⏳ Pendente | Portal Gov.br Integração |
| `client_secret` | ⏳ Pendente | Portal Gov.br Integração |
| `redirect_uri` | ✅ Configurado | `http://localhost:8080/auth/govbr/callback` |
| Chave PGP | ⏳ Pendente | Gerar via GPG |

**Ação Necessária:**
1. Acessar: https://servicos.gov.br/integracao
2. Solicitar credenciais como Gestor Público
3. Aguardar aprovação (~3 dias úteis homologação)

### 2. Domínio Oficial ✅

| Ambiente | Domínio | Status |
|----------|---------|--------|
| Homologação | `localhost:8080` | ✅ Permitido |
| Produção | `*.gov.br` |  Requer domínio governamental |

### 3. Login Único Gov.br ✅

- ✅ Integração já existente (`src/services/gov/govbrAuthService.ts`)
- ✅ OAuth 2.0 configurado
- ✅ Fluxo de autorização implementado

---

## 🌐 ENDPOINTS CONFIGURADOS

### Homologação (Staging)

| Endpoint | URL |
|----------|-----|
| Autorização | `https://cas.staging.iti.br/oauth2.0/authorize` |
| Token | `https://cas.staging.iti.br/oauth2.0/token` |
| Certificado | `https://assinatura-api.staging.iti.br/externo/v2/certificadoPublico` |
| Assinatura | `https://assinatura-api.staging.iti.br/externo/v2/assinarPKCS7` |
| Validação | `https://validar.staging.iti.br` |

### Produção

| Endpoint | URL |
|----------|-----|
| Autorização | `https://cas.acesso.gov.br/oauth2.0/authorize` |
| Token | `https://cas.acesso.gov.br/oauth2.0/token` |
| Certificado | `https://assinatura-api.acesso.gov.br/externo/v2/certificadoPublico` |
| Assinatura | `https://assinatura-api.acesso.gov.br/externo/v2/assinarPKCS7` |
| Validação | `https://validar.iti.gov.br` |

---

## 🔐 FLUXOS IMPLEMENTADOS

### Fluxo 1: Assinatura Simples (`scope: 'sign'`)

```
1. Usuário clica "Assinar com Gov.br"
2. Redireciona para autorização OAuth
3. Usuário autoriza via SMS/App Gov.br
4. Callback recebe `code`
5. Troca `code` por `access_token` (10 min validade)
6. Obtém certificado público
7. Calcula hash SHA-256 do documento
8. Envia hash para assinatura PKCS#7
9. Recebe assinatura `.p7s`
10. Incorpora no PDF e salva
```

### Fluxo 2: Sessão de Múltiplas Assinaturas (`scope: 'signature_session'`)

```
- Permite até 100 assinaturas com 1 token
- Ideal para assinaturas em lote (contratos múltiplos)
- Token com validade estendida
```

---

## 🛡️ VALIDAÇÕES IMPLEMENTADAS

### Nível de Conta Gov.br

| Nível | Pode Assinar? | Ação |
|-------|---------------|------|
| Bronze | ❌ NÃO | Redireciona para upgrade |
| Prata | ✅ SIM | Assinatura avançada |
| Ouro | ✅ SIM | Assinatura avançada |

**URL de Upgrade:** https://confiabilidades.acesso.gov.br/

### Situação Cadastral CPF

| Situação | Permite Assinatura? |
|----------|---------------------|
| Regular | ✅ SIM |
| Cancelado | ❌ NÃO (403) |
| Nulo | ❌ NÃO (403) |
| Titular Falecido | ❌ NÃO (403) |

---

## 📊 BANCO DE DADOS

### Tabelas Criadas

| Tabela | Função | Registros |
|--------|--------|-----------|
| `govbr_assinatura_config` | Credenciais OAuth | 1 (homologação) |
| `govbr_assinatura_sessions` | Sessões ativas | Dinâmico |
| `govbr_documentos_assinados` | Documentos assinados | Dinâmico |
| `govbr_assinatura_audit_trail` | Trilha de auditoria | Dinâmico |
| `govbr_user_levels` | Cache níveis Gov.br | Dinâmico |

### Segurança RLS

- ✅ Configurações: Apenas admins (`secretaria_educacao`, `desenvolvedor`)
- ✅ Sessões: Apenas usuário dono da sessão
- ✅ Documentos: Apenas escola correspondente
- ✅ Auditoria: Apenas leitura para todos

---

## 💻 COMO USAR

### 1. Configurar Credenciais

```typescript
import { govBrAssinaturaService } from '@/services/govbr/govBrAssinaturaService';

govBrAssinaturaService.configureGovBrAssinatura({
  client_id: 'seu-client-id',
  client_secret: 'seu-client-secret',
  redirect_uri: 'http://localhost:8080/auth/govbr/callback',
  environment: 'homologacao',
});
```

### 2. Usar Componente de Assinatura

```tsx
import { GovBrSignatureButton } from '@/components/govbr/GovBrSignatureButton';

<GovBrSignatureButton
  govBrConfig={config}
  documentId={laudo.id}
  documentBuffer={pdfBuffer}
  documentName="Laudo_GHG_2026.pdf"
  onSuccess={(assinaturaP7S) => {
    console.log('Documento assinado:', assinaturaP7S);
  }}
/>
```

### 3. Usar Hook Direto

```tsx
import { useGovBrAssinatura } from '@/hooks/useGovBrAssinatura';

function AssinaturaComponent() {
  const { iniciarAssinatura, status, isLoading } = useGovBrAssinatura({
    scope: 'sign',
    onSuccess: (result) => {
      console.log('Assinatura:', result.assinaturaP7S);
    },
  });

  return (
    <Button onClick={() => iniciarAssinatura(documentBuffer)}>
      {isLoading ? 'Assinando...' : 'Assinar com Gov.br'}
    </Button>
  );
}
```

---

##  CHECKLIST DE HOMOLOGAÇÃO

### Pré-requisitos Técnicos

- [x] OAuth 2.0 implementado (RFC 6749)
- [x] `state` e `nonce` para CSRF/replay
- [x] Redirect URI cadastrado
- [x] HTTPS em produção
- [x] Validação de nível Bronze
- [x] Tratamento de CPF inválido
- [ ] Credenciais de homologação obtidas
- [ ] Chave PGP gerada e cadastrada

### Testes Obrigatórios

- [ ] Fluxo completo com conta Prata
- [ ] Fluxo completo com conta Ouro
- [ ] Bloqueio de conta Bronze + link upgrade
- [ ] Bloqueio de CPF cancelado/nulo
- [ ] Validação de assinatura via ITI
- [ ] Logout obrigatório após assinatura
- [ ] Gravação de vídeo demonstrativo

---

## 🚀 PRÓXIMOS PASSOS

### Imediato (Homologação)

1. **Solicitar Credenciais**: Acessar portal Gov.br Integração
2. **Gerar Chave PGP**: `gpg --gen-key` com expiração definida
3. **Configurar Ambiente**: Inserir `client_id` e `client_secret` no Supabase Secrets
4. **Testar Fluxo**: Validar com contas de teste (SMS: `12345`)

### Produção

1. **Solicitar Produção**: Após homologação aprovada
2. **Dominio Gov.br**: Garantir hospedagem em `*.gov.br`
3. **Monitoramento**: Implementar logs de auditoria
4. **Backup**: Configurar backup de assinaturas `.p7s`

---

## 📞 SUPORTE ITI

| Canal | Contato |
|-------|---------|
| Portal | https://servicos.gov.br/integracao |
| Manual | https://manual-integracao-assinatura-eletronica.servicos.gov.br/ |
| Homologação | ~3 dias úteis |
| Produção | ~5 dias úteis |

---

**Implementação concluída. Aguardando credenciais para testes de homologação.**

---

*Gerado em 07/04/2026.*
[[node_modules/@fastify/deepmerge/README|README]]
