/**
 * ============================================================================
 * MÓDULO: Regulamento do Selo ESG Educacional
 * ============================================================================
 * Conforme EAP SIGEscolar - Diagnóstico Técnico #5
 * "O Selo ESG Educacional com QR Code verificável não tem critérios técnicos 
 * públicos de concessão, manutenção e revogação."
 * 
 * SOLUÇÃO: Regulamento Técnico baseado em ABNT PR2060
 */

// ============================================================================
// TIPOS
// ============================================================================

export type ESGCertificationLevel = 'BRONZE' | 'PRATA' | 'OURO' | 'DIAMANTE';

export interface ESGCertificationCriteria {
  level: ESGCertificationLevel;
  minScore: number;
  maxScore: number;
  color: string;
  icon: string;
  description: string;
  requirements: {
    mandatory: string[];    // Critérios obrigatórios
    bonus: string[];        // Critérios de bonificação
  };
  benefits: string[];
  validityYears: number;
}

export interface ESGCertificationResult {
  school_id: string;
  academic_year: number;
  score_e: number;          // Score Ambiental (0-100)
  score_s: number;          // Score Social (0-100)
  score_g: number;          // Score Governança (0-100)
  total_score: number;      // Score total ponderado
  level: ESGCertificationLevel;
  certified: boolean;
  certification_date: Date;
  validity_start: Date;
  validity_end: Date;
  rt_signature_id: string | null;
  qr_code: string;
  status: 'ATIVA' | 'SUSPENSA' | 'REVOGADA' | 'EXPIRADA';
}

export interface ESGRevocationCriteria {
  id: string;
  description: string;
  severity: 'leve' | 'moderada' | 'grave' | 'critica';
  action: 'advertencia' | 'suspensao' | 'revogacao';
  gracePeriodDays: number;
}

// ============================================================================
// CRITÉRIOS DE CERTIFICAÇÃO (Baseado em ABNT PR2060)
// ============================================================================

/**
 * Ponderação: E40% + S35% + G25%
 */
export const ESG_WEIGHTS = {
  environmental: 0.40,  // 40%
  social: 0.35,         // 35%
  governance: 0.25,     // 25%
} as const;

/**
 * Níveis de certificação com pontuação e critérios
 */
export const CERTIFICATION_LEVELS: Record<ESGCertificationLevel, ESGCertificationCriteria> = {
  BRONZE: {
    level: 'BRONZE',
    minScore: 40,
    maxScore: 59,
    color: '#CD7F32',
    icon: '🥉',
    description: 'Compromisso inicial com sustentabilidade',
    requirements: {
      mandatory: [
        'Inventário GHG básico (Escopo 1 e 2)',
        'Política de sustentabilidade publicada',
        'Relatório anual de atividades',
        'Conformidade LGPD',
      ],
      bonus: [
        'Inventário GHG completo (Escopo 3)',
        'Programa de eficiência energética',
        'Educação ambiental para alunos',
      ],
    },
    benefits: [
      'Selo digital verificável',
      'Relatório de benchmarking',
      'Acesso à comunidade ESG',
    ],
    validityYears: 1,
  },

  PRATA: {
    level: 'PRATA',
    minScore: 60,
    maxScore: 79,
    color: '#C0C0C0',
    icon: '🥈',
    description: 'Práticas avançadas de gestão ESG',
    requirements: {
      mandatory: [
        'Inventário GHG completo (Escopos 1, 2 e 3)',
        'Protocolo MRV implementado',
        'Metas de redução de emissões',
        'Programa de eficiência hídrica',
        'Relatório de sustentabilidade',
        'Conformidade LGPD',
      ],
      bonus: [
        'Energia renovável > 25%',
        'Programa de reciclagem',
        'Certificação de professores em ESG',
      ],
    },
    benefits: [
      'Selo físico e digital',
      'Destaque no ranking municipal',
      'Acesso a financiamento verde',
      'Relatório de benchmarking avançado',
    ],
    validityYears: 1,
  },

  OURO: {
    level: 'OURO',
    minScore: 80,
    maxScore: 89,
    color: '#FFD700',
    icon: '🥇',
    description: 'Excelência em sustentabilidade educacional',
    requirements: {
      mandatory: [
        'Inventário GHG auditado por RT CREA',
        'Protocolo MRV completo com validação cruzada',
        'Metas SBTi (Science Based Targets)',
        'Energia renovável > 50%',
        'Programa de carbono neutro',
        'Relatório integrado (financeiro + ESG)',
        'Conformidade LGPD e ISO 27001',
      ],
      bonus: [
        'Energia renovável > 75%',
        'Certificação ISO 14064',
        'Publicação científica sobre ESG',
        'Parceria com universidades',
      ],
    },
    benefits: [
      'Selo premium com QR Code',
      'Destaque nacional',
      'Acesso prioritário a recursos federais',
      'Consultoria ESG dedicada',
      'Networking com escolas ouro',
    ],
    validityYears: 2,
  },

  DIAMANTE: {
    level: 'DIAMANTE',
    minScore: 90,
    maxScore: 100,
    color: '#B9F2FF',
    icon: '💎',
    description: 'Referência mundial em sustentabilidade',
    requirements: {
      mandatory: [
        'Carbono neutro certificado',
        'Inventário GHG verificado por terceira parte',
        'Energia 100% renovável',
        'Zero resíduos para aterro',
        'Relatório integrado auditado',
        'Certificação ISO 14064 + ISO 50001',
        'Programa de biodiversidade',
        'Engajamento comunitário comprovado',
      ],
      bonus: [
        'Créditos de carbono verificados (CRVE)',
        'Publicação em periódico Qualis A',
        'Liderança em rede de escolas sustentáveis',
      ],
    },
    benefits: [
      'Selo diamante exclusivo',
      'Reconhecimento internacional',
      'Acesso a fundo climático',
      'Case de sucesso global',
      'Mentoria para outras escolas',
    ],
    validityYears: 3,
  },
};

