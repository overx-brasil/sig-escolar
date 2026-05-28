/**
 * ============================================================================
 * CRITÉRIOS DE CERTIFICAÇÃO ESG
 * ============================================================================
 * Detalhamento dos pontos e indicadores para cada dimensão E, S e G.
 * Baseado na ABNT PR 2060 e ISO 14064.
 */

export interface ESGCriterion {
  id: string;
  category: 'E' | 'S' | 'G';
  label: string;
  description: string;
  points: number;
  mandatory: boolean;
}

export const ESG_DETAILED_CRITERIA: ESGCriterion[] = [
  // DIMENSÃO E (AMBIENTAL) - Peso 40%
  {
    id: "E1",
    category: 'E',
    label: "Inventário GHG Completo",
    description: "Cálculo dos 12 fatores de emissão conforme GHG Protocol.",
    points: 15,
    mandatory: true
  },
  {
    id: "E2",
    category: 'E',
    label: "Redução de Emissões (3% a.a.)",
    description: "Comprovação de redução real em relação ao ano base.",
    points: 10,
    mandatory: false
  },
  {
    id: "E3",
    category: 'E',
    label: "Matriz Energética Renovável",
    description: "Uso de energia solar ou biomassa em pelo menos 30% da carga.",
    points: 10,
    mandatory: false
  },
  {
    id: "E4",
    category: 'E',
    label: "Gestão de Resíduos (Zero Aterro)",
    description: "100% de resíduos orgânicos e recicláveis com destinação correta.",
    points: 5,
    mandatory: false
  },

  // DIMENSÃO S (SOCIAL) - Peso 35%
  {
    id: "S1",
    category: 'S',
    label: "Inclusão e Diversidade",
    description: "Políticas ativas de inclusão PcD e diversidade no quadro docente.",
    points: 15,
    mandatory: true
  },
  {
    id: "S2",
    category: 'S',
    label: "Saúde Mental e Bem-Estar",
    description: "Programas documentados de apoio psicológico a alunos e professores.",
    points: 10,
    mandatory: false
  },
  {
    id: "S3",
    category: 'S',
    label: "Impacto Comunitário",
    description: "Projetos de extensão com a comunidade local em Santa Quitéria.",
    points: 10,
    mandatory: false
  },

  // DIMENSÃO G (GOVERNANÇA) - Peso 25%
  {
    id: "G1",
    category: 'G',
    label: "Transparência de Dados (MRV)",
    description: "Dados públicos e auditáveis via Hub de Transparência.",
    points: 10,
    mandatory: true
  },
  {
    id: "G2",
    category: 'G',
    label: "Responsabilidade Técnica (RT)",
    description: "Inventário assinado por engenheiro habilitado (CREA).",
    points: 10,
    mandatory: true
  },
  {
    id: "G3",
    category: 'G',
    label: "Código de Ética e Compliance",
    description: "Existência de canal de denúncias e política anti-corrupção.",
    points: 5,
    mandatory: false
  }
];

export function calculateESGScore(achievedIds: string[]): number {
  const criteria = achievedIds.map(id => ESG_DETAILED_CRITERIA.find(c => c.id === id)).filter(Boolean) as ESGCriterion[];
  
  const scoreE = criteria.filter(c => c.category === 'E').reduce((s, c) => s + c.points, 0);
  const scoreS = criteria.filter(c => c.category === 'S').reduce((s, c) => s + c.points, 0);
  const scoreG = criteria.filter(c => c.category === 'G').reduce((s, c) => s + c.points, 0);

  // Normalização pelos pesos
  const totalE = 40; // Max pontos E
  const totalS = 35; // Max pontos S
  const totalG = 25; // Max pontos G

  return Math.min(100, scoreE + scoreS + scoreG);
}
