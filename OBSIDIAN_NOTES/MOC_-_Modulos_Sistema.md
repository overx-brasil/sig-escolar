# 📦 Map of Content: Módulos do Sistema SIGESCOLAR

## Visão Geral
Este MOC documenta a arquitetura modular do sistema SIGESCOLAR V.2.0, organizando as funcionalidades por domínio de negócio.

## 📋 Módulos Principais

### 🍽️ MODULO_MERENDA
Gestão completa da alimentação escolar
- Funcionalidades associadas:
  - [[FUNC_01_Cardapio_WhatsApp]] - Cardápio via WhatsApp
  - [[FUNC_03_Validade_Lote_Estoque]] - Controle de validade de estoque
- Tabelas principais: meal_items, menus, nutrition_plans
- Integrações: PNAE, SIACA

### 👥 MODULO_PROFESSORES
Gestão de recursos humanos educacionais
- Funcionalidades associadas:
  - [[FUNC_02_Estagio_Probatorio]] - Período probatório de estágio
  - [[FUNC_05_Vistoria_Bombeiros]] - Vistoria do corpo de bombeiros (parcial)
- Tabelas principais: staff, contracts, evaluations
- Integrações: SIAPE, CNPJ

### 🏗️ MODULO_VISTORIAS
Gestão de segurança e conformidade predial
- Funcionalidades associadas:
  - [[FUNC_04_Check_Condicoes_Local]] - Verificação de condições locais
  - [[FUNC_05_Vistoria_Bombeiros]] - Vistoria do corpo de bombeiros
- Tabelas principais: inspections, safety_reports, compliance_checks
- Integrações: CBM, VIGILANCIA_SANITARIA

### 📊 MODULO_INDICADORES
Sistema de indicadores e metas educacionais
- Funcionalidades associadas:
  - [[FUNC_06_IEGM_Mapa_Interativo]] - Mapa interativo do IEG-M
  - [[FUNC_08_PME_PNE_Metas]] - Acompanhamento de metas PME/PNE
  - [[FUNC_07_Audiencia_Publica]] - Gestão de audiências públicas
- Tabelas principais: indicators, targets, public_hearings
- Integrações: CENSO_ESCOLAR, IDEB

### 🚌 MODULO_TRANSPORTE
Gestão do transporte escolar
- Funcionalidades associadas:
  - [[FUNC_09_Transporte_Rural_Funding]] - Financiamento de transporte rural
- Tabelas principais: routes, vehicles, students_transport
- Integrações: FNDE, DATASUS

## 🔗 Conexões com Outros MOCs
- [[MOC_-_Funcionalidades]]
- [[MOC_-_Framework_Tecnico]]
- [[MOC_-_Dados_e_Modelagem]]

## 📊 Status de Implementação dos Módulos
> *Atualizado em: {{date}}*
> 
> | Módulo | % Concluído | Funcionalidades Implementadas | Próximos Passos |
> |--------|-------------|-------------------------------|-----------------|
> | Merenda | 60% | FUNC_01 (em dev), FUNC_03 (em dev) | Finalizar FUNC_01, iniciar FUNC_03 |
> | Professores | 20% | Nenhuma | Iniciar FUNC_02 |
> | Vistorias | 10% | Nenhuma | Iniciar FUNC_04 e FUNC_05 |
> | Indicadores | 40% | FUNC_06 (em dev), FUNC_08 (em dev) | Finalizar indicadores, iniciar FUNC_07 |
> | Transporte | 10% | Nenhuma | Iniciar FUNC_09 |

## 🏷️ Tags Utilizadas
- `#modulo`
- `#arquitetura`
- `#merenda`
- `#professores`
- `#vistorias`
- `#indicadores`
- `#transporte`

---
*Este MOC é gerado automaticamente e deve ser atualizado conforme o sistema evolui.*