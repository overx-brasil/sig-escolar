// Investment Potential Calculations — FUNDEB, PNAE, PDDE, VAAR, PNATE

export interface InvestmentConfig {
  vaaf_min: number;
  vaat_min: number;
  factor_creche_integral: number;
  factor_creche_parcial: number;
  factor_pre_escola_integral: number;
  factor_pre_escola_parcial: number;
  factor_fund_iniciais_integral: number;
  factor_fund_iniciais_parcial: number;
  factor_fund_finais_integral: number;
  factor_fund_finais_parcial: number;
  factor_eja: number;
  factor_educacao_especial: number;
  factor_aee_dupla: number;
  multiplier_indigena_quilombola: number;
  multiplier_rural: number;
  multiplier_ept: number;
  pnae_fundamental: number;
  pnae_pre_escola: number;
  pnae_creche: number;
  pnae_indigena_quilombola: number;
  pnae_integral: number;
  pnae_eja: number;
  pnae_aee: number;
  pnae_dias_letivos: number;
  vaar_estimated_total: number;
  pdde_basico_per_student: number;
  pdde_equidade_srm: number;
  pdde_equidade_campo: number;
  contract_cost: number;
}

export interface FundebCategory {
  label: string;
  count: number;
  factor: number;
  valuePerStudent: number;
  subtotal: number;
  optimizedCount: number;
  optimizedSubtotal: number;
  gap: number;
}

export interface GapItem {
  id: string;
  source: string;
  title: string;
  description: string;
  count: number;
  lossPerStudent: number;
  totalLoss: number;
  howToResolve: string;
  actionLabel: string;
  actionUrl: string;
  legalRef: string;
}

export interface VaarCondition {
  id: string;
  label: string;
  status: "cumprida" | "parcial" | "pendente";
  detail: string;
}

export interface PnaeCategory {
  label: string;
  count: number;
  valuePerDay: number;
  daysPerYear: number;
  subtotal: number;
}

export interface PddeProgram {
  key: string;
  name: string;
  eligible: boolean;
  adhered: boolean;
  eligibleSchools: number;
  estimatedValue: number;
}

export interface EsgOpportunity {
  name: string;
  requirement: string;
  sigescolarProvides: string;
  estimatedValue: string;
}

export interface InvestmentResult {
  isSimulation: boolean;
  totalStudents: number;
  totalSchools: number;
  fundebCategories: FundebCategory[];
  fundebCurrent: number;
  fundebOptimized: number;
  fundebGap: number;
  gaps: GapItem[];
  vaarConditions: VaarCondition[];
  vaarPotential: number;
  pnaeCategories: PnaeCategory[];
  pnaeCurrent: number;
  pnaeOptimized: number;
  pnaeGap: number;
  pddePrograms: PddeProgram[];
  pddePotential: number;
  pnatePotential: number;
  ruralStudents: number;
  ruralPotential: number;
  esgOpportunities: EsgOpportunity[];
  totalCurrentRevenue: number;
  totalOptimizedRevenue: number;
  totalGap: number;
  contractCost: number;
  roi: number;
  paybackMonths: number;
}

const DEFAULT_CONFIG: InvestmentConfig = {
  vaaf_min: 5699.17,
  vaat_min: 8071.76,
  factor_creche_integral: 1.55,
  factor_creche_parcial: 1.00,
  factor_pre_escola_integral: 1.50,
  factor_pre_escola_parcial: 1.00,
  factor_fund_iniciais_integral: 1.50,
  factor_fund_iniciais_parcial: 1.00,
  factor_fund_finais_integral: 1.50,
  factor_fund_finais_parcial: 1.05,
  factor_eja: 0.80,
  factor_educacao_especial: 1.40,
  factor_aee_dupla: 1.40,
  multiplier_indigena_quilombola: 1.40,
  multiplier_rural: 1.15,
  multiplier_ept: 1.35,
  pnae_fundamental: 0.57,
  pnae_pre_escola: 0.82,
  pnae_creche: 1.37,
  pnae_indigena_quilombola: 0.98,
  pnae_integral: 1.57,
  pnae_eja: 0.57,
  pnae_aee: 0.82,
  pnae_dias_letivos: 200,
  vaar_estimated_total: 680000,
  pdde_basico_per_student: 25.00,
  pdde_equidade_srm: 10000.00,
  pdde_equidade_campo: 8000.00,
  contract_cost: 2058421,
};

