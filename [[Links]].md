## 🛡️ Padrões de Resiliência (Invioláveis) 

Para garantir que o sistema não pare (High Availability):

1.  **Circuit Breaker:** Se o serviço de IA falhar repetidamente, o sistema muda automaticamente para o modo **Fallback** (ex: validar via QR Code ou Cartão Estudante) para não interromper o embarque.
2.  **Retries com Exponential Backoff:** As câmeras tentam reconectar ao servidor com intervalos crescentes para não derrubar a rede em caso de instabilidade.
3.  **Idempotência Garantida:** Cada captura possui um `trace_id`. Processar o mesmo frame duas vezes não gera duplicidade de registro de presença.

## 🔐 Segurança Zero Trust & LGPD

1.  **Criptografia em Repouso:** Todos os vetores faciais (embeddings) são criptografados com **AES-256**.
2.  **Criptografia em Trânsito:** Comunicação estrita via **gRPC + TLS 1.3**.
3.  **Validação Rigorosa de Schema:** Zod/Protobuf valida cada requisição na borda. Payloads malformados são rejeitados instantaneamente.
4.  **Privacidade:** *Nunca* armazenamos a foto original no banco transacional padrão. Apenas o vetor matemático (hash facial) na Vector DB segura.

## 🚀 Performance & Protocolos

-   **Edge Computing:** O reconhecimento ocorre preferencialmente no dispositivo (Edge) na escola/ônibus. Apenas o resultado é enviado à nuvem, economizando banda e reduzindo latência.
-   **Payload:** Uso de Protocol Buffers (Protobuf) para comunicação interna entre microsserviços (muito mais leve e rápido que JSON).

## 📊 Observabilidade (DevOps)

-   **Métricas Críticas:** Latência de reconhecimento (p99 < 200ms), Taxa de Acerto, Status do Circuit Breaker.
-   **Tracing:** OpenTelemetry distribuído para rastrear a requisição da câmera até o banco de dados.

---
**Status:** 📝 Em Design | **Responsável:** The API Forge | **Conexões:** [[RELATORIO_FINAL_CONSOLIDADO]], [[ARCHITECTURE]]