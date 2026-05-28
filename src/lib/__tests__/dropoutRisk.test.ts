import { describe, it, expect } from "vitest";

// Extract the risk calculation logic for testing
interface StudentProfile {
  frequencyPct: number | null;
  avgGrade: number | null;
  zone: string | null;
  ageGradeDistortion: boolean;
  receivesBolsaFamilia: boolean;
  hasDisability: boolean;
}

function calcularRisco(profile: StudentProfile): { score: number; nivel: string; factors: string[] } {
  let riskScore = 0;
  const factors: string[] = [];

  if (profile.frequencyPct !== null && profile.frequencyPct < 75) {
    riskScore += 30;
    factors.push(`Frequência baixa (${profile.frequencyPct}%)`);
  } else if (profile.frequencyPct !== null && profile.frequencyPct < 85) {
    riskScore += 15;
    factors.push(`Frequência moderada (${profile.frequencyPct}%)`);
  }

  if (profile.avgGrade !== null && profile.avgGrade < 5) {
    riskScore += 20;
    factors.push(`Notas abaixo da média (${profile.avgGrade.toFixed(1)})`);
  } else if (profile.avgGrade !== null && profile.avgGrade < 6) {
    riskScore += 10;
    factors.push(`Notas próximas ao limite (${profile.avgGrade.toFixed(1)})`);
  }

  if (profile.zone === "Rural") { riskScore += 10; factors.push("Zona rural"); }
  if (profile.ageGradeDistortion) { riskScore += 15; factors.push("Distorção idade-série"); }
  if (profile.receivesBolsaFamilia) riskScore -= 5;

  riskScore = Math.max(0, Math.min(100, riskScore));
  const nivel = riskScore >= 50 ? "alto" : riskScore >= 25 ? "medio" : "baixo";

  return { score: riskScore, nivel, factors };
}

describe("risco de evasão — regras de negócio", () => {
  it("frequência < 75% = risco alto (score >= 50 com outros fatores)", () => {
    const r = calcularRisco({
      frequencyPct: 60, avgGrade: 4.0,
      zone: null, ageGradeDistortion: false,
      receivesBolsaFamilia: false, hasDisability: false,
    });
    expect(r.nivel).toBe("alto");
    expect(r.score).toBe(50); // 30 + 20
  });

  it("freq > 90% não gera alerta independente de nota", () => {
    const r = calcularRisco({
      frequencyPct: 95, avgGrade: 4.0,
      zone: null, ageGradeDistortion: false,
      receivesBolsaFamilia: false, hasDisability: false,
    });
    expect(r.nivel).not.toBe("alto");
  });

  it("Bolsa Família reduz score em 5 pontos", () => {
    const semBF = calcularRisco({
      frequencyPct: 80, avgGrade: 7.0,
      zone: "Rural", ageGradeDistortion: false,
      receivesBolsaFamilia: false, hasDisability: false,
    });
    const comBF = calcularRisco({
      frequencyPct: 80, avgGrade: 7.0,
      zone: "Rural", ageGradeDistortion: false,
      receivesBolsaFamilia: true, hasDisability: false,
    });
    expect(comBF.score).toBe(semBF.score - 5);
  });

  it("distorção idade-série adiciona 15 pontos", () => {
    const sem = calcularRisco({
      frequencyPct: 95, avgGrade: 7.0,
      zone: null, ageGradeDistortion: false,
      receivesBolsaFamilia: false, hasDisability: false,
    });
    const com = calcularRisco({
      frequencyPct: 95, avgGrade: 7.0,
      zone: null, ageGradeDistortion: true,
      receivesBolsaFamilia: false, hasDisability: false,
    });
    expect(com.score - sem.score).toBe(15);
  });

  it("zona rural adiciona 10 pontos", () => {
    const urbano = calcularRisco({
      frequencyPct: 95, avgGrade: 7.0,
      zone: "Urbana", ageGradeDistortion: false,
      receivesBolsaFamilia: false, hasDisability: false,
    });
    const rural = calcularRisco({
      frequencyPct: 95, avgGrade: 7.0,
      zone: "Rural", ageGradeDistortion: false,
      receivesBolsaFamilia: false, hasDisability: false,
    });
    expect(rural.score - urbano.score).toBe(10);
  });

  it("score nunca fica negativo", () => {
    const r = calcularRisco({
      frequencyPct: 100, avgGrade: 10,
      zone: "Urbana", ageGradeDistortion: false,
      receivesBolsaFamilia: true, hasDisability: false,
    });
    expect(r.score).toBeGreaterThanOrEqual(0);
  });

  it("score nunca ultrapassa 100", () => {
    const r = calcularRisco({
      frequencyPct: 10, avgGrade: 1.0,
      zone: "Rural", ageGradeDistortion: true,
      receivesBolsaFamilia: false, hasDisability: false,
    });
    expect(r.score).toBeLessThanOrEqual(100);
  });

  it("aluno sem dados de frequência e nota fica com score 0 (baixo)", () => {
    const r = calcularRisco({
      frequencyPct: null, avgGrade: null,
      zone: null, ageGradeDistortion: false,
      receivesBolsaFamilia: false, hasDisability: false,
    });
    expect(r.score).toBe(0);
    expect(r.nivel).toBe("baixo");
  });

  it("combinação de todos os fatores negativos resulta em risco alto", () => {
    const r = calcularRisco({
      frequencyPct: 50, avgGrade: 3.0,
      zone: "Rural", ageGradeDistortion: true,
      receivesBolsaFamilia: false, hasDisability: false,
    });
    expect(r.nivel).toBe("alto");
    expect(r.score).toBe(75); // 30 + 20 + 10 + 15
  });
});