// ---- SIMULATION DATA (Santa Quitéria-CE) ----
interface SimulationData {
  totalStudents: number;
  totalSchools: number;
  crecheIntegral: number;
  crecheParcial: number;
  preEscolaIntegral: number;
  preEscolaParcial: number;
  fundIniciaisIntegral: number;
  fundIniciaisParcial: number;
  fundFinaisIntegral: number;
  fundFinaisParcial: number;
  eja: number;
  edEspecialTotal: number;
  pcdComLaudo: number;
  pcdSemLaudo: number;
  comAee: number;
  semAee: number;
  teaTotal: number;
  ruraisIdentificados: number;
  ruraisSemZona: number;
  indigenas: number;
  quilombolas: number;
  integralSemRegistro: number;
  bolsaFamilia: number;
}

const SIMULATION: SimulationData = {
  totalStudents: 6500,
  totalSchools: 38,
  crecheIntegral: 180,
  crecheParcial: 220,
  preEscolaIntegral: 280,
  preEscolaParcial: 350,
  fundIniciaisIntegral: 450,
  fundIniciaisParcial: 2200,
  fundFinaisIntegral: 200,
  fundFinaisParcial: 1800,
  eja: 320,
  edEspecialTotal: 185,
  pcdComLaudo: 140,
  pcdSemLaudo: 45,
  comAee: 90,
  semAee: 95,
  teaTotal: 65,
  ruraisIdentificados: 1200,
  ruraisSemZona: 380,
  indigenas: 15,
  quilombolas: 8,
  integralSemRegistro: 120,
  bolsaFamilia: 3800,
};

export function getDefaultConfig(): InvestmentConfig {
  return { ...DEFAULT_CONFIG };
}

