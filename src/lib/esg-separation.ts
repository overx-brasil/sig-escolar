/**
 * ============================================================================
 * SEPARAÇÃO TÉCNICA: GHG (Gases de Efeito Estufa) vs ODS (Objetivos ONU)
 * ============================================================================
 * 
 * Conforme EAP SIGEscolar - Diagnóstico Técnico #1:
 * "ODS são metas de política pública — não são coeficientes de conversão 
 * de emissões em tCO₂e. Confundir os dois gera greenwashing."
 * 
 * Este arquivo define claramente a separação técnica para implementação no sistema.
 */

// ============================================================================
// 12 FATORES DE EMISSÃO GHG (Inventário de Carbono - Auditável SBCE)
// ============================================================================
// Fonte normativa: GHG Protocol · MCTI · IPCC AR6
// Unidade: kgCO₂e por unidade de atividade
// Uso: Cálculo do score E (ambiental)
// Auditável SBCE? SIM
// Gera CRVE? SIM, quando verificado

export const GHG_EMISSION_FACTORS = [
  // ESCOPO 1 - Emissões Diretas
  {
    id: 1,
    name: "Diesel ônibus escolares",
    scope: 1,
    unit: "Litros/mês por rota",
    factor: "kgCO₂e/L",
    source: "GHG Protocol Brasil / MCTI",
    tier: 2,
    gwp_horizon: 100,
    gwp_source: "IPCC AR6 WG1",
    category: "ESCOPO 1 - Emissões Diretas",
    subcategory: "Combustão Móvel",
    isODS: false,
    isGHG: true,
    auditável: true,
    geraCRVE: true,
  },
  {
    id: 2,
    name: "GLP cozinha merenda",
    scope: 1,
    unit: "kg/mês por escola",
    factor: "kgCO₂e/kg",
    source: "GHG Protocol / MCTIC",
    tier: 2,
    gwp_horizon: 100,
    gwp_source: "IPCC AR6 WG1",
    category: "ESCOPO 1 - Emissões Diretas",
    subcategory: "Combustão Estacionária",
    isODS: false,
    isGHG: true,
    auditável: true,
    geraCRVE: true,
  },
  {
    id: 3,
    name: "Gerador a diesel",
    scope: 1,
    unit: "Litros/mês por equipamento",
    factor: "kgCO₂e/L",
    source: "GHG Protocol Brasil",
    tier: 2,
    gwp_horizon: 100,
    gwp_source: "IPCC AR6 WG1",
    category: "ESCOPO 1 - Emissões Diretas",
    subcategory: "Combustão Estacionária",
    isODS: false,
    isGHG: true,
    auditável: true,
    geraCRVE: true,
  },
  {
    id: 4,
    name: "Gases refrigerantes (ar-condicionado)",
    scope: 1,
    unit: "kg HFC por recarga",
    factor: "kgCO₂e/kg (GWP AR6)",
    source: "IPCC AR6 Tabela 7.SM.7",
    tier: 2,
    gwp_horizon: 100,
    gwp_source: "IPCC AR6 WG1",
    category: "ESCOPO 1 - Emissões Diretas",
    subcategory: "Gases Fluorados (F-Gases)",
    isODS: false,
    isGHG: true,
    auditável: true,
    geraCRVE: true,
  },

  // ESCOPO 2 - Emissões Indiretas por Energia
  {
    id: 5,
    name: "Energia elétrica (rede)",
    scope: 2,
    unit: "kWh/mês por escola",
    factor: "kgCO₂e/kWh (Fator SIN)",
    source: "MCTIC — Fator Médio SIN",
    tier: 2,
    gwp_horizon: 100,
    gwp_source: "IPCC AR6 WG1",
    category: "ESCOPO 2 - Energia Elétrica",
    subcategory: "Rede Elétrica Nacional",
    isODS: false,
    isGHG: true,
    auditável: true,
    geraCRVE: true,
  },

  // ESCOPO 3 - Emissões Indiretas de Outras Fontes
  {
    id: 6,
    name: "Deslocamento alunos (transporte)",
    scope: 3,
    unit: "Passag.·km por modal",
    factor: "kgCO₂e/pass.·km",
    source: "GHG Protocol Escopo 3",
    tier: 3,
    gwp_horizon: 100,
    gwp_source: "IPCC AR6 WG1",
    category: "ESCOPO 3 - Outras Emissões Indiretas",
    subcategory: "Transporte de Usuários",
    isODS: false,
    isGHG: true,
    auditável: true,
    geraCRVE: false,
  },
  {
    id: 7,
    name: "Produção alimentos merenda",
    scope: 3,
    unit: "kg por categoria alimentar",
    factor: "kgCO₂e/kg (por tipo)",
    source: "IPCC AR6 / FAO",
    tier: 3,
    gwp_horizon: 100,
    gwp_source: "IPCC AR6 WG1",
    category: "ESCOPO 3 - Outras Emissões Indiretas",
    subcategory: "Bens e Serviços",
    isODS: false,
    isGHG: true,
    auditável: true,
    geraCRVE: false,
  },
  {
    id: 8,
    name: "Consumo de papel",
    scope: 3,
    unit: "Resmas/mês por escola",
    factor: "kgCO₂e/resma",
    source: "GHG Protocol Escopo 3",
    tier: 3,
    gwp_horizon: 100,
    gwp_source: "IPCC AR6 WG1",
    category: "ESCOPO 3 - Outras Emissões Indiretas",
    subcategory: "Bens e Serviços",
    isODS: false,
    isGHG: true,
    auditável: true,
    geraCRVE: false,
  },
  {
    id: 9,
    name: "Água tratada consumida",
    scope: 3,
    unit: "m³/mês por escola",
    factor: "kgCO₂e/m³",
    source: "Fator SNIS / MCTI",
    tier: 3,
    gwp_horizon: 100,
    gwp_source: "IPCC AR6 WG1",
    category: "ESCOPO 3 - Outras Emissões Indiretas",
    subcategory: "Bens e Serviços",
    isODS: false,
    isGHG: true,
    auditável: true,
    geraCRVE: false,
  },
  {
    id: 10,
    name: "Resíduos sólidos gerados",
    scope: 3,
    unit: "kg/mês por escola",
    factor: "kgCO₂e/ton",
    source: "IPCC 2006 / GHG Protocol",
    tier: 3,
    gwp_horizon: 100,
    gwp_source: "IPCC AR6 WG1",
    category: "ESCOPO 3 - Outras Emissões Indiretas",
    subcategory: "Resíduos",
    isODS: false,
    isGHG: true,
    auditável: true,
    geraCRVE: false,
  },
  {
    id: 11,
    name: "Viagens/deslocamentos funcionários",
    scope: 3,
    unit: "km por modal",
    factor: "kgCO₂e/km por modal",
    source: "GHG Protocol Escopo 3",
    tier: 3,
    gwp_horizon: 100,
    gwp_source: "IPCC AR6 WG1",
    category: "ESCOPO 3 - Outras Emissões Indiretas",
    subcategory: "Deslocamento Funcionários",
    isODS: false,
    isGHG: true,
    auditável: true,
    geraCRVE: false,
  },
  {
    id: 12,
    name: "Emissão materiais construção",
    scope: 3,
    unit: "kg por intervenção",
    factor: "kgCO₂e/kg (por material)",
    source: "IPCC AR6 / ICE Database",
    tier: 3,
    gwp_horizon: 100,
    gwp_source: "IPCC AR6 WG1",
    category: "ESCOPO 3 - Outras Emissões Indiretas",
    subcategory: "Bens de Capital",
    isODS: false,
    isGHG: true,
    auditável: true,
    geraCRVE: false,
  },
] as const;

