# 🐛 Relatório de Bug: {{title}}

**ID:** {{bug_id}}  # Ex: BUG-{{date}}-{{numero}}
**Data:** {{date}}
**Reportado por:** {{reporter}}
**Severidade:** {{severity}}  # baixa, média, alta, crítica
**Prioridade:** {{priority}}  # baixa, média, alta, crítica
**Status:** {{status}}  # novo, em_progresso, resolvido, fechado, rejeitado

## 📝 Descrição
{{description}}

## 🐞 Passos para Reproduzir
{{#each steps_to_reproduce}}
{{@index + 1}}. {{this}}
{{/each}}

## 🎯 Comportamento Esperado
{{expected_behavior}}

## 💥 Comportamento Observado
{{observed_behavior}}

## 🖥️ Ambiente
- **Versão do Sistema:** {{system_version}}
- **Navegador:** {{browser}} {{browser_version}}
- **Dispositivo:** {{device}} ({{os}} {{os_version}})
- **Resolução:** {{screen_resolution}}
- **Conectividade:** {{network_type}}

## 📎 Anexos e Evidências
{{#each attachments}}
- [{{this.name}}]({{this.url}})
{{/each}}

## 🔧 Informações Técnicas
- **Logs Relevantes:** {{log_snippet}}
- **Stack Trace:** 
```
{{stack_trace}}
```
- **Requisição API:** 
  - **Endpoint:** {{api_endpoint}}
  - **Método:** {{http_method}}
  - **Payload:** {{request_payload}}
  - **Resposta:** {{response_data}}

## 🏷️ Tags
{{#each tags}}
- `#{{this}}`
{{/each}}

## 📋 Histórico de Alterações
{{#each history}}
- **{{this.date}}** por {{this.author}}: {{this.description}}
{{/each}}

## ✅ Critérios de Resolução
{{resolution_criteria}}

## 🔗 Ligações
- **Relacionado a:** {{#each related_to}}[[{{this}}]] {{/each}}
- **Duplicata de:** {{#each duplicates}}[[{{this}}]] {{/each}}
- **Bloqueado por:** {{#each blocked_by}}[[{{this}}]] {{/each}}

---
*Template de Relatório de Bug - SIGESCOLAR V.2.0*
*Baseado em práticas de rastreamento de issues*