function buildFundebCategories(data: SimulationData, config: InvestmentConfig): FundebCategory[] {
  const v = config.vaaf_min;
  const cats: FundebCategory[] = [
    { label: "Creche integral", count: data.crecheIntegral, factor: config.factor_creche_integral, valuePerStudent: 0, subtotal: 0, optimizedCount: data.crecheIntegral, optimizedSubtotal: 0, gap: 0 },
    { label: "Creche parcial", count: data.crecheParcial, factor: config.factor_creche_parcial, valuePerStudent: 0, subtotal: 0, optimizedCount: data.crecheParcial, optimizedSubtotal: 0, gap: 0 },
    { label: "Pré-escola integral", count: data.preEscolaIntegral, factor: config.factor_pre_escola_integral, valuePerStudent: 0, subtotal: 0, optimizedCount: data.preEscolaIntegral, optimizedSubtotal: 0, gap: 0 },
    { label: "Pré-escola parcial", count: data.preEscolaParcial, factor: config.factor_pre_escola_parcial, valuePerStudent: 0, subtotal: 0, optimizedCount: data.preEscolaParcial, optimizedSubtotal: 0, gap: 0 },
    { label: "Fund. Iniciais integral", count: data.fundIniciaisIntegral, factor: config.factor_fund_iniciais_integral, valuePerStudent: 0, subtotal: 0, optimizedCount: data.fundIniciaisIntegral, optimizedSubtotal: 0, gap: 0 },
    { label: "Fund. Iniciais parcial", count: data.fundIniciaisParcial, factor: config.factor_fund_iniciais_parcial, valuePerStudent: 0, subtotal: 0, optimizedCount: data.fundIniciaisParcial, optimizedSubtotal: 0, gap: 0 },
    { label: "Fund. Finais integral", count: data.fundFinaisIntegral, factor: config.factor_fund_finais_integral, valuePerStudent: 0, subtotal: 0, optimizedCount: data.fundFinaisIntegral, optimizedSubtotal: 0, gap: 0 },
    { label: "Fund. Finais parcial", count: data.fundFinaisParcial, factor: config.factor_fund_finais_parcial, valuePerStudent: 0, subtotal: 0, optimizedCount: data.fundFinaisParcial, optimizedSubtotal: 0, gap: 0 },
    { label: "Educação Especial", count: data.pcdComLaudo, factor: config.factor_educacao_especial, valuePerStudent: 0, subtotal: 0, optimizedCount: data.edEspecialTotal, optimizedSubtotal: 0, gap: 0 },
    { label: "AEE dupla matrícula", count: data.comAee, factor: config.factor_aee_dupla, valuePerStudent: 0, subtotal: 0, optimizedCount: data.comAee + data.semAee, optimizedSubtotal: 0, gap: 0 },
    { label: "EJA", count: data.eja, factor: config.factor_eja, valuePerStudent: 0, subtotal: 0, optimizedCount: data.eja, optimizedSubtotal: 0, gap: 0 },
  ];

  for (const c of cats) {
    c.valuePerStudent = Math.round(v * c.factor * 100) / 100;
    c.subtotal = Math.round(c.count * c.valuePerStudent * 100) / 100;
    c.optimizedSubtotal = Math.round(c.optimizedCount * c.valuePerStudent * 100) / 100;
    c.gap = Math.round((c.optimizedSubtotal - c.subtotal) * 100) / 100;
  }

  return cats;
}

