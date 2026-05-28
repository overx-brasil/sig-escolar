# 📊 Diagramas de Arquitetura e Fluxos

## 🧩 Visão Geral dos Módulos e Funcionalidades

```mermaid
graph TD
    A[Sistema SIGESCOLAR] --> B[MODULO_MERENDA]
    A --> C[MODULO_PROFESSORES]
    A --> D[MODULO_VISTORIAS]
    A --> E[MODULO_INDICADORES]
    A --> F[MODULO_TRANSPORTE]
    
    B --> FUNC01[FUNC_01: Cardápio WhatsApp]
    B --> FUNC03[FUNC_03: Validade Lote Estoque]
    
    C --> FUNC02[FUNC_02: Estágio Probatório]
    
    D --> FUNC04[FUNC_04: Check Condições Local]
    D --> FUNC05[FUNC_05: Vistoria Bombeiros]
    
    E --> FUNC06[FUNC_06: IEG-M Mapa Interativo]
    E --> FUNC07[FUNC_07: Audiência Pública]
    E --> FUNC08[FUNC_08: PME/PNE Metas]
    
    F --> FUNC09[FUNC_09: Transporte Rural Funding]
    
    style A fill:#f9f,stroke:#333,stroke-width:2px
    style B fill:#bbf,stroke:#333,stroke-width:1px
    style C fill:#bbf,stroke:#333,stroke-width:1px
    style D fill:#bbf,stroke:#333,stroke-width:1px
    style E fill:#bbf,stroke:#333,stroke-width:1px
    style F fill:#bbf,stroke:#333,stroke-width:1px
    style FUNC01 fill:#bfb,stroke:#333,stroke-width:1px
    style FUNC02 fill:#bfb,stroke:#333,stroke-width:1px
    style FUNC03 fill:#bfb,stroke:#333,stroke-width:1px
    style FUNC04 fill:#bfb,stroke:#333,stroke-width:1px
    style FUNC05 fill:#bfb,stroke:#333,stroke-width:1px
    style FUNC06 fill:#bfb,stroke:#333,stroke-width:1px
    style FUNC07 fill:#bfb,stroke:#333,stroke-width:1px
    style FUNC08 fill:#bfb,stroke:#333,stroke-width:1px
    style FUNC09 fill:#bfb,stroke:#333,stroke-width:1px
```

## 🔄 Fluxo de Envio de Cardápio via WhatsApp (FUNC_01)

```mermaid
sequenceDiagram
    participant Usuário as Usuário (Secretaria/Merenda)
    participant UI as Interface Web
    participant API as Edge Function<br/>send-cardapio-whatsapp
    participant DB as Banco de Dados<br/>(Supabase)
    participant Twilio as Serviço Twilio
    participant Pais as Responsáveis

    Usuário->>UI: Acessa /cardapio/enviar-whatsapp
    UI->>Usuário: Exibe seletor de semana + preview
    Usuário->>UI: Seleciona semana e confirma envio
    UI->>API: POST /send-cardapio-whatsapp {school_id, semana_inicio, semana_fim}
    API->>DB: Valida entrada (Zod)
    API->>DB: Busca cardápio aprovado (meal_items whatsapp_approved=true)
    alt Cardápio não encontrado
        API-->>UI: Erro 400 - Cardápio não aprovado
    else Cardápio encontrado
        API->>DB: Monta mensagem formatada
        API->>DB: Busca pais com whatsapp_opt_in=true
        API->>Twilio: Enfileira mensagens (send_whatsapp_queue)
        Twilio->>Pais: Envia WhatsApp (individual ou lote)
        API->>DB: Registra envio (whatsapp_cardapio_sends)
        API-->>UI: Retorna {sent, errors, traceId}
        UI->>Usuário: Exibe resultado do envio
    end
```

## 📈 Fluxo de Verificação de Estágio Probatório (FUNC_02)

```mermaid
flowchart LR
    A[Diário: pg_cron check-probation-deadlines] --> B{Data de avaliação ± 30/7/0 dias?}
    B -->|Sim| C[Gerar notificação para avaliador]
    B -->|Não| D[Nenhuma ação]
    C --> E[Avaliador acessa /professores/estagio-probatorio]
    E --> F[Preenche formulário 8 dimensões]
    F --> G[Salva como rascunho]
    G --> H[Submete para revisão]
    H --> I[Professor visualiza e assina]
    I --> J[Status: assinado → homologado]
    J --> K[Gera PDF com QR Code]
    K --> L[Arquivado no sistema]
    
    style A fill:#ffe4b5,stroke:#333
    style B fill:#fffacd,stroke:#333
    style C fill:#ffdab9,stroke:#333
    style D fill:#f5f5dc,stroke:#333
    style E,F,G,H,I,J,K,L fill:#f0fff0,stroke:#333
```

## 🏗️ Arquitetura de Camadas (11 Leis Invioláveis)

