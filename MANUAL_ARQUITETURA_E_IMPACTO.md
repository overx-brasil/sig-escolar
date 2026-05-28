# Manual de Arquitetura, Integrações e Impacto — SigEscolar V2.0

Este documento fornece uma visão técnica e estratégica detalhada sobre o funcionamento do ecossistema SigEscolar V2.0, detalhando os fluxos de dados, as integrações federativas e o impacto direto na gestão pública municipal.

---

## 1. Visão Geral do Sistema
O SigEscolar V2.0 não é apenas um software de gestão escolar, mas um **Hub de Governança Digital Educacional**. Ele orquestra dados de campo, integrações ministeriais e inteligência artificial para maximizar a captação de recursos e a eficiência pedagógica.

---

## 2. Módulos Principais e Funções

| Módulo | Função Principal | Valor de Impacto |
| :--- | :--- | :--- |
| **Gestão Acadêmica** | Controle de matriculas, notas e frequências. | Garantia da base de dados para o Censo Escolar. |
| **Transporte Escolar** | Roteirização e monitoramento da frota rural/urbana. | Otimização de rotas (economia de até 30% em combustível). |
| **Alimentação (PNAE)** | Controle de estoque e cardápios nutricionais. | Conformidade com o FNDE e combate ao desperdício. |
| **Financeiro e FUNDEB** | Gestão de receitas, despesas e condicionalidades. | Garantia de repasses do VAAR e VAAT (FUNDEB). |
| **ESG e Carbono** | Monitoramento de emissões e selos de sustentabilidade. | Geração de créditos de carbono e conformidade ambiental. |
| **Acompanhamento Pedagógico** | Diagnóstico de aprendizagem e risco de evasão. | Aumento no IDEB e redução da evasão escolar. |

---

## 3. Gestão de Acesso e Hierarquia de Perfis (Multi-Tenant)

O SigEscolar V2.0 opera sob uma arquitetura **Multi-Tenant** com isolamento rigoroso via RLS (*Row Level Security*), garantindo que cada ente veja apenas seus próprios dados, enquanto permite supervisão técnica de alto nível.

### Perfis de Acesso e Impacto na Operação

| Perfil | Escopo de Atuação | Função Estratégica |
| :--- | :--- | :--- |
| **Super Admin (Master)** | Global (Toda a Rede) | Gestão de franquias, marketplace, chaves de API e saúde do servidor. |
| **Consultor Estratégico** | Transversal (Múltiplos Municípios) | Auditoria técnica e suporte à implantação. Possui visão comparativa de performance. |
| **Secretário(a) de Educação** | Municipal | Tomada de decisão orçamentária e pedagógica em nível de rede. |
| **Diretor(a) Escolar** | Unidade de Ensino | Gestão administrativa da escola, controle de estoque e merenda. |
| **Operacional (Prof./Driver)** | Turma / Rota | Lançamento de dados de campo (frequência, notas, check-list de frota). |

### Fluxo de Controle de Usuários (TC - Controle Total)
1. **Provisionamento**: Super Admins habilitam novos municípios e consultores.
2. **Habilitação de Módulos**: Cada município pode ter módulos específicos (ex: apenas transporte ou gestão total).
3. **Auditoria de Logs**: Todas as ações críticas (assinaturas Gov.BR, alterações financeiras) são logadas com o ID do usuário e IP, garantindo rastreabilidade para auditorias do Tribunal de Contas.
4. **Isolamento de Dados**: Usuários de um município "A" jamais conseguem acessar metadados do município "B", graças à camada de segurança nativa no banco de dados.

---

## 3. Fluxo de Integrações (Pontes Federativas)

A plataforma utiliza o motor **SIG-C (Compliance Gateway)** para sincronizar dados com os sistemas federais.

### 0. Barramento Federal (Sincronia Webhooks em Tempo Real)
O SigEscolar vai além da exportação passiva de relatórios. Implementamos um gateway de transações chamado **Barramento Federal**.
*   **Fluxo**: Evento (ex: Matrícula Aprovada) → Edge Queue (`federal_sync_queue`) → Worker Serverless → MEC/FNDE.
*   **Função**: Transmissão assíncrona automática via webhooks. Quando o gestor atualiza uma rota do transporte escolar, a FNDE é notificada.
*   **Impacto**: Redução a zero do retrabalho de final de ano (digitação dupla no Censo).

### A. Integração INEP / Educacenso
*   **Fluxo**: `SigEscolar` ↔ `API INEP`
*   **Função**: Validação em tempo real de dados de alunos e docentes.
*   **Impacto**: Evita glosas (perda de recursos) por dados inconsistentes no Censo Escolar.

### B. Criptografia Pós-Quântica (PQC)
*   **Serviço**: `PQCCryptoService` (Dilithium2 / Kyber512)
*   **Função**: Assinatura digital de documentos e transmissões federativas resistente a computadores quânticos.
*   **Impacto**: Garante a imutabilidade e validade jurídica de longo prazo para dados de menores e convênios federais.

---

## 4. IA de Antecipação (Predictive Analytics)

A arquitetura do SigEscolar V3.0 introduz o conceito de **Inteligência Proativa**, saindo do modelo reativo clássico de sistemas de gestão.