function buildGaps(data: SimulationData, config: InvestmentConfig): GapItem[] {
  const v = config.vaaf_min;
  const gaps: GapItem[] = [];

  if (data.pcdSemLaudo > 0) {
    const loss = v * (config.factor_educacao_especial - 1);
    gaps.push({
      id: "pcd_sem_laudo",
      source: "FUNDEB",
      title: "PcD sem laudo",
      description: `${data.pcdSemLaudo} alunos com deficiência registrada mas sem laudo médico cadastrado`,
      count: data.pcdSemLaudo,
      lossPerStudent: Math.round(loss),
      totalLoss: Math.round(data.pcdSemLaudo * loss),
      howToResolve: "1. Acesse Alunos > Filtrar por PcD\n2. Verifique quais alunos não possuem laudo\n3. Solicite o laudo à família\n4. Cadastre o CID e o laudo no sistema\n5. O fator 1,40 será aplicado automaticamente no censo",
      actionLabel: "Ir para Gestão de Alunos",
      actionUrl: "/alunos",
      legalRef: "Lei 14.113/2020, Art. 7º — Fatores de ponderação FUNDEB",
    });
  }

  if (data.semAee > 0) {
    const loss = v * config.factor_aee_dupla;
    gaps.push({
      id: "aee_sem_dupla",
      source: "FUNDEB",
      title: "AEE sem dupla matrícula",
      description: `${data.semAee} alunos elegíveis para AEE mas sem registro de atendimento`,
      count: data.semAee,
      lossPerStudent: Math.round(loss),
      totalLoss: Math.round(data.semAee * loss),
      howToResolve: "1. Acesse Educação Inclusiva > AEE\n2. Cadastre os atendimentos para cada aluno PcD\n3. Garanta que o aluno esteja tanto na turma regular quanto no AEE\n4. A dupla matrícula gera receita adicional no FUNDEB",
      actionLabel: "Ir para Educação Inclusiva",
      actionUrl: "/inclusao",
      legalRef: "Decreto 7.611/2011 — Dupla matrícula AEE no FUNDEB",
    });
  }

  if (data.ruraisSemZona > 0) {
    const loss = v * (config.multiplier_rural - 1);
    gaps.push({
      id: "rurais_sem_zona",
      source: "FUNDEB",
      title: "Rurais não identificados",
      description: `${data.ruraisSemZona} alunos com campo "zona" não preenchido que podem ser rurais`,
      count: data.ruraisSemZona,
      lossPerStudent: Math.round(loss),
      totalLoss: Math.round(data.ruraisSemZona * loss),
      howToResolve: "1. Acesse Alunos > Filtrar por zona vazia\n2. Verifique o endereço de cada aluno\n3. Atualize o campo 'Zona' para 'Rural' quando aplicável\n4. O multiplicador 1,15 será aplicado no cálculo",
      actionLabel: "Ir para Gestão de Alunos",
      actionUrl: "/alunos",
      legalRef: "Lei 14.113/2020, Art. 7º, §2º — Multiplicador rural",
    });
  }

  if (data.integralSemRegistro > 0) {
    const loss = v * 0.50;
    gaps.push({
      id: "integral_sem_registro",
      source: "FUNDEB",
      title: "Tempo integral sem registro",
      description: `${data.integralSemRegistro} alunos com ≥7h de permanência mas sem registro de tempo integral`,
      count: data.integralSemRegistro,
      lossPerStudent: Math.round(loss),
      totalLoss: Math.round(data.integralSemRegistro * loss),
      howToResolve: "1. Acesse Turmas > filtrar por carga horária ≥ 7h\n2. Verifique se os alunos dessas turmas estão marcados como 'Integral'\n3. Atualize o campo 'Tempo Integral' no cadastro\n4. O fator 1,50 será aplicado no lugar do fator parcial",
      actionLabel: "Ir para Turmas",
      actionUrl: "/turmas",
      legalRef: "Portaria Interministerial MEC/MF 14/2025 — Fatores integral",
    });
  }

  if (data.indigenas + data.quilombolas > 0) {
    const count = data.indigenas + data.quilombolas;
    const loss = v * (config.multiplier_indigena_quilombola - 1);
    gaps.push({
      id: "indigena_quilombola",
      source: "FUNDEB",
      title: "Indígenas/Quilombolas sem registro",
      description: `${count} alunos indígenas ou quilombolas podem estar sem registro correto no censo`,
      count,
      lossPerStudent: Math.round(loss),
      totalLoss: Math.round(count * loss),
      howToResolve: "1. Acesse Alunos > Filtrar por autodeclaração\n2. Verifique se indígenas e quilombolas estão corretamente identificados\n3. Atualize os campos de cor/raça e comunidade\n4. O multiplicador 1,40 será aplicado no cálculo",
      actionLabel: "Ir para Gestão de Alunos",
      actionUrl: "/alunos",
      legalRef: "Lei 14.113/2020, Art. 7º — Multiplicador indígena/quilombola",
    });
  }

  return gaps;
}

function buildPnaeCategories(data: SimulationData, config: InvestmentConfig): PnaeCategory[] {
  const d = config.pnae_dias_letivos;
  return [
    { label: "Fundamental/Médio", count: data.fundIniciaisParcial + data.fundFinaisParcial, valuePerDay: config.pnae_fundamental, daysPerYear: d, subtotal: 0 },
    { label: "Pré-escola", count: data.preEscolaIntegral + data.preEscolaParcial, valuePerDay: config.pnae_pre_escola, daysPerYear: d, subtotal: 0 },
    { label: "Creche", count: data.crecheIntegral + data.crecheParcial, valuePerDay: config.pnae_creche, daysPerYear: d, subtotal: 0 },
    { label: "Integral (≥7h)", count: data.fundIniciaisIntegral + data.fundFinaisIntegral + data.preEscolaIntegral + data.crecheIntegral, valuePerDay: config.pnae_integral, daysPerYear: d, subtotal: 0 },
    { label: "Indígena/Quilombola", count: data.indigenas + data.quilombolas, valuePerDay: config.pnae_indigena_quilombola, daysPerYear: d, subtotal: 0 },
    { label: "AEE (adicional)", count: data.comAee, valuePerDay: config.pnae_aee, daysPerYear: d, subtotal: 0 },
    { label: "EJA", count: data.eja, valuePerDay: config.pnae_eja, daysPerYear: d, subtotal: 0 },
  ].map(c => ({ ...c, subtotal: Math.round(c.count * c.valuePerDay * c.daysPerYear * 100) / 100 }));
}

