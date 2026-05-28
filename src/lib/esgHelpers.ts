// ESG calculation helpers based on GHG Protocol Brasil + IPCC AR6
import { ESG_SCORE_DISTRIBUTION, ESG_CERTIFICATION_LEVELS } from "./esg-certification/ESGRegulation";

export const EMISSION_FACTORS = {
  PAPEL_A4: 0.005,       // kgCO2e/folha
  DIESEL_KM: 0.120,      // kgCO2e/km
  ENERGIA_KWH: 0.0293,   // kgCO2e/kWh
  AGUA_M3: 0.344,        // kgCO2e/m³
  ALIMENTO_KG: 2.500,    // kgCO2e/kg desperdiçado
  ARVORE_ANO: 22,         // kgCO2e absorvido/árvore/ano
  AULA_REMOTA_KM: 15,    // km evitados/hora remota
} as const;


// Fatores de emissão por tipo de combustível (kgCO2e/km) — GHG Protocol Brasil
// Refletidos e expandidos no ESG_TECHNICAL_MEMORIAL abaixo.
export const EMISSION_FACTORS_BY_FUEL: Record<string, number> = {
  diesel: 0.120,
  gasolina: 0.095,
  etanol: 0.040,
  gnv: 0.068,
  eletrico: 0.010,
};

// Preço médio do crédito de carbono no mercado voluntário brasileiro (R$/tonelada CO₂)
export const CARBON_CREDIT_PRICE_BRL = 80;

export function calculateEnvironmentalScore(mrvRecords: any[], totalOffset: number = 0): number {
  if (!mrvRecords || mrvRecords.length === 0) return 0;
  
  // O score ambiental é inversamente proporcional às emissões líquidas
  // Líquido = Total Emissões - Compensação
  const totalEmissions = mrvRecords.reduce((acc, rec) => acc + Number(rec.co2e_kg || 0), 0) / 1000; // tCO2e
  const netEmissions = Math.max(0, totalEmissions - totalOffset);
  
  // Referência: Uma escola média emite ~10-20 tCO2e/ano. 
  // Se net == 0 (Neutralizado), score = 100.
  if (totalEmissions === 0) return 100;
  
  const neutralizationRatio = totalOffset / totalEmissions;
  let score = neutralizationRatio * 100;
  
  // Bônus por ter inventariado todos os escopos (transparência)
  const scopesFound = new Set(mrvRecords.map(r => r.scope)).size;
  score += (scopesFound / 3) * 20;

  return Math.min(100, Math.round(score));
}

export function calculateSocialScore(socialMetrics: {
  attendanceRate?: number;
  inclusionRate?: number;
  activeSearchResolved?: number;
  mealsServed?: number;
}): number {
  const { 
    attendanceRate = 0, 
    inclusionRate = 0, 
    activeSearchResolved = 0,
    mealsServed = 0
  } = socialMetrics;

  const score = (attendanceRate * 0.4) + (inclusionRate * 100 * 0.2) + (activeSearchResolved * 100 * 0.2) + (Math.min(100, mealsServed / 10) * 0.2);
  return Math.min(100, Math.round(score));
}

export function calculateGovernanceScore(govMetrics: {
  auditStatus?: string;
  transparencyStatus?: string;
  dataQuality?: number;
}): number {
  let score = govMetrics.dataQuality || 0;
  if (govMetrics.auditStatus === "VERIFICADO") score += 30;
  if (govMetrics.transparencyStatus === "PUBLICO") score += 20;
  
  return Math.min(100, score);
}

export function calculateTotalESG(e: number, s: number, g: number): number {
  const { ENVIRONMENTAL, SOCIAL, GOVERNANCE } = ESG_SCORE_DISTRIBUTION;
  return Math.round(e * ENVIRONMENTAL + s * SOCIAL + g * GOVERNANCE);
}

export function getESGLevel(score: number): string {
  if (score >= 85) return 'Referência';
  if (score >= 70) return 'Avançado';
  if (score >= 50) return 'Intermediário';
  if (score >= 30) return 'Inicial';
  return 'Crítico';
}

export function getCertificationLevel(score: number): string | null {
  const level = ESG_CERTIFICATION_LEVELS.find(l => score >= l.minScore && score <= l.maxScore);
  return level ? level.name : null;
}

export function generateCertificateNumber(year: number): string {
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `SigEscolar-ESG-${year}-${rand}`;
}