// ============================================================================
// ODS - Objetivos de Desenvolvimento Sustentável (ONU)
// ============================================================================
// O que é: Meta de política pública da ONU (Agenda 2030)
// Unidade: Qualitativa / índice
// Uso: Relatório de alinhamento e contexto
// Auditável SBCE? NÃO
// Gera CRVE? NÃO
// Confundir gera: Greenwashing

export const ODS_GOALS = [
  {
    id: 4,
    name: "Educação de Qualidade",
    description: "Garantir o acesso à educação inclusiva e equitativa",
    targets: ["4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "4.7", "4.a", "4.b", "4.c"],
    isODS: true,
    isGHG: false,
    auditável: false,
    geraCRVE: false,
    category: "Política Pública",
    normative: "ONU Agenda 2030",
  },
  {
    id: 7,
    name: "Energia Limpa e Acessível",
    description: "Garantir acesso a fontes de energia confiáveis e sustentáveis",
    targets: ["7.1", "7.2", "7.3"],
    isODS: true,
    isGHG: false,
    auditável: false,
    geraCRVE: false,
    category: "Política Pública",
    normative: "ONU Agenda 2030",
  },
  {
    id: 11,
    name: "Cidades e Comunidades Sustentáveis",
    description: "Tornar as cidades mais inclusivas, seguras e sustentáveis",
    targets: ["11.1", "11.2", "11.3", "11.4", "11.5", "11.6", "11.7"],
    isODS: true,
    isGHG: false,
    auditável: false,
    geraCRVE: false,
    category: "Política Pública",
    normative: "ONU Agenda 2030",
  },
  {
    id: 12,
    name: "Consumo e Produção Responsáveis",
    description: "Assegurar padrões de consumo e produção sustentáveis",
    targets: ["12.1", "12.2", "12.3", "12.4", "12.5", "12.6", "12.7", "12.8"],
    isODS: true,
    isGHG: false,
    auditável: false,
    geraCRVE: false,
    category: "Política Pública",
    normative: "ONU Agenda 2030",
  },
  {
    id: 13,
    name: "Ação Contra Mudança Global do Clima",
    description: "Adotar medidas urgentes para combater as mudanças climáticas",
    targets: ["13.1", "13.2", "13.3", "13.a", "13.b"],
    isODS: true,
    isGHG: false,
    auditável: false,
    geraCRVE: false,
    category: "Política Pública",
    normative: "ONU Agenda 2030",
  },
] as const;

// ============================================================================
// UTILITÁRIOS PARA SEPARAÇÃO TÉCNICA
// ============================================================================

/**
 * Retorna apenas os fatores GHG (auditáveis SBCE)
 */
export const getGHGFactors = () => GHG_EMISSION_FACTORS.filter(f => f.isGHG);

/**
 * Retorna apenas os ODS (política pública)
 */
export const getODSGoals = () => ODS_GOALS.filter(g => g.isODS);

/**
 * Retorna fatores por escopo
 */
export const getFactorsByScope = (scope: 1 | 2 | 3) => 
  GHG_EMISSION_FACTORS.filter(f => f.scope === scope);

/**
 * Verifica se um item é GHG (auditável) ou ODS (política pública)
 */
export const classifyItem = (id: number, type: 'ghg' | 'ods') => {
  if (type === 'ghg') {
    return GHG_EMISSION_FACTORS.find(f => f.id === id);
  }
  return ODS_GOALS.find(g => g.id === id);
};

/**
 * Calcula se item pode gerar CRVE (Créditos de Carbono Verificados)
 */
export const canGenerateCRVE = (id: number) => {
  const factor = GHG_EMISSION_FACTORS.find(f => f.id === id);
  return factor?.geraCRVE ?? false;
};

/**
 * Retorna fontes normativas para cada fator GHG
 */
export const getNormativeSources = () => ({
  GHG: "GHG Protocol · MCTI · IPCC AR6",
  ODS: "ONU Agenda 2030",
  CRVE: "SBCE (Lei 15.042/2024) · ISO 14064-1",
});