function buildVaarConditions(): VaarCondition[] {
  return [
    { id: "v1", label: "I. Seleção de gestores por mérito", status: "cumprida", detail: "Processo seletivo documentado" },
    { id: "v2", label: "II. 80% participação SAEB", status: "pendente", detail: "73% — faltam 47 alunos para meta" },
    { id: "v3", label: "III. Redução de desigualdades", status: "parcial", detail: "Em avaliação — dados por raça/NSE" },
    { id: "v4", label: "IV. Currículo BNCC + Computação", status: "cumprida", detail: "Currículo implementado no SigEscolar" },
    { id: "v5", label: "V. Gestão orçamentária (SIOPE)", status: "pendente", detail: "SIOPE com pendência de envio" },
  ];
}

function buildPddePrograms(data: SimulationData): PddeProgram[] {
  return [
    { key: "pdde_basico", name: "PDDE Básico", eligible: true, adhered: true, eligibleSchools: data.totalSchools, estimatedValue: data.totalStudents * 25 },
    { key: "pdde_equidade_srm", name: "PDDE Equidade — SRM", eligible: data.edEspecialTotal > 0, adhered: false, eligibleSchools: Math.ceil(data.totalSchools * 0.4), estimatedValue: Math.ceil(data.totalSchools * 0.4) * 10000 },
    { key: "pdde_equidade_campo", name: "PDDE Equidade — Campo", eligible: data.ruraisIdentificados > 0, adhered: false, eligibleSchools: Math.ceil(data.totalSchools * 0.3), estimatedValue: Math.ceil(data.totalSchools * 0.3) * 8000 },
    { key: "pdde_equidade_diversidade", name: "PDDE Equidade — Diversidade", eligible: data.indigenas + data.quilombolas > 0, adhered: false, eligibleSchools: Math.ceil(data.totalSchools * 0.1), estimatedValue: Math.ceil(data.totalSchools * 0.1) * 8000 },
  ];
}

function buildEsgOpportunities(): EsgOpportunity[] {
  return [
    { name: "Selo ESG Educacional", requirement: "Score ESG ≥ 50", sigescolarProvides: "Módulo ESG completo", estimatedValue: "Notoriedade + captação" },
    { name: "ICMS Ecológico", requirement: "Práticas sustentáveis documentadas", sigescolarProvides: "Inventário de carbono", estimatedValue: "Até R$ 200.000/ano" },
    { name: "Selo UNICEF", requirement: "Indicadores de proteção à infância", sigescolarProvides: "Inclusão + busca ativa", estimatedValue: "Notoriedade" },
    { name: "Green Bonds municipais", requirement: "Relatório ESG auditável", sigescolarProvides: "Relatórios com gráficos", estimatedValue: "Financiamento" },
    { name: "Créditos de carbono", requirement: "MRV documentado", sigescolarProvides: "12 fatores científicos", estimatedValue: "Em desenvolvimento" },
  ];
}