export const ESG_EDUCATIONAL_CONTENT = [
  {
    title: "O que é ESG?",
    content: "ESG significa Environmental (Ambiental), Social e Governance (Governança). Na educação pública, mede como a rede escolar cuida do meio ambiente, promove inclusão social e mantém transparência na gestão. O SigEscolar calcula automaticamente esses indicadores usando dados reais do sistema."
  },
  {
    title: "O que é Pegada de Carbono?",
    content: "A pegada de carbono mede a quantidade de CO₂ emitida pelas atividades da rede escolar. Exemplo: cada folha de papel A4 emite 5g de CO₂. Se a rede usa 10.000 folhas/mês e digitaliza 80%, evita 40 kg de CO₂. O transporte escolar com rotas otimizadas também reduz emissões significativamente."
  },
  {
    title: "O que são Créditos de Carbono?",
    content: "Créditos de carbono são certificados negociáveis que representam a redução de 1 tonelada de CO₂. Redes escolares podem gerar créditos ao digitalizar processos, otimizar transporte e reduzir desperdício de merenda. Cada crédito vale entre R$ 40 e R$ 150 no mercado voluntário brasileiro."
  },
  {
    title: "Quanto vale o CO₂ da minha rede?",
    content: "O valor depende do total de CO₂ evitado. Com preço médio de R$ 80/tonelada no mercado voluntário brasileiro, uma rede que evita 10 toneladas/ano pode gerar R$ 800 em créditos de carbono. O SigEscolar calcula automaticamente o potencial de monetização."
  },
  {
    title: "O que é o Selo SigEscolar ESG?",
    content: "O Selo ESG é uma certificação que reconhece escolas comprometidas com sustentabilidade. São 4 níveis: Bronze (≥40), Prata (≥55), Ouro (≥70) e Diamante (≥85). O selo é verificável publicamente via QR Code e tem validade de 1 ano."
  },
  {
    title: "Oportunidades de Receita",
    content: "1) Créditos de Carbono voluntários; 2) Editais de sustentabilidade (MEC, FNDE); 3) Programas de incentivo estadual (ICMS Ecológico); 4) Parcerias com empresas ESG; 5) Certificação como referência nacional, atraindo investimentos e reconhecimento."
  },
  {
    title: "Marco Legal",
    content: "Lei 15.042/2024 (Mercado Brasileiro de Carbono), Acordo de Paris (COP21), ODS da ONU (Agenda 2030), PNAE (merenda sustentável), Lei 12.527/2011 (Transparência), Lei 13.709/2018 (LGPD). A prestação de contas ESG será cada vez mais exigida por TCE/TCU."
  },
];

