# White Paper: Metodologia Educational Carbon Method (ECM) v2.1
**Protocolo de Inventário de Emissões de GEE para o Ecossistema SIGEscolar**

## 1. Resumo Executivo
Este documento detalha a fundamentação científica e metodológica do **Educational Carbon Method (ECM) v2.1**, utilizado pela plataforma SigEscolar para a quantificação, monitoramento e verificação (MRV) de emissões de Gases de Efeito Estufa (GEE) em redes municipais de ensino. A metodologia baseia-se na **ISO 14064-1**, no **GHG Protocol Brasil** e nas diretrizes do **SBCE (Lei 15.042/2024)**.

## 2. Princípios de Relato
A metodologia ECM v2.1 adota cinco princípios fundamentais para garantir a integridade dos dados:
1. **Relevância**: Identificação de fontes de emissão críticas no ambiente escolar.
2. **Integralidade**: Inclusão de todos os três escopos de emissão definidos pelo GHG Protocol.
3. **Consistência**: Uso de fatores de emissão padronizados (MCTI/IPCC) para comparabilidade histórica.
4. **Transparência**: Trilha de auditoria imutável via Criptografia Pós-Quântica (PQC).
5. **Exatidão**: Validação cruzada federativa (ANEEL/ANP/IBGE) para redução de incertezas.

## 3. Os 12 Fatores de Emissão do ECM v2.1
O ECM v2.1 simplifica o complexo universo de GEE em 12 fatores específicos para a realidade educacional brasileira:

### Escopo 1 (Emissões Diretas)
- **F1 - Diesel Frota Própria**: Consumo de ônibus e veículos administrativos (L).
- **F2 - GLP Cozinha**: Gás de cozinha para merenda escolar (kg).
- **F3 - Geradores**: Combustão em grupos motogeradores de emergência (L).
- **F4 - Gases Fugitivos**: Recarga de sistemas de climatização (HFCs).

### Escopo 2 (Emissões Indiretas - Energia)
- **F5 - Energia Elétrica**: Consumo da rede (kWh), ajustado anualmente pelo Fator Médio do SIN (MCTI).

### Escopo 3 (Outras Emissões Indiretas)
- **F6 - Transporte Escolar Terceirizado**: Emissões via prestadores de serviço (km).
- **F7 - Cadeia de Suprimentos (Merenda)**: Impacto da produção de alimentos (kg).
- **F8 - Papel e Celulose**: Consumo de materiais pedagógicos (resmas).
- **F9 - Tratamento de Água**: Pegada hídrica e saneamento (m³).
- **F10 - Resíduos Sólidos**: Destinação para aterros ou compostagem (kg).
- **F11 - Viagens e Deslocamentos**: Viagens administrativas e eventos (km).
- **F12 - Bens de Capital**: Reformas e novas construções escolares (m²).

## 4. Algoritmo de Cálculo
O cálculo das emissões individuais ($E$) é dado pela fórmula:
$$E_{CO2e} = \sum_{i=1}^{12} (V_i \times F_i \times GWP)$$
Onde:
- $V_i$: Valor de entrada (Input Value).
- $F_i$: Fator de emissão específico.
- $GWP$: Global Warming Potential (Potencial de Aquecimento Global) baseado no IPCC AR6.

## 5. Protocolo MRV e Integridade Quântica
Para assegurar que as reduções de emissão possam ser convertidas em ativos de transição (Quips), o sistema implementa:

1. **Measurement (Medição)**: Coleta descentralizada via diretores com evidências documentais.
2. **Reporting (Relato)**: Geração de laudos técnicos assinados digitalmente (CREA).
3. **Verification (Verificação)**: 
    - **Nível 1**: Validação algorítmica de desvios.
    - **Nível 2**: Validação cruzada federativa (ex: API ANEEL).
    - **Nível 3**: Selo PQC (Post-Quantum Cryptography) para imutabilidade contra futuros ataques computacionais.

## 6. Conformidade Legal
A metodologia ECM v2.1 está em total conformidade com a **Lei 15.042/2024 (SBCE)**, permitindo que municípios brasileiros utilizem o SigEscolar como portal oficial para submissão de inventários ao mercado de carbono regulado.

---
**Comitê Científico SIGEscolar**
*Versão 2.1 — Maio de 2026*
