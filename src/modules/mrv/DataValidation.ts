import { EXTERNAL_VALIDATION_SOURCES, type MRVValidationResult } from "./MRVProtocol";

/**
 * Módulo de Validação Cruzada (Cross-Validation)
 * Compara dados informados pela escola com benchmarks e APIs externas (Simuladas)
 * Gap #9 - ANALISE_GAPS_EAP.md
 */

export interface CrossValidationMetrics {
  source: string;
  externalValue: number;
  reportedValue: number;
  deviation: number;
  isAcceptable: boolean;
}

export const dataValidationService = {
  /**
   * Valida consumo de energia elétrica via ANEEL (Simulado)
   */
  async validateElectricity(kwh: number, schoolId: string): Promise<MRVValidationResult> {
    // Simulação: Benchmark ANEEL para escolas de porte similar no CE
    const benchmarkKwh = 15000; // Média para o perfil da escola
    const tolerance = 0.3; // 30% de tolerância
    
    const deviation = Math.abs(kwh - benchmarkKwh) / benchmarkKwh;
    const isAcceptable = deviation <= tolerance;

    const result: MRVValidationResult = {
      isValid: isAcceptable,
      status: isAcceptable ? 'VALIDADO' : 'REJEITADO',
      errors: !isAcceptable ? [`Desvio de ${Math.round(deviation * 100)}% em relação ao benchmark ANEEL (${benchmarkKwh} kWh).`] : [],
      warnings: isAcceptable && deviation > 0.15 ? [`Consumo 15% acima da média histórica ANEEL.`] : [],
      recommendations: !isAcceptable ? ["Verificar se houve erro de digitação ou vazamento elétrico."] : [],
      externalValidation: {
        source: "ANEEL",
        reference: "Base Datalake Tesouro/ANEEL 2024",
        matched: isAcceptable,
        confidence: isAcceptable ? 'alta' : 'baixa'
      }
    };

    return result;
  },

  /**
   * Valida consumo de combustível via ANP
   */
  async validateFuel(liters: number, routeKm: number): Promise<MRVValidationResult> {
    const kmlBenchmark = 3.5; // Benchmark ônibus escolar diesel
    const estimatedLiters = routeKm / kmlBenchmark;
    const deviation = Math.abs(liters - estimatedLiters) / estimatedLiters;
    const isAcceptable = deviation <= 0.2; // 20% tolerância

    return {
      isValid: isAcceptable,
      status: isAcceptable ? 'VALIDADO' : 'REJEITADO',
      errors: !isAcceptable ? [`Consumo incompatível com a quilometragem informada. Desvio: ${Math.round(deviation * 100)}%.`] : [],
      warnings: [],
      recommendations: ["Auditar notas fiscais de combustível do período."],
      externalValidation: {
        source: "ANP",
        reference: "Série Histórica ANP - Transporte Escolar",
        matched: isAcceptable,
        confidence: isAcceptable ? 'média' : 'baixa'
      }
    };
  }
};
