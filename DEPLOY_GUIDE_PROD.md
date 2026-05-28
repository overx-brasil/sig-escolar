# Guia de Deploy para Produção - SigEscolar V2.0

Este documento descreve as etapas para subir efetivamente o SigEscolar V2.0 para os ambientes de produção (Vercel para o Front-End e Supabase para o Back-End).

## 1. Deploy do Front-End (Vercel)

O projeto já está configurado com o arquivo `vercel.json` na raiz, o que garante as rotas corretas (rewrites) e as diretrizes de segurança de Headers HTTP no servidor de borda.

### Via Vercel CLI
Se você possui a CLI instalada:
```bash
# 1. Faça login na sua conta Vercel
npx vercel login

# 2. Inicialize o link com o projeto
npx vercel link

# 3. Suba para o ambiente de Preview (Testes na nuvem)
npx vercel

# 4. Suba definitivamente para Produção
npx vercel --prod
```

### Via Integração com o GitHub (Recomendado)
1. Faça push do seu código para o repositório Git.
2. No painel da Vercel, clique em "Add New Project" e importe o seu repositório.
3. Certifique-se de configurar as seguintes **Environment Variables**:
   - `VITE_SUPABASE_URL`: (URL do seu banco Supabase)
   - `VITE_SUPABASE_ANON_KEY`: (Chave pública do Supabase)
   - Qualquer outra API key (OpenAI, Perigon, GovBR) usada no frontend.
4. O build (`npm run build`) e o diretório de saída (`dist`) serão detectados automaticamente.

## 2. Deploy do Back-End (Supabase)

Todas as tabelas, políticas (RLS) e Edge Functions estão configuradas. Para subir isso ao Supabase de Produção, execute os comandos do Supabase CLI.

### Edge Functions
Para subir TODAS as mais de 60 Edge Functions (IA, INEP, FNDE, etc) para a produção:

```bash
# 1. Logar no Supabase localmente (caso não tenha feito)
npx supabase login

# 2. Linkar seu projeto local com o projeto do Supabase de Produção
npx supabase link --project-ref <SUA_REFERENCIA_DE_PROJETO>

# 3. Subir todas as Edge Functions
npx supabase functions deploy
```
*(Nota: Lembre-se de configurar as secrets do Supabase usando `npx supabase secrets set NOME_DA_CHAVE=valor` para todas as chaves privadas que as Edge Functions usam, como chaves JWT do GovBR, chaves do Resend para email, OpenAI API keys, ou as chaves de observabilidade da Latitude: `LATITUDE_API_KEY` e `LATITUDE_PROJECT_SLUG`).*

### Banco de Dados (Migrations)
Se você estiver utilizando um novo banco de dados para a produção:

```bash
# Sincroniza o schema de produção com o estado atual das migrations locais
npx supabase db push
```

## Checklist de Prontidão

- [x] Testes Typecheck (`npm run typecheck`) estão zerados.
- [x] Testes Unitários (`npm run test`) estão passando.
- [x] Security Hardening RPC finalizado (Segurança das funções anon removidas).
- [x] O Build (`npm run build`) foi testado localmente sem falhas.
- [x] Configuração Vercel gerada (`vercel.json`).
- [ ] Variáveis de ambiente configuradas na Vercel.
- [ ] Secrets configurados no Supabase.

A plataforma está pronta e enxuta para a produção!