// ============================================================================
// CRITÉRIOS DE REVOGAÇÃO
// ============================================================================

export const REVOCATION_CRITERIA: ESGRevocationCriteria[] = [
  {
    id: 'rev-001',
    description: 'Falsificação de dados de emissão',
    severity: 'critica',
    action: 'revogacao',
    gracePeriodDays: 0,
  },
  {
    id: 'rev-002',
    description: 'Não conformidade grave com LGPD',
    severity: 'grave',
    action: 'revogacao',
    gracePeriodDays: 30,
  },
  {
    id: 'rev-003',
    description: 'Redução > 20% no score ESG sem justificativa',
    severity: 'grave',
    action: 'suspensao',
    gracePeriodDays: 60,
  },
  {
    id: 'rev-004',
    description: 'Não envio do relatório anual',
    severity: 'moderada',
    action: 'suspensao',
    gracePeriodDays: 90,
  },
  {
    id: 'rev-005',
    description: 'Reclamações fundamentadas de stakeholders',
    severity: 'moderada',
    action: 'advertencia',
    gracePeriodDays: 120,
  },
  {
    id: 'rev-006',
    description: 'Mudança na gestão sem comunicação',
    severity: 'leve',
    action: 'advertencia',
    gracePeriodDays: 180,
  },
];

// ============================================================================
// CÁLCULO DE SCORE
// ============================================================================

/**
 * Calcular score ESG total ponderado
 */
export function calculateESGScore(
  scoreE: number,
  scoreS: number,
  scoreG: number
): number {
  const total = (
    scoreE * ESG_WEIGHTS.environmental +
    scoreS * ESG_WEIGHTS.social +
    scoreG * ESG_WEIGHTS.governance
  );

  return Math.round(total * 100) / 100; // 2 casas decimais
}

/**
 * Determinar nível de certificação baseado no score
 */
export function getCertificationLevel(totalScore: number): ESGCertificationLevel {
  if (totalScore >= 90) return 'DIAMANTE';
  if (totalScore >= 80) return 'OURO';
  if (totalScore >= 60) return 'PRATA';
  if (totalScore >= 40) return 'BRONZE';
  return 'BRONZE'; // Mínimo para certificação
}

/**
 * Verificar se escola atende critérios obrigatórios para o nível
 */
export function checkMandatoryRequirements(
  level: ESGCertificationLevel,
  completedRequirements: string[]
): {
  meetsAll: boolean;
  missing: string[];
  percentage: number;
} {
  const criteria = CERTIFICATION_LEVELS[level];
  const mandatory = criteria.requirements.mandatory;
  const missing = mandatory.filter(req => !completedRequirements.includes(req));
  const completed = mandatory.length - missing.length;
  const percentage = (completed / mandatory.length) * 100;

  return {
    meetsAll: missing.length === 0,
    missing,
    percentage,
  };
}

/**
 * Calcular score de bonificação
 */
