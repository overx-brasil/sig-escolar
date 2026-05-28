# 📋 Relatório de Status: Avaliações de Docentes e Secretários

## 🔍 Contexto da Verificação
Conforme solicitado pelo usuário, foi realizada uma auditoria completa no sistema para verificar a existência de módulos de avaliação de desempenho para professores, diretores e secretários escolares, cruzando com os critérios de mérito e resultados (IDEB/SAEB) apresentados nos requisitos visuais.

## 📊 Resultados da Auditoria

### 1. Professores (Docentes)
- **Status Atual:** 🟠 Parcial / Insuficiente.
- **O que existe:** Formulário de "Estágio Probatório" (`ProbationEvaluationForm.tsx`) focado em comportamento (Pontualidade, Assiduidade, Disciplina).
- **O que falta:** Avaliação baseada em resultados de aprendizagem (IDEB da turma, SAEB, Taxa de Evasão por sala) conforme solicitado nas referências.

### 2. Diretores (Gestores)
- **Status Atual:** 🔴 Não Implementado.
- **O que existe:** Apenas marcações de conformidade VAAR no módulo financeiro/investimento, indicando que a seleção deve ser por mérito.
- **O que falta:** Formulário de avaliação de Plano de Trabalho, Experiência Profissional e Certificações.

### 3. Secretários Escolares
- **Status Atual:** 🔴 Não Implementado.
- **O que falta:** Fluxo completo de avaliação de desempenho técnico e administrativo.

## 🛠️ Plano de Ação Recomendado
1. **Unificação de Critérios:** Criar uma tabela `staff_evaluations` no Supabase que suporte múltiplos tipos de avaliação (Comportamental vs. Resultados).
2. **Integração com Indicadores:** Vincular automaticamente os dados da `IndicadoresPage.tsx` (IDEB/SAEB) ao perfil do professor/escola no momento da avaliação.
3. **Módulo de Mérito:** Implementar o upload de títulos e certificações para cálculo de pontuação de mérito.

---
*Relatório gerado em 26/04/2026 como parte da Sprint de Modernização SigEscolar.*