export function calculateFromSimulation(config?: InvestmentConfig): InvestmentResult {
  const cfg = config || DEFAULT_CONFIG;
  const data = SIMULATION;

  const fundebCategories = buildFundebCategories(data, cfg);
  const fundebCurrent = fundebCategories.reduce((s, c) => s + c.subtotal, 0);
  const fundebOptimized = fundebCategories.reduce((s, c) => s + c.optimizedSubtotal, 0);

  const gaps = buildGaps(data, cfg);
  const fundebGapFromGaps = gaps.filter(g => g.source === "FUNDEB").reduce((s, g) => s + g.totalLoss, 0);

  const pnaeCategories = buildPnaeCategories(data, cfg);
  const pnaeCurrent = pnaeCategories.reduce((s, c) => s + c.subtotal, 0);
  const pnaeGap = Math.round(data.integralSemRegistro * 1.00 * cfg.pnae_dias_letivos);
  const pnaeOptimized = pnaeCurrent + pnaeGap;

  const vaarConditions = buildVaarConditions();
  const vaarPotential = cfg.vaar_estimated_total;

  const pddePrograms = buildPddePrograms(data);
  const pddePotential = pddePrograms.filter(p => p.eligible && !p.adhered).reduce((s, p) => s + p.estimatedValue, 0);

  const pnatePotential = Math.round(data.ruraisSemZona * 120);

  const totalCurrentRevenue = fundebCurrent + pnaeCurrent + pddePrograms.filter(p => p.adhered).reduce((s, p) => s + p.estimatedValue, 0);
  const totalGap = fundebGapFromGaps + pnaeGap + vaarPotential + pddePotential + pnatePotential;
  const totalOptimizedRevenue = totalCurrentRevenue + totalGap;

  const roi = Math.round((totalGap / cfg.contract_cost) * 100);
  const paybackMonths = Math.round((cfg.contract_cost / (totalGap / 12)) * 10) / 10;

  return {
    isSimulation: true,
    totalStudents: data.totalStudents,
    totalSchools: data.totalSchools,
    fundebCategories,
    fundebCurrent,
    fundebOptimized: fundebOptimized + fundebGapFromGaps,
    fundebGap: (fundebOptimized - fundebCurrent) + fundebGapFromGaps,
    gaps,
    vaarConditions,
    vaarPotential,
    pnaeCategories,
    pnaeCurrent,
    pnaeOptimized,
    pnaeGap,
    pddePrograms,
    pddePotential,
    pnatePotential,
    ruralStudents: data.ruraisIdentificados,
    ruralPotential: data.ruraisSemZona,
    esgOpportunities: buildEsgOpportunities(),
    totalCurrentRevenue,
    totalOptimizedRevenue,
    totalGap,
    contractCost: cfg.contract_cost,
    roi,
    paybackMonths,
  };
}

