/**
 * ============================================================================
 * MRV (Monitoramento, Relato e Verificação) - Tipos e Interfaces
 * ============================================================================
 * Conforme Gap #2 da EAP SIGEscolar.
 * Formaliza a coleta e validação de dados com rastreabilidade de fonte.
 */

export type MRVSource = "ANEEL" | "ANP" | "IBGE" | "MCTI" | "SIG_INTERNO";

export type MRVStatus = "COLLETADO" | "EM_VALIDACAO" | "VALIDADO" | "DESVIO_DETECTADO";

export interface MRVEvidence {
  id: string;
  type: "FATURA" | "RECIBO" | "FOTO" | "LOG_SISTEMA";
  url: string;
  uploadedAt: string;
  checksum: string;
}

export interface MRVRecord {
  id: string;
  indicatorId: number; // Referência ao GHG_EMISSION_FACTORS
  value: number;
  unit: string;
  timestamp: string;
  source: MRVSource;
  evidence?: MRVEvidence;
  status: MRVStatus;
  validationLog?: string;
  schoolId: string;
}

export interface MRVValidationResult {
  isValid: boolean;
  score: number; // 0-100
  errors: string[];
  externalValidation?: {
    source: MRVSource;
    timestamp: string;
    referenceCode: string;
  };
}
