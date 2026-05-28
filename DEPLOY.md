# 🚀 Guia de Deploy — SIG Escolar V2.0

> Projeto **privado** — sem repositório GitHub público.

---

## 📦 Build Local

### Windows
```bash
build.bat
```

### Linux / Mac
```bash
npm run build
```

O build gera a pasta `dist/` com todos os arquivos estáticos prontos para deploy.

---

## 🖥️ Opções de Deploy

### 1. **Servidor Local (Nginx)**

Ideal para prefeituras com infraestrutura própria.

```nginx
server {
    listen 80;
    server_name sig.escolar.municipio.gov.br;
    root /var/www/sig-escolar/dist;
    index index.html;

    # SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache para assets
    location ~* \.(js|css|png|jpg|svg|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Gzip
    gzip on;
    gzip_types text/css application/javascript application/json;
}
```

### 2. **Docker**

```dockerfile
FROM nginx:alpine
COPY dist/ /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

Build e run:
```bash
docker build -t sig-escolar .
docker run -d -p 8080:80 sig-escolar
```

### 3. **Vercel (Privado)**

```bash
npm i -g vercel
vercel --prod
```

- Conta privada obrigatória
- Variables de ambiente configuradas no dashboard Vercel
- Domínio customizado: `sig.escolar.municipio.gov.br`

### 4. **Netlify (Privado)**

```bash
npm i -g netlify-cli
netlify deploy --prod --dir=dist
```

### 5. **FTP / cPanel**

Upload do conteúdo de `dist/` para `public_html/` via FTP.

---

## 🔑 Variáveis de Ambiente

Antes do deploy, configure:

| Variável | Descrição | Onde obter |
|----------|-----------|------------|
| `VITE_SUPABASE_URL` | URL do projeto Supabase | Dashboard Supabase → Settings → API |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave pública anon | Dashboard Supabase → Settings → API |

### No arquivo `.env` (desenvolvimento)
```
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

### No servidor de produção
Configure no painel do seu hosting (Vercel, Netlify, Nginx env, Docker env).

---

## 🔒 Segurança em Produção

- [ ] RLS habilitado em todas as tabelas (344 políticas ativas)
- [ ] `.env` **nunca** commitado ou versionado
- [ ] HTTPS habilitado (Let's Encrypt ou certificado do hosting)
- [ ] Headers de segurança configurados (`.htaccess` já incluso)
- [ ] Backups automáticos do banco Supabase
- [ ] Audit log ativo em todas operações CRUD

---

## 📊 Monitoramento (Opcional)

### Sentry (Erros em Runtime)
```bash
npm install @sentry/react @sentry/browser
```

Em `src/App.tsx`:
```typescript
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: "https://seu-dsn@sentry.io/projeto",
  environment: "production",
  tracesSampleRate: 0.5,
});
```

### Health Check
Edge function já existe em `/api/health-check`. Configure um monitor externo (UptimeRobot, BetterStack).

---

## 🔄 CI/CD Local (Alternativa ao GitHub Actions)

Crie um script `pre-deploy.bat`:

```batch
@echo off
echo Verificacoes pre-deploy...
call npx tsc --noEmit
if %errorlevel% neq 0 exit /b 1
call npm test
if %errorlevel% neq 0 exit /b 1
call npm run lint
if %errorlevel% neq 0 exit /b 1
call npm run build
if %errorlevel% neq 0 exit /b 1
echo Pronto para deploy!
```

---

*Última atualização: 2026-04-06*
