/**
 * ============================================================================
 * PROTOCOLO MRV (Measurement, Reporting, Verification)
 * ============================================================================
 * Conforme EAP: Protocolo padronizado de coleta e validação.
 * Baseado na ISO 14064-1.
 */

export enum MRVFrequency {
  DAILY = "Diário",
  MONTHLY = "Mensal",
  QUARTERLY = "Trimestral",
  ANNUAL = "Anual"
}

export interface MRVColector {
  id: string;
  name: string;
  role: string;
  department: string;
}

export interface MRVProtocolStep {
  id: string;
  activity: string;
  description: string;
  frequency: MRVFrequency;
  evidence_required: string[];
  validation_method: "AUTOMATIC" | "MANUAL" | "CROSS_REFERENCE";
}

export const ESG_MRV_PROTOCOL: MRVProtocolStep[] = [
  {
    id: "MRV01",
    activity: "Leitura de Medidores de Energia",
    description: "Coleta mensal de consumo em kWh direto da fatura da concessionária (ANEEL).",
    frequency: MRVFrequency.MONTHLY,
    evidence_required: ["Fatura PDF", "Foto do Medidor"],
    validation_method: "CROSS_REFERENCE"
  },
  {
    id: "MRV02",
    activity: "Registro de Abastecimento de Frota",
    description: "Lançamento de cada nota fiscal de diesel/gasolina via ANP.",
    frequency: MRVFrequency.DAILY,
    evidence_required: ["Cupom Fiscal (XML/DANFE)"],
    validation_method: "CROSS_REFERENCE"
  },
  {
    id: "MRV03",
    activity: "Inventário de Resíduos",
    description: "Pesagem e classificação de resíduos enviados para compostagem ou reciclagem.",
    frequency: MRVFrequency.MONTHLY,
    evidence_required: ["MTR (Manifesto de Transporte de Resíduos)", "Certificado de Destinação Final"],
    validation_method: "MANUAL"
  },
  {
    id: "MRV04",
    activity: "Rastreabilidade Digital de Documentos",
    description: "Cálculo automático de papel poupado via logs do sistema.",
    frequency: MRVFrequency.MONTHLY,
    evidence_required: ["Audit Log System"],
    validation_method: "AUTOMATIC"
  }
];

export function getProtocolByActivity(id: string): MRVProtocolStep | undefined {
  return ESG_MRV_PROTOCOL.find(p => p.id === id);
}