### O Agente de Alerta Precoce (Prevenção de Evasão)
Implementamos um Edge Worker (`predictive-dropout-worker`) que atua como um "Vigia Silencioso" 24/7 sobre os dados transacionais (Frequência e Notas).
*   **A Base Preditiva**: Uma view materializada (`v_student_risk_factors`) consolida o histórico de frequência dos últimos 90 dias e a variação da curva de notas.
*   **Heurística de Risco**: O algoritmo cruza dados de faltas (>10%) e dias sem presença para gerar um `risk_score` de 0 a 100.
*   **Ação Autônoma**: Quando o risco atinge o nível **ALTO** ou **CRÍTICO**, uma *Database Trigger* (`trg_dropout_alert`) insere automaticamente uma notificação na fila do Barramento para o Conselho Tutelar ou envia alertas via webhook (WhatsApp).
*   **Radar Visual**: O módulo de Busca Ativa foi atualizado com um "Radar de Risco IA", permitindo que as secretarias vejam o problema **antes** dele se consolidar como abandono definitivo.

### B. Integração FNDE (SIMEC/SIGPC)
*   **Fluxo**: `SigEscolar` → `FNDE/SIMEC`
*   **Função**: Transmissão de prestação de contas do PDDE, PNAE e PNATE.
*   **Impacto**: Desbloqueio imediato de contas correntes e garantia de repasses automáticos.

### C. Integração Gov.BR (Identidade e Assinatura)
*   **Fluxo**: `Identidade Digital` → `Login Único` / `Assinatura Eletrônica`
*   **Função**: Autenticação segura de gestores e assinatura digital de Laudos e Ofícios.
*   **Impacto**: Eliminação do papel (Paperless) e validade jurídica em vistorias técnicas.

### D. Integração SICONFI (Tesouro Nacional)
*   **Fluxo**: `SigEscolar (Finanças)` → `SICONFI`
*   **Função**: Sincronização de balancetes fiscais da educação.
*   **Impacto**: Manutenção do CAUC (limpeza de restrições do município).

---

## 4. Inteligência Artificial: O Framework PentagI

O **PentagI** é o orquestrador agêntico que reside no centro da plataforma. Ele opera através de "Agentes de Campo" que realizam varreduras automáticas.

1.  **Detecção de Risco**: Identifica alunos com padrão de evasão (cruzando CadÚnico e Frequência).
2.  **Análise de Malha Fina**: Compara a folha de pagamento com a base do Censo para detectar docentes sem lotação.
3.  **Sugestão Estratégica**: Propõe remanejamento de frota baseado na densidade demográfica dos novos matriculados.

---

## 5. Tabela de Valores de Impacto Estratégico

| Área | Ação do Sistema | Impacto Financeiro/Social Estimado |
| :--- | :--- | :--- |
| **Captação de Recursos** | Monitoramento de condicionalidades VAAR. | Aumento de até 15% na complementação da União (FUNDEB). |
| **Eficiência Operacional** | Gestão de Almoxarifado via IA. | Redução de 20% em compras emergenciais de merenda. |
| **Governança Digital** | Auditoria PQC (Pós-Quântica) de documentos. | 100% de conformidade com o Tribunal de Contas (TCE). |
| **Social** | Busca Ativa via Eca Digital. | Resgate de alunos fora da escola e aumento da per capita. |

---

## 6. Workflow de Operação Padrão (SOP)

1.  **Entrada**: Secretarias e escolas inserem dados no dia-a-dia.
2.  **Saneamento**: A IA (PentagI) realiza o saneamento dos dados para conformidade federal.
3.  **Assinatura**: O gestor assina os documentos via integração Gov.BR.
4.  **Transmissão**: O Gateway SIG-C despacha os dados para os ministérios (INEP, FNDE, Tesouro).
5.  **Monitoramento**: O Dashboard de Indicadores exibe o status de conformidade e potencial de captação.

---
*Este manual é um documento vivo e deve ser consultado para treinamentos de novos gestores e auditorias de conformidade.*

## 7. Monitoramento e Operação Contínua

### A. Painel de Observabilidade
- **Dashboard**: Exibe métricas em tempo real da ingestão de dados, status dos workers (Barramento, Predictive Dropout) e alertas críticos.
- **Alertas**: Integração com Latitude Telemetry para rastreamento de performance de LLMs e fluxos de IA.

### B. Estratégia de Resiliência
- **Retry Exponencial** nos workers Edge para lidar com falhas de webhook.
- **Circuit Breaker** nas chamadas externas ao INEP e FNDE.
- **Log de Auditoria** centralizado em `audit_log` com rastreamento de identidade e timestamps.

### C. Roadmap de Evolução
- **V1.1**: Expansão da heurística de risco para incluir fatores socioeconômicos (CadÚnico, renda familiar).
- **V2.0**: Integração de modelos de linguagem grande (LLM) para geração automática de relatórios de risco e recomendações de intervenção.
- **V2.5**: Suporte a novos ministérios (Saúde, Assistência Social) via extensões do Barramento Federal.

---

*Esta documentação continua a ser atualizada conforme novas funcionalidades são entregues.*