export function calculateBonusScore(
  level: ESGCertificationLevel,
  completedBonus: string[]
): number {
  const criteria = CERTIFICATION_LEVELS[level];
  const bonus = criteria.requirements.bonus;
  const completed = bonus.filter(b => completedBonus.includes(b)).length;
  return (completed / bonus.length) * 10; // Máximo 10 pontos de bônus
}

// ============================================================================
// PROCESSO DE AUDITORIA
// ============================================================================

export interface AuditProcess {
  stage: 'preparacao' | 'coleta' | 'validacao' | 'relatorio' | 'certificacao';
  description: string;
  duration: string;
  responsible: string;
  deliverables: string[];
}

export const AUDIT_PROCESS: AuditProcess[] = [
  {
    stage: 'preparacao',
    description: 'Definição do escopo e planejamento da auditoria',
    duration: '2 semanas',
    responsible: 'RT CREA + Equipe técnica',
    deliverables: ['Plano de auditoria', 'Cronograma', 'Checklist de documentos'],
  },
  {
    stage: 'coleta',
    description: 'Coleta de dados e evidências',
    duration: '4 semanas',
    responsible: 'Equipe da escola + RT',
    deliverables: ['Dados de emissão', 'Documentos de apoio', 'Registros de validação'],
  },
  {
    stage: 'validacao',
    description: 'Validação cruzada e verificação',
    duration: '2 semanas',
    responsible: 'RT CREA + Auditor independente',
    deliverables: ['Relatório de validação', 'Não conformidades', 'Recomendações'],
  },
  {
    stage: 'relatorio',
    description: 'Elaboração do relatório final',
    duration: '2 semanas',
    responsible: 'RT CREA',
    deliverables: ['Laudo técnico assinado', 'Certificado', 'QR Code de verificação'],
  },
  {
    stage: 'certificacao',
    description: 'Emissão do selo e publicação',
    duration: '1 semana',
    responsible: 'Comitê de certificação',
    deliverables: ['Selo ESG', 'Registro público', 'Comunicação'],
  },
];

// ============================================================================
// REGULAMENTO TÉCNICO COMPLETO
// ============================================================================

export const ESG_SEAL_REGULATION = {
  title: 'Regulamento Técnico do Selo ESG Educacional',
  version: '1.0',
  date: '2026-04-07',
  basedOn: 'ABNT PR2060 · ISO 14064-1 · GHG Protocol',
  responsibleTechnical: 'Welder Camilo Pereira dos Santos (CREA-BA)',

  summary: `
Este regulamento define os critérios técnicos para concessão, manutenção e 
revogação do Selo ESG Educacional, com base nas melhores práticas internacionais 
de inventário GHG e sustentabilidade.

O selo é concedido em quatro níveis (Bronze, Prata, Ouro, Diamante) com base 
em um score ponderado: Ambiental (40%) + Social (35%) + Governança (25%).
  `,

  sections: {
    '1. Objetivo': 'Definir critérios para certificação ESG educacional',
    '2. Escopo': 'Rede municipal de educação de Santa Quitéria/CE',
    '3. Referências Normativas': [
      'ABNT PR2060:2021 - Diretrizes para divulgação de informações sobre economia circular',
      'ISO 14064-1:2018 - Gases de efeito estufa - Parte 1: Especificação com orientação',
      'GHG Protocol Corporate Standard',
      'SBCE - Lei 15.042/2024',
    ],
    '4. Critérios de Certificação': 'Ver CERTIFICATION_LEVELS',
    '5. Processo de Auditoria': 'Ver AUDIT_PROCESS (5 etapas, 11 semanas)',
    '6. Ciclo de Renovação': 'Anual para Bronze/Prata, bienal para Ouro, trienal para Diamante',
    '7. Critérios de Revogação': 'Ver REVOCATION_CRITERIA (6 critérios)',
    '8. Recursos e Contestação': 'Prazo de 30 dias para recurso após decisão',
    '9. Transparência': 'Todos os certificados publicados em registro público',
    '10. Vigência': 'Este regulamento entra em vigor na data de publicação',
  },
};

// ============================================================================
// EXPORTS
// ============================================================================

export const esgCertification = {
  CERTIFICATION_LEVELS,
  REVOCATION_CRITERIA,
  ESG_WEIGHTS,
  AUDIT_PROCESS,
  ESG_SEAL_REGULATION,
  calculateESGScore,
  getCertificationLevel,
  checkMandatoryRequirements,
  calculateBonusScore,
};

export type {
  ESGCertificationLevel,
  ESGCertificationCriteria,
  ESGCertificationResult,
  ESGRevocationCriteria,
  AuditProcess,
};
