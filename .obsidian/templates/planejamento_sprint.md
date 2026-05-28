# 🚀 Planejamento de Sprint: {{sprint_name}}

**Sprint #:** {{sprint_number}}
**Período:** {{start_date}} a {{end_date}}
**Duração:** {{duration_days}} dias
**Equipe:** {{team_name}}
**Scrum Master:** {{scrum_master}}
**Product Owner:** {{product_owner}}

## 🎯 Objetivo da Sprint
{{sprint_goal}}

## 📊 Capacidade da Equipe
- **Velocidade Média:** {{average_velocity}} pontos
- **Capacidade Planejada:** {{planned_capacity}} pontos
- **Férias/Ausências:** {{absences}}
- **Outros Compromissos:** {{other_commitments}}

## 📋 Backlog da Sprint

### Histórias de Usuário Committedas
{{#each committed_stories}}
#### {{this.id}}: {{this.title}}
**Prioridade:** {{this.priority}}
**Estimativa:** {{this.estimate}} pontos
**Descrição:** {{this.description}}
**Critérios de Aceitação:**
{{#each this.acceptance_criteria}}
- {{this}}
{{/each}}
**Dependências:** {{#if this.dependencies}}{{#each this.dependencies}}[[{{this}}]] {{/each}}{{else}}Nenhuma{{/if}}
**Riscos:** {{#if this.risks}}{{#each this.risks}}- {{this}}
{{/each}}{{else}}Nenhum identificado{{/if}}
{{/each}}

### Tarefas Técnicas / Spikes
{{#each technical_tasks}}
#### {{this.id}}: {{this.title}}
**Tipo:** {{this.type}}  # técnico, spike, refatoração, dívida técnica
**Estimativa:** {{this.estimate}} horas
**Descrição:** {{this.description}}
**Responsável:** {{this.assignee}}
{{/each}}

## ⚠️ Riscos e Mitigações
{{#each risks}}
### {{this.title}}
**Probabilidade:** {{this.probability}}  # baixa, média, alta
**Impacto:** {{this.impact}}  # baixa, média, alta
**Mitigação:** {{this.mitigation}}
**Owner:** {{this.owner}}
{{/each}}

## 📈 Métricas de Sucesso
- **Objetivo da Sprint Alcançado:** {{success_criteria_goal}}
- **Qualidade:** {{success_criteria_quality}}  # ex: < 2 bugs críticos pós-release
- **Previsibilidade:** {{success_criteria_predictability}}  # ex: 80-120% do planejado entregue
- **Satisfação da Equipe:** {{success_criteria_team_happiness}}  # ex: > 4/5 em retrospectiva

## 📅 Calendário da Sprint
### Reuniões Planejadas
- **Planejamento:** {{planning_date}} às {{planning_time}}
- **Daily Scrum:** Diariamente às {{daily_time}} (15min)
- **Revisão:** {{review_date}} às {{review_time}}
- **Retrospectiva:** {{retrospective_date}} às {{retrospective_time}}

## 🔗 Ligações e Referências
- **Quadro do Sprint:** {{sprint_board_link}}
- **Backlog do Produto:** {{product_backlink}}
- **Definição de Pronto:** [[Definition of Ready]]
- **Definição de Pronto:** [[Definition of Done]]
- **Retrospectiva Anterior:** {{previous_retrospective_link}}

## ✅ Checklist de Pronto para Iniciar
- [ ] Objetivo da sprint claramente definido
- [ ] Histórias estimadas e priorizadas
- [ ] Capacidade da equipe considerada
- [ ] Dependências identificadas e planejadas
- [ ] Riscos principais identificados
- [ ] Recursos e ambientes disponíveis
- [ ] Stakeholders alinhados

---
*Template de Planejamento de Sprint - SIGESCOLAR V.2.0*
*Adaptado de práticas Scrum e Agile*