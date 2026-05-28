/**
 * ============================================================================
 * SERVIÇO: UN SDG API Integration
 * ============================================================================
 * Fonte: https://unstats.un.org/sdgapi/swagger/
 * Status: API Pública · Sem autenticação · JSON/CSV/XML
 * 
 * Uso no SIGESCOLAR:
 * - Obter indicadores ODS oficiais para comparação
 * - Benchmark de metas educacionais (ODS 4)
 * - Dados de sustentabilidade (ODS 7, 12, 13)
 * - Validação de cálculos ESG contra dados da ONU
 */

const UN_SDG_API_BASE = 'https://unstats.un.org/sdgapi/v1';

// ============================================================================
// TIPOS DE DADOS
// ============================================================================

export interface SDGGoal {
  goal: number;
  description: string;
  targets: SDGTarget[];
}

export interface SDGTarget {
  target: string;
  indicator: string[];
}

export interface SDGIndicator {
  indicatorCode: string;
  seriesCode: string;
  description: string;
  goal: number;
  target: string;
}

export interface SDGDataPoint {
  indicatorCode: string;
  country: string;
  time: number;
  value: number | null;
  unit: string;
  footnote: string;
  status: string;
}

export interface SDGResponse {
  data: SDGDataPoint[];
  total: number;
  page: number;
  pageSize: number;
}

// ============================================================================
// CÓDIGOS DE INDICADORES RELEVANTES PARA EDUCAÇÃO
// ============================================================================

export const EDUCATION_INDICATORS = {
  // ODS 4 - Educação de Qualidade
  '4.1.1': 'Proporção de crianças/jovens alcançando proficiência mínima em leitura/mat',
  '4.2.1': 'Proporção de crianças com desenvolvimento saudável',
  '4.3.1': 'Taxa de participação em educação formal e não-formal',
  '4.4.1': 'Proporção de jovens/adultos com habilidades digitais',
  '4.5.1': 'Índices de paridade (gênero, renda, etc.)',
  '4.6.1': 'Proporção de população com proficiência em alfabetização',
  '4.a.1': 'Proporção de escolas com infraestrutura básica',
  '4.b.1': 'Volume de fluxos de assistência oficial para bolsas',
  '4.c.1': 'Proporção de professores com qualificação mínima',
} as const;

// ============================================================================
// CÓDIGOS DE INDICADORES RELEVANTES PARA ESG/SUSTENTABILIDADE
// ============================================================================

export const ESG_INDICATORS = {
  // ODS 7 - Energia Limpa e Acessível
  '7.1.1': 'Proporção de população com acesso à eletricidade',
  '7.1.2': 'Proporção de população com combustíveis limpos para cozinha',
  '7.2.1': 'Proporção de energia renovável no consumo total',
  '7.3.1': 'Intensidade energética (energia primária/PIB)',

  // ODS 12 - Consumo e Produção Responsáveis
  '12.1.1': 'Número de países com planos de consumo/produção sustentáveis',
  '12.2.1': 'Pegada de materiais por país',
  '12.3.1': 'Índice de perda de alimentos',
  '12.4.1': 'Conformidade com acordos multilaterais sobre resíduos perigosos',
  '12.5.1': 'Taxa de reciclagem nacional',
  '12.6.1': 'Número de empresas publicando relatórios de sustentabilidade',
  '12.a.1': 'Suporte prestado aos países em desenvolvimento',

  // ODS 13 - Ação Contra Mudança Global do Clima
  '13.1.1': 'Número de mortes/deslocados por desastres',
  '13.1.2': 'Número de países com estratégias de redução de risco',
  '13.2.1': 'Número de países com contribuições nacionalmente determinadas',
  '13.3.1': 'Grau de integração de mudança climática na educação',
  '13.a.1': 'Mobilização de USD 100 bilhões anuais até 2020',
  '13.b.1': 'Número de países com planos de adaptação',

  // ODS 15 - Vida Terrestre (relevante para carbono/sequestro)
  '15.1.1': 'Área florestal como proporção da terra',
  '15.2.1': 'Progresso na gestão florestal sustentável',
  '15.3.1': 'Proporção de terra degradada',
} as const;

// ============================================================================
// FUNÇÕES DA API
// ============================================================================

/**
 * Buscar lista de todos os ODS (Goals)
 */