```mermaid
graph TB
    subgraph Camada de Apresentação
        UI[Interface Web (React/Tailwind)]
        Mobile[App Mobile (PWA)]
    end
    
    subgraph Camada de Aplicação
        API[Edge Functions (Deno)]
        Auth[Autenticação (GoTrue)]
        Webhooks[Webhooks/Triggers]
    end
    
    subgraph Camada de Dados
        DB[(Supabase PostgreSQL)]
        Storage[Armazenamento de Arquivos]
        Cache[Redis/Memory Cache]
    end
    
    subgraph Camada de Infraestrutura
        LB[Load Balancer]
        WAF[Web Application Firewall]
        CDN[Content Delivery Network]
        Monitoring[Logging & Monitoring]
    end
    
    UI -->|HTTPS/WSS| LB
    Mobile -->|HTTPS/WSS| LB
    LB -->|HTTP| API
    LB -->|HTTP| Auth
    API -->|SQL/RLS| DB
    API -->|GET/PUT| Storage
    API -->|GET/SET| Cache
    Auth -->|SQL| DB
    Webhooks -->|HTTP| API
    
    %% Aplicação das 11 Leis
    classDef lei1 fill:#e6f7ff,stroke:#1890ff;
    classDef lei2 fill:#e6f7ff,stroke:#1890ff;
    classDef lei3 fill:#e6f7ff,stroke:#1890ff;
    classDef lei4 fill:#e6f7ff,stroke:#1890ff;
    classDef lei5 fill:#e6f7ff,stroke:#1890ff;
    classDef lei6 fill:#e6f7ff,stroke:#1890ff;
    classDef lei7 fill:#e6f7ff,stroke:#1890ff;
    classDef lei8 fill:#e6f7ff,stroke:#1890ff;
    classDef lei9 fill:#e6f7ff,stroke:#1890ff;
    classDef lei10 fill:#e6f7ff,stroke:#1890ff;
    classDef lei11 fill:#e6f7ff,stroke:#1890ff;
    
    %% Lei 1: Zod Validation
    API -->|Validação de Entrada| Zod[Zod Schema Validation]
    class Zod lei1;
    
    %% Lei 2: TraceID Logging
    API -->|Inclui traceId em todos logs| Logger[Structured Logging]
    class Logger lei2;
    
    %% Lei 3: RLS Fechado
    DB -->|Políticas RLS por tabela| RLS[Row Level Security]
    class RLS lei3;
    
    %% Lei 4: Criptografia Total
    DB -->|AES-256 em repouso| Crypto[Criptografia]
    API -->|TLS 1.3 em trânsito| TLS[Transporte Seguro]
    class Crypto,TLS lei4;
    
    %% Lei 5: Auditoria Imutável
    DB -->|Tabela append-only| Audit[Log de Auditoria]
    class Audit lei5;
    
    %% Lei 6: Fallback Perpétuo
    API -->|Circuit Breaker + Fallbacks| Fallback[Mecanismos de Fallback]
    class Fallback lei6;
    
    %% Lei 7: Cache Inteligente
    API -->|Cache em múltiplas camadas| CacheLayer[Cache L1/L2/L3]
    class CacheLayer lei7;
    
    %% Lei 8: Rate Limit Adaptativo
    API -->|Limites dinâmicos por IP/usuario| RateLimit[Taxas Adaptativas]
    class RateLimit lei8;
    
    %% Lei 9: Balanceamento de Carga
    LB -->|Algoritmos de distribuição| LBAlg[Balanceamento de Carga]
    class LBAlg lei9;
    
    %% Lei 10: API Forge
    API -->|OpenAPI/SDK generation| APIDocs[Documentação Automática]
    class APIDocs lei10;
    
    %% Lei 11: Glass Design
    UI -->|Componentes acessíveis WCAG 2.1 AA| Glass[Design Transparente]
    Mobile -->|Componentes acessíveis WCAG 2.1 AA| Glass
    class Glass lei11;
    
    %% Estilos gerais
    class Camada fill:#f9f9f9,stroke:#ccc,stroke-width:1px;
    class Camada de Apresentação,Camada de Aplicação,Camada de Dados,Camada de Infraestrutura Camada;
```

## 📋 Legenda das Cores nos Diagramas
- **Módulos**: Azul claro (#bbf)
- **Funcionalidades**: Verde claro (#bfb)
- **Fluxos principais**: Azul escuro ou preto
- **Decisões/condições**: Losangos
- **Armazenamento**: Cilindros
- **Serviços externos**: Retângulos com bordas duplas

## 🔗 Conexões com Outros Documentos
- [[000_HOME_SIGESCOLAR]] - Página inicial
- [[MOC_-_Funcionalidades]] - Visão geral das funcionalidades
- [[MOC_-_Framework_Tecnico]] - As 11 Leis Invioláveis
- [[FUNC_01_Cardapio_WhatsApp]] - Detalhes da funcionalidade WhatsApp
- [[FUNC_02_Estagio_Probatorio]] - Detalhes da funcionalidade de estágio

---
*Diagramas gerados em: {{date}}*
*Atualize conforme a arquitetura evolui.*