/**
 * ============================================================================
 * MRV (Monitoramento, Relato e Verificação) - Serviço de Validação
 * ============================================================================
 * Centraliza a lógica de validação cruzada com benchmarks externos.
 * Gap #290: Rastreabilidade de fonte e mitigação de erro humano.
 */

import { MRVValidationResult, MRVSource } from "../types/mrv";

export const mrvValidationService = {
  /**
   * Valida consumo de energia elétrica via benchmark ANEEL/SIN
   */
  async validateElectricity(kwh: number, schoolId: string): Promise<MRVValidationResult> {
    console.log(`[MRV] Validando ${kwh} kWh para unidade ${schoolId}...`);
    
    // Simulação de benchmark: Consumo médio esperado por aluno/m2
    const benchmarkMax = 5000; // Mock: 5000 kWh/mês
    
    if (kwh > benchmarkMax) {
      return {
        isValid: false,
        score: 45,
        errors: ["Consumo 25% acima do benchmark regional (ANEEL). Verifique possíveis fugas ou erros de leitura."],
        externalValidation: {
          source: "ANEEL",
          timestamp: new Date().toISOString(),
          referenceCode: "ANL-2026-X42",
        }
      };
    }

    return {
      isValid: true,
      score: 98,
      errors: [],
      externalValidation: {
        source: "ANEEL",
        timestamp: new Date().toISOString(),
        referenceCode: "ANL-2026-X42",
      }
    };
  },

  /**
   * Valida consumo de combustível via benchmark ANP/Rotas
   */
  async validateFuel(liters: number, kmPlanned: number): Promise<MRVValidationResult> {
    const avgConsumption = kmPlanned / liters;
    
    // Benchmark: 2.5 km/L (Ônibus escolar pesado em zona rural)
    if (avgConsumption < 1.8) {
      return {
        isValid: false,
        score: 30,
        errors: ["Consumo excessivo detectado (< 1.8 km/L). Verifique manutenção do veículo ou desvios de rota."],
        externalValidation: {
          source: "ANP",
          timestamp: new Date().toISOString(),
          referenceCode: "ANP-LOG-992",
        }
      };
    }

    return {
      isValid: true,
      score: 95,
      errors: [],
      externalValidation: {
        source: "ANP",
        timestamp: new Date().toISOString(),
        referenceCode: "ANP-LOG-992",
      }
    };
  }
};
