/**
 * Template de Laudo Técnico Ambiental (MRV)
 * Conforme ISO 14064-1 e SBCE (Lei 15.042/2024)
 */

export interface TechnicalReportTemplate {
  header: {
    title: string;
    organization: string;
    academicYear: number;
  };
  inventorySummary: {
    totalEmissionsCo2e: number;
    scope1: number;
    scope2: number;
    scope3: number;
  };
  methodology: {
    protocol: string;
    gwpHorizon: string;
    baseYear: number;
  };
  rtSignature: {
    name: string;
    crea: string;
    digitalHash: string;
    timestamp: string;
  };
  offsetSummary?: {
    totalOffset: number;
    isNeutralized: boolean;
  };
}

export interface CompensationCommitmentTemplate {
  schoolName: string;
  projectName: string;
  projectCategory: string;
  totalToOffset: number; // tCO2e
  investmentValue: number;
  commitmentDate: string;
  rtName: string;
  rtCrea: string;
  digitalHash: string;
}

export const generateLaudContent = (data: TechnicalReportTemplate): string => {
  return `
LAUDO TÉCNICO DE INVENTÁRIO DE GASES DE EFEITO ESTUFA (GEE)
----------------------------------------------------------
ORGANIZAÇÃO: ${data.header.organization}
ANO BASE: ${data.header.academicYear}

1. RESUMO EXECUTIVO DE EMISSÕES
Total de Emissões: ${data.inventorySummary.totalEmissionsCo2e.toFixed(2)} tCO2e
- Escopo 1 (Diretas): ${data.inventorySummary.scope1.toFixed(2)} tCO2e
- Escopo 2 (Energia): ${data.inventorySummary.scope2.toFixed(2)} tCO2e
- Escopo 3 (Indiretas): ${data.inventorySummary.scope3.toFixed(2)} tCO2e

2. METODOLOGIA E CONFORMIDADE
Protocolo: ${data.methodology.protocol}
Horizonte GWP: ${data.methodology.gwpHorizon} (IPCC AR6)

3. RESPONSABILIDADE TÉCNICA
Responsável: ${data.rtSignature.name}
Registro Profissional: CREA ${data.rtSignature.crea}

Este documento foi assinado digitalmente e possui validade jurídica.
Hash de Autenticidade: ${data.rtSignature.digitalHash}
Selo Temporal: ${data.rtSignature.timestamp}
  `.trim();
};
