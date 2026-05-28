import { describe, it, expect } from "vitest";

describe("investmentCalculations", () => {
  // FUNDEB weight factors by modality
  const FUNDEB_WEIGHTS: Record<string, number> = {
    "creche_integral": 1.30,
    "creche_parcial": 1.15,
    "pre_escola_integral": 1.20,
    "pre_escola_parcial": 1.05,
    "anos_iniciais_urbano": 1.00,
    "anos_iniciais_rural": 1.15,
    "anos_finais_urbano": 1.10,
    "anos_finais_rural": 1.20,
    "ensino_medio_integral": 1.30,
    "ensino_medio_parcial": 1.00,
    "eja": 0.80,
    "educacao_especial": 1.20,
  };

  function calculateFundebValue(baseValue: number, modality: string, students: number): number {
    const weight = FUNDEB_WEIGHTS[modality] || 1.0;
    return baseValue * weight * students;
  }

  it("should apply correct weight for creche integral", () => {
    const result = calculateFundebValue(1000, "creche_integral", 10);
    expect(result).toBe(13000);
  });

  it("should use weight 1.0 for unknown modalities", () => {
    const result = calculateFundebValue(1000, "desconhecido", 10);
    expect(result).toBe(10000);
  });

  it("should handle zero students", () => {
    const result = calculateFundebValue(5000, "eja", 0);
    expect(result).toBe(0);
  });

  it("should apply EJA discount factor (0.80)", () => {
    const result = calculateFundebValue(1000, "eja", 100);
    expect(result).toBe(80000);
  });

  it("should differentiate urban vs rural", () => {
    const urban = calculateFundebValue(1000, "anos_iniciais_urbano", 100);
    const rural = calculateFundebValue(1000, "anos_iniciais_rural", 100);
    expect(rural).toBeGreaterThan(urban);
    expect(rural - urban).toBe(15000);
  });

  // ESG carbon calculation
  describe("ESG Carbon Calculations", () => {
    const EMISSION_FACTORS = {
      diesel_per_km: 2.603, // kgCO2e/L * avg consumption
      electricity_per_kwh: 0.0817,
      paper_per_page: 0.005,
      water_per_m3: 0.344,
    };

    function calculateTransportCO2Saved(kmOptimized: number): number {
      const avgConsumption = 0.25; // L/km for school bus
      return kmOptimized * avgConsumption * EMISSION_FACTORS.diesel_per_km;
    }

    function calculatePaperCO2Saved(pagesSaved: number): number {
      return pagesSaved * EMISSION_FACTORS.paper_per_page;
    }

    it("should calculate transport CO2 savings", () => {
      const saved = calculateTransportCO2Saved(100);
      expect(saved).toBeCloseTo(65.075, 2);
    });

    it("should calculate paper CO2 savings", () => {
      const saved = calculatePaperCO2Saved(10000);
      expect(saved).toBe(50);
    });

    it("should return 0 for zero inputs", () => {
      expect(calculateTransportCO2Saved(0)).toBe(0);
      expect(calculatePaperCO2Saved(0)).toBe(0);
    });
  });

  // IQE calculation
  describe("IQE (School Quality Index)", () => {
    const IQE_WEIGHTS = {
      frequency: 0.30,
      approval: 0.25,
      dropout: 0.20,
      diaries: 0.15,
      censo: 0.10,
    };

    function calculateIQE(frequency: number, approval: number, dropout: number, diaries: number, censo: number): number {
      return (
        frequency * IQE_WEIGHTS.frequency +
        approval * IQE_WEIGHTS.approval -
        dropout * IQE_WEIGHTS.dropout +
        diaries * IQE_WEIGHTS.diaries +
        censo * IQE_WEIGHTS.censo
      );
    }

    it("should calculate perfect IQE", () => {
      const iqe = calculateIQE(100, 100, 0, 100, 100);
      expect(iqe).toBe(80); // 30 + 25 + 0 + 15 + 10
    });

    it("should penalize high dropout", () => {
      const good = calculateIQE(90, 90, 5, 80, 80);
      const bad = calculateIQE(90, 90, 30, 80, 80);
      expect(bad).toBeLessThan(good);
      expect(good - bad).toBeCloseTo(5, 1); // 25 * 0.20 = 5
    });

    it("should weight frequency highest", () => {
      const base = calculateIQE(50, 50, 10, 50, 50);
      const highFreq = calculateIQE(100, 50, 10, 50, 50);
      expect(highFreq - base).toBeCloseTo(15, 1); // 50 * 0.30
    });
  });
});
