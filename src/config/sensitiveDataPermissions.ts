// Sensitive data visibility matrix per role
export const SENSITIVE_DATA_TYPES = {
  VIEW_STUDENT_HEALTH: "view_student_health",       // CID, medicação, condição de saúde
  VIEW_STUDENT_PEI: "view_student_pei",             // PEI, metas, adaptações
  VIEW_STUDENT_JUDICIAL: "view_student_judicial",   // Histórico judicial/socioeducativo
  VIEW_NETWORK_REPORTS: "view_network_reports",      // Relatórios consolidados da rede
  VIEW_CLASS_PERFORMANCE: "view_class_performance",  // Rendimento por turma
  VIEW_FAMILY_FINANCIAL: "view_family_financial",    // Dados financeiros da família
} as const;

export type SensitiveDataType = typeof SENSITIVE_DATA_TYPES[keyof typeof SENSITIVE_DATA_TYPES];

// Default visibility matrix: role → allowed sensitive data types
export const ROLE_SENSITIVE_ACCESS: Record<string, SensitiveDataType[]> = {
  secretaria_educacao: [
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_HEALTH,
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_PEI,
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_JUDICIAL,
    SENSITIVE_DATA_TYPES.VIEW_NETWORK_REPORTS,
    SENSITIVE_DATA_TYPES.VIEW_CLASS_PERFORMANCE,
  ],
  desenvolvedor: [
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_HEALTH,
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_PEI,
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_JUDICIAL,
    SENSITIVE_DATA_TYPES.VIEW_NETWORK_REPORTS,
    SENSITIVE_DATA_TYPES.VIEW_CLASS_PERFORMANCE,
  ],
  diretor: [
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_HEALTH,
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_PEI,
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_JUDICIAL,
    SENSITIVE_DATA_TYPES.VIEW_NETWORK_REPORTS,
    SENSITIVE_DATA_TYPES.VIEW_CLASS_PERFORMANCE,
  ],
  coordenador_pedagogico: [
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_HEALTH,
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_PEI,
    SENSITIVE_DATA_TYPES.VIEW_NETWORK_REPORTS,
    SENSITIVE_DATA_TYPES.VIEW_CLASS_PERFORMANCE,
  ],
  secretario_escolar: [
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_HEALTH,
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_PEI,
    SENSITIVE_DATA_TYPES.VIEW_CLASS_PERFORMANCE,
  ],
  professor: [
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_PEI,
    SENSITIVE_DATA_TYPES.VIEW_CLASS_PERFORMANCE,
  ],
  pai_responsavel: [
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_HEALTH, // own child only
    SENSITIVE_DATA_TYPES.VIEW_STUDENT_PEI,    // own child only
  ],
  nutricionista: [],
  coordenador_transporte: [],
  monitor: [],
  contador: [],
  bibliotecario: [],
};

export const SENSITIVE_DATA_LABELS: Record<SensitiveDataType, string> = {
  [SENSITIVE_DATA_TYPES.VIEW_STUDENT_HEALTH]: "Dados de Saúde (CID, medicação)",
  [SENSITIVE_DATA_TYPES.VIEW_STUDENT_PEI]: "PEI e Inclusão",
  [SENSITIVE_DATA_TYPES.VIEW_STUDENT_JUDICIAL]: "Histórico Judicial/Socioeducativo",
  [SENSITIVE_DATA_TYPES.VIEW_NETWORK_REPORTS]: "Relatórios da Rede",
  [SENSITIVE_DATA_TYPES.VIEW_CLASS_PERFORMANCE]: "Rendimento por Turma",
  [SENSITIVE_DATA_TYPES.VIEW_FAMILY_FINANCIAL]: "Dados Financeiros da Família",
};
