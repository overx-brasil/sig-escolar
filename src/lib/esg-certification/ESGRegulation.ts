/**
 * REGULAMENTO TÉCNICO DE CONCESSÃO E MANUTENÇÃO DO SELO ESG EDUCACIONAL
 * Baseado em ABNT PR2060 e ISO 14064-1
 * 
 * Este regulamento estabelece os critérios objetivos para a auditoria,
 * pontuação e validade da certificação ESG nas Unidades Escolares.
 */

export interface CertificationLevel {
  name: string;
  minScore: number;
  maxScore: number;
  color: string;
  medal: string;
}

export const ESG_CERTIFICATION_LEVELS: CertificationLevel[] = [
  { name: "Bronze", minScore: 40, maxScore: 59, color: "#CD7F32", medal: "🥉" },
  { name: "Prata", minScore: 60, maxScore: 79, color: "#C0C0C0", medal: "🥈" },
  { name: "Ouro", minScore: 80, maxScore: 89, color: "#FFD700", medal: "🥇" },
  { name: "Diamante", minScore: 90, maxScore: 100, color: "#B9F2FF", medal: "💎" },
];

export const ESG_CRITERIA_WEIGHTS = {
  ENVIRONMENTAL: 0.40, // Peso 40% (E)
  SOCIAL: 0.35,        // Peso 35% (S)
  GOVERNANCE: 0.25,    // Peso 25% (G)
};

export const ESG_SCORE_DISTRIBUTION = ESG_CRITERIA_WEIGHTS;

export const ESG_AUDIT_CRITERIA = {
  MANDATORY: [
    "Inventário GHG Escopo 1 e 2 completo (ISO 14064)",
    "Rastreabilidade financeira de recursos PNAE/PDDE",
    "Registro de Atendimento Educacional Especializado (AEE)",
    "Assinatura de Responsável Técnico (RT) habilitado",
  ],
  BONUS: [
    "Compensação de emissões (Scope 3)",
    "Implementação de Energia Renovável local",
    "Zero Desperdício na Merenda Escolar",
  ],
  REVOCATION: [
    "Fraude em dados de inventário (Greenwashing)",
    "Não cumprimento de prazos do TCE por mais de 60 dias",
    "Interrupção de serviços de inclusão (PCD) sem justificativa",
  ]
};

export const ESG_MANDATORY_REQUIREMENTS = ESG_AUDIT_CRITERIA.MANDATORY;

export const getLevelByScore = (score: number): CertificationLevel | null => {
  if (score < 40) return null;
  return ESG_CERTIFICATION_LEVELS.find(l => score >= l.minScore && score <= l.maxScore) || null;
};

export const getRegulatoryText = () => `
  1. OBJETIVO: Estabelecer os critérios para o Selo ESG Educacional.
  2. METODOLOGIA: Baseada no GHG Protocol Brasil e ISO 14064-1.
  3. AUDITORIA: Realizada anualmente com base nos dados do SIGESCOLAR.
  4. VALIDADE: 12 meses a partir da data de emissão do laudo técnico.
  5. RT RESPONSÁVEL: Exige registro ativo no CREA/CAU ou órgão correlato.
`;
