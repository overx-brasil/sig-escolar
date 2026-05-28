/**
 * ============================================================================
 * PROCESSO DE AUDITORIA ESG
 * ============================================================================
 * Define o ciclo de vida do Selo ESG Educacional.
 * Registro de evidências, validação e emissão.
 */

export enum AuditStage {
  SELF_ASSESSMENT = "Autoavaliação",
  EVIDENCE_SUBMISSION = "Submissão de Evidências",
  TECHNICAL_REVIEW = "Revisão Técnica",
  RT_SIGNATURE = "Assinatura RT",
  CERTIFICATION_ISSUED = "Certificação Emitida",
  MAINTENANCE = "Manutenção Anual"
}

export interface AuditCycle {
  year: number;
  startDate: Date;
  deadline: Date;
  stages: {
    stage: AuditStage;
    completed: boolean;
    completedAt?: Date;
    responsible: string;
  }[];
}

export const ANNUAL_AUDIT_CYCLE: AuditCycle = {
  year: 2026,
  startDate: new Date("2026-01-01"),
  deadline: new Date("2026-06-30"), // Prazo para fechar inventário
  stages: [
    { stage: AuditStage.SELF_ASSESSMENT, completed: true, completedAt: new Date("2026-02-15"), responsible: "Gestor Escolar" },
    { stage: AuditStage.EVIDENCE_SUBMISSION, completed: false, responsible: "Gestor Escolar" },
    { stage: AuditStage.TECHNICAL_REVIEW, completed: false, responsible: "Engenheiro Ambiental" },
    { stage: AuditStage.RT_SIGNATURE, completed: false, responsible: "Responsável Técnico" },
    { stage: AuditStage.CERTIFICATION_ISSUED, completed: false, responsible: "SigEscolar ESG Board" }
  ]
};

export const AUDIT_REQUIREMENTS = [
  "Faturas de Energia e Água (12 meses)",
  "Relatório de Gestão de Resíduos",
  "Plano de Inclusão Escolar (PEI)",
  "Relatório de Atendimento AEE",
  "Inventário de Gases de Efeito Estufa assinado",
  "Contratos de Fornecedores Locais"
];
