# 📋 Ata de Reunião: {{title}}

**Data:** {{date}}
**Hora:** {{time}}
**Local:** {{location}}
**Facilitador:** {{facilitator}}
**Participantes:** {{attendees}}
**Ausentes:** {{absentees}}

## 📝 Pauta
{{agenda}}

## 💬 Discussões e Decisões

{{#each discussion_items}}
### {{this.topic}}
**Discussão:** {{this.discussion}}
**Decisão:** {{this.decision}}
**Responsável:** {{this.owner}}
**Prazo:** {{this.due_date}}
{{/each}}

## 📌 Próximos Passos / Action Items

{{#each action_items}}
- [ ] {{this.task}} (Responsável: {{this.assignee}}, Prazo: {{this.due_date}})
{{/each}}

## 📎 Anexos e Links
- [Link para gravação]({{recording_link}})
- [Documentos compartilhados]({{shared_docs}})

## ✅ Aprovação
Esta ata foi aprovada em {{approval_date}} por:
- {{approver1}}
- {{approver2}}

---
*Template de Ata de Reunião - SIGESCOLAR V.2.0*