export function calculateFromRealData(
  students: any[],
  schools: any[],
  enrollments: any[],
  config: InvestmentConfig
): InvestmentResult {
  // Build SimulationData from real data
  const activeStudents = students.filter(s => s.is_active !== false);

  const data: SimulationData = {
    totalStudents: activeStudents.length,
    totalSchools: schools.length,
    crecheIntegral: activeStudents.filter(s => s.education_level === "Creche" && s.is_full_time).length,
    crecheParcial: activeStudents.filter(s => s.education_level === "Creche" && !s.is_full_time).length,
    preEscolaIntegral: activeStudents.filter(s => (s.education_level || "").includes("Pré-escola") && s.is_full_time).length,
    preEscolaParcial: activeStudents.filter(s => (s.education_level || "").includes("Pré-escola") && !s.is_full_time).length,
    fundIniciaisIntegral: activeStudents.filter(s => s.education_level === "Fund. 1" && s.is_full_time).length,
    fundIniciaisParcial: activeStudents.filter(s => s.education_level === "Fund. 1" && !s.is_full_time).length,
    fundFinaisIntegral: activeStudents.filter(s => s.education_level === "Fund. 2" && s.is_full_time).length,
    fundFinaisParcial: activeStudents.filter(s => s.education_level === "Fund. 2" && !s.is_full_time).length,
    eja: activeStudents.filter(s => (s.education_level || "").toLowerCase().includes("eja")).length,
    edEspecialTotal: activeStudents.filter(s => s.has_disability).length,
    pcdComLaudo: activeStudents.filter(s => s.has_disability && s.disability_cid).length,
    pcdSemLaudo: activeStudents.filter(s => s.has_disability && !s.disability_cid).length,
    comAee: activeStudents.filter(s => s.has_aee).length,
    semAee: activeStudents.filter(s => s.has_disability && !s.has_aee).length,
    teaTotal: activeStudents.filter(s => s.def_tea).length,
    ruraisIdentificados: activeStudents.filter(s => s.zone === "Rural").length,
    ruraisSemZona: activeStudents.filter(s => !s.zone).length,
    indigenas: activeStudents.filter(s => s.is_indigenous).length,
    quilombolas: activeStudents.filter(s => s.is_quilombola).length,
    integralSemRegistro: 0, // hard to detect without hours_per_day
    bolsaFamilia: activeStudents.filter(s => s.receives_bolsa_familia).length,
  };

  const fundebCategories = buildFundebCategories(data, config);
  const fundebCurrent = fundebCategories.reduce((s, c) => s + c.subtotal, 0);
  const fundebOptimized = fundebCategories.reduce((s, c) => s + c.optimizedSubtotal, 0);

  const gaps = buildGaps(data, config);
  const fundebGapFromGaps = gaps.filter(g => g.source === "FUNDEB").reduce((s, g) => s + g.totalLoss, 0);

  const pnaeCategories = buildPnaeCategories(data, config);
  const pnaeCurrent = pnaeCategories.reduce((s, c) => s + c.subtotal, 0);
  const pnaeGap = Math.round(data.integralSemRegistro * 1.00 * config.pnae_dias_letivos);

  const vaarConditions = buildVaarConditions();
  const pddePrograms = buildPddePrograms(data);
  const pddePotential = pddePrograms.filter(p => p.eligible && !p.adhered).reduce((s, p) => s + p.estimatedValue, 0);
  const pnatePotential = Math.round(data.ruraisSemZona * 120);

  const totalCurrentRevenue = fundebCurrent + pnaeCurrent + pddePrograms.filter(p => p.adhered).reduce((s, p) => s + p.estimatedValue, 0);
  const totalGap = fundebGapFromGaps + pnaeGap + config.vaar_estimated_total + pddePotential + pnatePotential;
  const totalOptimizedRevenue = totalCurrentRevenue + totalGap;

  const roi = config.contract_cost > 0 ? Math.round((totalGap / config.contract_cost) * 100) : 0;
  const paybackMonths = totalGap > 0 ? Math.round((config.contract_cost / (totalGap / 12)) * 10) / 10 : 0;

  return {
    isSimulation: false,
    totalStudents: data.totalStudents,
    totalSchools: data.totalSchools,
    fundebCategories,
    fundebCurrent,
    fundebOptimized: fundebOptimized + fundebGapFromGaps,
    fundebGap: (fundebOptimized - fundebCurrent) + fundebGapFromGaps,
    gaps,
    vaarConditions,
    vaarPotential: config.vaar_estimated_total,
    pnaeCategories,
    pnaeCurrent,
    pnaeOptimized: pnaeCurrent + pnaeGap,
    pnaeGap,
    pddePrograms,
    pddePotential,
    pnatePotential,
    ruralStudents: data.ruraisIdentificados,
    ruralPotential: data.ruraisSemZona,
    esgOpportunities: buildEsgOpportunities(),
    totalCurrentRevenue,
    totalOptimizedRevenue,
    totalGap,
    contractCost: config.contract_cost,
    roi,
    paybackMonths,
  };
}

export function formatCurrency(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatCurrencyShort(value: number): string {
  if (value >= 1_000_000) return `R$ ${(value / 1_000_000).toFixed(1).replace(".", ",")} mi`;
  if (value >= 1_000) return `R$ ${(value / 1_000).toFixed(0)} mil`;
  return formatCurrency(value);
}
