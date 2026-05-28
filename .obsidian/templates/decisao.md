# 📝 Decisão Arquitetural: {{title}}

**Status:** {{status}}  # proposta, aprovada, rejeitada, obsoleta
**Data:** {{date}}
**Autor:** {{author}}
**Stakeholders:** {{stakeholders}}

## 🎯 Contexto
{{context}}

## 📋 Considerações
{{#each considerations}}
- {{this}}
{{/each}}

## ⚖️ Opções Avaliadas

### Opção A: {{option_a.title}}
**Prós:**
{{#each option_a.pros}}
- {{this}}
{{/each}}
**Contras:**
{{#each option_a.cons}}
- {{this}}
{{/each}}

### Opção B: {{option_b.title}}
**Prós:**
{{#each option_b.pros}}
- {{this}}
{{/each}}
**Contras:**
{{#each option_b.cons}}
- {{this}}
{{/each}}

### Opção C: {{option_c.title}} (opcional)
{{#if option_c}}
**Prós:**
{{#each option_c.pros}}
- {{this}}
{{/each}}
**Contras:**
{{#each option_c.cons}}
- {{this}}
{{/each}}
{{/if}}

## ✅ Decisão
{{decision}}

## 🔗 Conexões
- **Relacionado a:** {{#each related_to}}[[{{this}}]] {{/each}}
- **Substitui:** {{#each replaces}}[[{{this}}]] {{/each}}
- **Substituído por:** {{#each replaced_by}}[[{{this}}]] {{/each}}

## 📋 Próximos Passos
{{#each next_steps}}
- [ ] {{this}} (Responsável: {{owner}}, Prazo: {{due_date}})
{{/each}}

## 📊 Impacto
- **Arquitetura:** {{architecture_impact}}
- **Performance:** {{performance_impact}}
- **Segurança:** {{security_impact}}
- **Manutenibilidade:** {{maintainability_impact}}
- **Custo:** {{cost_impact}}

## 📚 Referências
{{#each references}}
- {{this}}
{{/each}}

---
*Template de Decisão Arquitetural - SIGESCOLAR V.2.0*
*Adaptado do padrão Architecture Decision Records (ADR)*