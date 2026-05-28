/**
 * ============================================================================
 * REGRAS DE REVOGAÇÃO DO SELO ESG
 * ============================================================================
 * Define os critérios para perda ou suspensão do Selo ESG Educacional.
 */

export enum RevocationSeverity {
  LOW = "Advertência",
  MEDIUM = "Suspensão Temporária (90 dias)",
  HIGH = "Revogação Imediata"
}

export interface RevocationRule {
  id: string;
  cause: string;
  severity: RevocationSeverity;
  description: string;
}

export const ESG_REVOCATION_RULES: RevocationRule[] = [
  {
    id: "REV01",
    cause: "Fraude em Dados de Emissão",
    severity: RevocationSeverity.HIGH,
    description: "Inserção deliberada de dados falsos no inventário GHG ou faturas adulteradas."
  },
  {
    id: "REV02",
    cause: "Descumprimento de Requisito Mandatório",
    severity: RevocationSeverity.MEDIUM,
    description: "Perda de condição obrigatória (ex: falta de RT habilitado ou PEI desatualizado)."
  },
  {
    id: "REV03",
    cause: "Dano Ambiental Grave",
    severity: RevocationSeverity.HIGH,
    description: "Ocorrência de crime ambiental nas dependências ou atividades da unidade escolar."
  },
  {
    id: "REV04",
    cause: "Falta de Manutenção Anual",
    severity: RevocationSeverity.LOW,
    description: "Não submissão de evidências no ciclo de renovação anual após 30 dias de atraso."
  }
];

export function checkRevocation(violationId: string): RevocationRule | undefined {
  return ESG_REVOCATION_RULES.find(r => r.id === violationId);
}
