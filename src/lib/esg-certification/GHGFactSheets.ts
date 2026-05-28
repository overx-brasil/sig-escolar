/**
 * ============================================================================
 * MEMORIAL DE CÁLCULO TÉCNICO - FATORES DE EMISSÃO (GHG)
 * ============================================================================
 * Detalhamento técnico dos 12 fatores de emissão conforme EAP Problema #1.
 * Referência: MCTI / GHG Protocol Brasil / IPCC AR6.
 */

export interface GHGFactSheet {
  id: number;
  category: string;
  description: string;
  factor: string;
  unit: string;
  source: string;
  lastUpdate: string;
  methodology: string;
  scope: 1 | 2 | 3;
}

export const GHG_FACT_SHEETS: GHGFactSheet[] = [
  {
    id: 1,
    category: "Combustão Móvel",
    description: "Diesel Ônibus Escolares",
    factor: "2.603",
    unit: "kgCO₂e / L",
    source: "GHG Protocol Brasil / MCTI 2024",
    lastUpdate: "Março 2024",
    methodology: "Cálculo direto baseado no consumo de Diesel B10 (10% biodiesel). GWP baseado no IPCC AR6.",
    scope: 1
  },
  {
    id: 2,
    category: "Combustão Estacionária",
    description: "GLP Cozinha Merenda",
    factor: "2.984",
    unit: "kgCO₂e / kg",
    source: "GHG Protocol / MCTIC 2024",
    lastUpdate: "Janeiro 2024",
    methodology: "Emissões de combustão estacionária para GLP em recipientes de pressão.",
    scope: 1
  },
  {
    id: 3,
    category: "Combustão Estacionária",
    description: "Gerador a Diesel",
    factor: "2.641",
    unit: "kgCO₂e / L",
    source: "GHG Protocol Brasil",
    lastUpdate: "Janeiro 2024",
    methodology: "Diesel puro (S10) utilizado em geradores de emergência.",
    scope: 1
  },
  {
    id: 4,
    category: "Fugitivas",
    description: "Gases Refrigerantes (HFC-134a)",
    factor: "1430",
    unit: "kgCO₂e / kg",
    source: "IPCC AR6 WG1",
    lastUpdate: "Fevereiro 2024",
    methodology: "Potencial de Aquecimento Global (GWP) de 100 anos conforme AR6.",
    scope: 1
  },
  {
    id: 5,
    category: "Energia Elétrica",
    description: "Consumo de Rede (SIN)",
    factor: "0.126",
    unit: "kgCO₂e / kWh",
    source: "MCTI - Fator Médio SIN",
    lastUpdate: "Abril 2024",
    methodology: "Fator médio mensal do Sistema Interligado Nacional (Brasil).",
    scope: 2
  },
  {
    id: 6,
    category: "Transporte",
    description: "Deslocamento Alunos (Modal Médio)",
    factor: "0.115",
    unit: "kgCO₂e / pass.km",
    source: "GHG Protocol Escopo 3",
    lastUpdate: "Maio 2024",
    methodology: "Média ponderada por modal (ônibus, carro, moto) para deslocamento urbano.",
    scope: 3
  },
  {
    id: 7,
    category: "Cadeia de Suprimentos",
    description: "Produção Alimentos Merenda",
    factor: "3.42",
    unit: "kgCO₂e / kg",
    source: "FAO / IPCC AR6",
    lastUpdate: "Janeiro 2024",
    methodology: "Emissões 'from cradle to gate' para cesta básica escolar média.",
    scope: 3
  },
  {
    id: 8,
    category: "Bens e Serviços",
    description: "Consumo de Papel (A4)",
    factor: "0.85",
    unit: "kgCO₂e / resma",
    source: "GHG Protocol Escopo 3",
    lastUpdate: "Fevereiro 2024",
    methodology: "Inclui extração, polpação, refino e logística de distribuição.",
    scope: 3
  },
  {
    id: 9,
    category: "Bens e Serviços",
    description: "Água Tratada Consumida",
    factor: "0.38",
    unit: "kgCO₂e / m³",
    source: "Fator SNIS / MCTI",
    lastUpdate: "Março 2024",
    methodology: "Energia elétrica e reagentes químicos para tratamento e bombeamento.",
    scope: 3
  },
  {
    id: 10,
    category: "Resíduos",
    description: "Resíduos Sólidos (Aterro)",
    factor: "1.45",
    unit: "kgCO₂e / kg",
    source: "IPCC 2006 / GHG Protocol",
    lastUpdate: "Junho 2024",
    methodology: "Emissões fugitivas de metano em decomposição anaeróbica.",
    scope: 3
  },
  {
    id: 11,
    category: "Transporte",
    description: "Viagens Funcionários (Avião/Carro)",
    factor: "0.18",
    unit: "kgCO₂e / km",
    source: "GHG Protocol Escopo 3",
    lastUpdate: "Julho 2024",
    methodology: "Fator médio para viagens de negócios corporativas.",
    scope: 3
  },
  {
    id: 12,
    category: "Bens de Capital",
    description: "Materiais Construção (Cimento)",
    factor: "0.92",
    unit: "kgCO₂e / kg",
    source: "ICE Database / IPCC",
    lastUpdate: "Agosto 2024",
    methodology: "Energia incorporada e emissões de processo na fabricação de clínquer.",
    scope: 3
  }
];

export function getFactSheet(id: number): GHGFactSheet | undefined {
  return GHG_FACT_SHEETS.find(fs => fs.id === id);
}