// EAP GAP #1 - MEMORIAL TÉCNICO DOS 12 FATORES DE EMISSÃO
// Documentação Auditável de Fatores de Emissão Educacionais
export const ESG_TECHNICAL_MEMORIAL = [
  {
    id: "EF-01",
    name: "Papel A4 (Consumo Evitado)",
    scope: "Escopo 3 - Bens e Serviços Comprados",
    factor: "0.005 kgCO2e/folha",
    gwp: "IPCC AR6 (GWP 100)",
    source: "GHG Protocol Brasil / DEFRA 2023",
    uncertainty: "Tier 2",
    formula: "Folhas digitalizadas * 0.005 = Emissões evitadas (kgCO2e)"
  },
  {
    id: "EF-02",
    name: "Combustão Móvel: Diesel S10",
    scope: "Escopo 1 - Emissões Diretas",
    factor: "0.120 kgCO2e/km (micro-ônibus)",
    gwp: "IPCC AR6 (GWP 100)",
    source: "Programa Brasileiro GHG Protocol",
    uncertainty: "Tier 1",
    formula: "Distância percorrida (km) * Eficiência veicular * Fator Diesel = Emissões (kgCO2e)"
  },
  {
    id: "EF-03",
    name: "Combustão Móvel: Gasolina",
    scope: "Escopo 1 - Emissões Diretas",
    factor: "0.095 kgCO2e/km",
    gwp: "IPCC AR6 (GWP 100)",
    source: "Programa Brasileiro GHG Protocol",
    uncertainty: "Tier 1",
    formula: "Distância percorrida (km) * Eficiência veicular * Fator Gasolina = Emissões (kgCO2e)"
  },
  {
    id: "EF-04",
    name: "Combustão Móvel: Etanol",
    scope: "Escopo 1 - Emissões Diretas",
    factor: "0.040 kgCO2e/km",
    gwp: "IPCC AR6 (GWP 100)",
    source: "Programa Brasileiro GHG Protocol (Origem Biogênica)",
    uncertainty: "Tier 2",
    formula: "Distância percorrida (km) * Eficiência veicular * Fator Etanol = Emissões (kgCO2e)"
  },
  {
    id: "EF-05",
    name: "Eletricidade Comprada (SIN)",
    scope: "Escopo 2 - Emissões Indiretas de Energia",
    factor: "0.0293 kgCO2e/kWh",
    gwp: "IPCC AR6 (GWP 100)",
    source: "MCTIC - Sistema Interligado Nacional (Média Anual)",
    uncertainty: "Tier 3",
    formula: "Consumo energia (kWh) * Fator Médio SIN = Emissões (kgCO2e)"
  },
  {
    id: "EF-06",
    name: "Tratamento de Água e Esgoto",
    scope: "Escopo 3 - Resíduos Gerados nas Operações",
    factor: "0.344 kgCO2e/m³",
    gwp: "IPCC AR6 (GWP 100)",
    source: "SNIS / GHG Protocol",
    uncertainty: "Tier 2",
    formula: "Volume de água consumida (m³) * Fator Saneamento = Emissões (kgCO2e)"
  },
  {
    id: "EF-07",
    name: "Desperdício de Alimentos (Merenda)",
    scope: "Escopo 3 - Resíduos Orgânicos",
    factor: "2.500 kgCO2e/kg",
    gwp: "IPCC AR6 (GWP 100)",
    source: "FAO / DEFRA 2023",
    uncertainty: "Tier 2",
    formula: "Desperdício (kg) * Fator de Decomposição Orgânica = Emissões (kgCO2e)"
  },
  {
    id: "EF-08",
    name: "Combustão Estacionária: GLP (Cozinha)",
    scope: "Escopo 1 - Emissões Diretas",
    factor: "2.940 kgCO2e/kg GLP",
    gwp: "IPCC AR6 (GWP 100)",
    source: "Programa Brasileiro GHG Protocol",
    uncertainty: "Tier 1",
    formula: "Massa de GLP consumida (kg) * Fator GLP = Emissões (kgCO2e)"
  },
  {
    id: "EF-09",
    name: "Gases Refrigerantes (Fugitivas)",
    scope: "Escopo 1 - Emissões Diretas",
    factor: "Varia por Gás (ex: R-410A = 2.088 GWP)",
    gwp: "IPCC AR6 (GWP 100)",
    source: "IPCC Guidelines for National Greenhouse Gas Inventories",
    uncertainty: "Tier 2",
    formula: "Carga vazada (kg) * Potencial de Aquecimento Global = Emissões (kgCO2e)"
  },
  {
    id: "EF-10",
    name: "Deslocamento de Estudantes",
    scope: "Escopo 3 - Atividades de Transporte e Distribuição",
    factor: "0.080 kgCO2e/km (média ônibus urbano)",
    gwp: "IPCC AR6 (GWP 100)",
    source: "NTU / GHG Protocol",
    uncertainty: "Tier 3",
    formula: "Estudantes * Distância Média * Dias Letivos * Fator Modal = Emissões (kgCO2e)"
  },
  {
    id: "EF-11",
    name: "Deslocamento de Professores",
    scope: "Escopo 3 - Atividades de Transporte e Distribuição",
    factor: "0.150 kgCO2e/km (média carro/moto)",
    gwp: "IPCC AR6 (GWP 100)",
    source: "GHG Protocol Commuting Data",
    uncertainty: "Tier 3",
    formula: "Professores * Distância Média * Dias Letivos * Fator Modal = Emissões (kgCO2e)"
  },
  {
    id: "EF-12",
    name: "Resíduos Sólidos Recicláveis",
    scope: "Escopo 3 - Fim de Vida dos Produtos Vendidos",
    factor: "0.021 kgCO2e/kg (reciclagem evitada)",
    gwp: "IPCC AR6 (GWP 100)",
    source: "DEFRA 2023 - Waste Disposal",
    uncertainty: "Tier 2",
    formula: "Resíduos reciclados (kg) * Fator de Reciclagem = Emissões Evitadas (kgCO2e)"
  }
];