export async function getSDGGoals(): Promise<SDGGoal[]> {
  try {
    const response = await fetch(`${UN_SDG_API_BASE}/sdg/Goal/List`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    return data || [];
  } catch (error) {
    console.error('[UN SDG API] Erro ao buscar goals:', error);
    return [];
  }
}

/**
 * Buscar lista de todos os indicadores ODS
 */
export async function getSDGIndicators(): Promise<SDGIndicator[]> {
  try {
    const response = await fetch(`${UN_SDG_API_BASE}/sdg/Indicator/List`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    return data || [];
  } catch (error) {
    console.error('[UN SDG API] Erro ao buscar indicadores:', error);
    return [];
  }
}

/**
 * Buscar dados de um indicador específico para um país
 * @param indicatorCode - Código do indicador (ex: '4.1.1')
 * @param countryCode - Código ISO3 do país (ex: 'BRA' para Brasil)
 * @param startTime - Ano inicial (ex: 2015)
 * @param endTime - Ano final (ex: 2024)
 */
export async function getSDGData(
  indicatorCode: string,
  countryCode: string = 'BRA',
  startTime?: number,
  endTime?: number
): Promise<SDGDataPoint[]> {
  try {
    let url = `${UN_SDG_API_BASE}/sdg/Data?indicatorCode=${indicatorCode}&country=${countryCode}`;
    
    if (startTime) url += `&startTime=${startTime}`;
    if (endTime) url += `&endTime=${endTime}`;

    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    const data: SDGResponse = await response.json();
    return data.data || [];
  } catch (error) {
    console.error(`[UN SDG API] Erro ao buscar dados do indicador ${indicatorCode}:`, error);
    return [];
  }
}

/**
 * Buscar dados de múltiplos indicadores em paralelo
 * @param indicatorCodes - Array de códigos de indicadores
 * @param countryCode - Código ISO3 do país
 */
export async function getMultipleSDGData(
  indicatorCodes: string[],
  countryCode: string = 'BRA'
): Promise<Record<string, SDGDataPoint[]>> {
  const results: Record<string, SDGDataPoint[]> = {};
  
  // Buscar em paralelo (com delay para fair use)
  const promises = indicatorCodes.map(async (code, index) => {
    // Delay escalonado para evitar rate limiting
    await new Promise(resolve => setTimeout(resolve, index * 200));
    const data = await getSDGData(code, countryCode);
    return { code, data };
  });

  const resolved = await Promise.allSettled(promises);
  
  resolved.forEach(result => {
    if (result.status === 'fulfilled') {
      results[result.value.code] = result.value.data;
    }
  });

  return results;
}

/**
 * Buscar dados de indicadores educacionais para o Brasil
 */
export async function getBrazilEducationData(): Promise<Record<string, SDGDataPoint[]>> {
  const educationCodes = Object.keys(EDUCATION_INDICATORS);
  return getMultipleSDGData(educationCodes, 'BRA');
}

/**
 * Buscar dados de indicadores ESG para o Brasil
 */
export async function getBrazilESGData(): Promise<Record<string, SDGDataPoint[]>> {
  const esgCodes = Object.keys(ESG_INDICATORS);
  return getMultipleSDGData(esgCodes, 'BRA');
}

/**
 * Comparar dados locais com benchmarks da ONU
 * @param localValue - Valor calculado localmente
 * @param unValue - Valor da ONU para o mesmo indicador
 * @param tolerance - Tolerância percentual (default: 10%)
 */
export function compareWithUNBenchmark(
  localValue: number,
  unValue: number,
  tolerance: number = 10
): {
  matches: boolean;
  difference: number;
  differencePercent: number;
  recommendation: string;
} {
  const difference = Math.abs(localValue - unValue);
  const differencePercent = (difference / unValue) * 100;
  const matches = differencePercent <= tolerance;

  let recommendation = '';
  if (matches) {
    recommendation = 'Valores dentro da tolerância. Dados consistentes com benchmarks da ONU.';
  } else if (localValue > unValue) {
    recommendation = `Valor local ${differencePercent.toFixed(1)}% acima do benchmark ONU. Verificar metodologia de cálculo.`;
  } else {
    recommendation = `Valor local ${differencePercent.toFixed(1)}% abaixo do benchmark ONU. Oportunidade de melhoria.`;
  }

  return {
    matches,
    difference,
    differencePercent,
    recommendation,
  };
}

/**
 * Validar cálculo de emissões GHG contra dados da ONU
 * @param localEmissions - Emissões calculadas localmente (tCO₂e)
 * @param unEmissions - Emissões reportadas pela ONU (tCO₂e)
 */
export function validateGHGCalculation(
  localEmissions: number,
  unEmissions: number
): {
  isValid: boolean;
  confidence: 'alta' | 'média' | 'baixa';
  notes: string;
} {
  const { matches, differencePercent } = compareWithUNBenchmark(
    localEmissions,
    unEmissions,
    15 // Tolerância maior para emissões GHG
  );

  let confidence: 'alta' | 'média' | 'baixa';
  let notes: string;

  if (differencePercent <= 5) {
    confidence = 'alta';
    notes = 'Cálculo GHG validado com alta confiança (diferença ≤5%).';
  } else if (differencePercent <= 15) {
    confidence = 'média';
    notes = `Cálculo GHG validado com confiança média (diferença ${differencePercent.toFixed(1)}%).`;
  } else {
    confidence = 'baixa';
    notes = `Cálculo GHG requer revisão (diferença ${differencePercent.toFixed(1)}% vs ONU).`;
  }

  return {
    isValid: matches,
    confidence,
    notes,
  };
}

// ============================================================================
// CACHE (para evitar requisições repetidas)
// ============================================================================

const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 horas
const cache: Record<string, { data: any; timestamp: number }> = {};

/**
 * Buscar dados com cache
 */
export async function getSDGDataWithCache(
  indicatorCode: string,
  countryCode: string = 'BRA'
): Promise<SDGDataPoint[]> {
  const cacheKey = `${indicatorCode}-${countryCode}`;
  const cached = cache[cacheKey];

  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }

  const data = await getSDGData(indicatorCode, countryCode);
  cache[cacheKey] = { data, timestamp: Date.now() };
  return data;
}

/**
 * Limpar cache
 */
export function clearSDGCache(): void {
  Object.keys(cache).forEach(key => delete cache[key]);
}

// ============================================================================
// EXPORTS
// ============================================================================

export const unSDGService = {
  getSDGGoals,
  getSDGIndicators,
  getSDGData,
  getMultipleSDGData,
  getBrazilEducationData,
  getBrazilESGData,
  compareWithUNBenchmark,
  validateGHGCalculation,
  getSDGDataWithCache,
  clearSDGCache,
  EDUCATION_INDICATORS,
  ESG_INDICATORS,
};
