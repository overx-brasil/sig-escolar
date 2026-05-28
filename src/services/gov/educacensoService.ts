/**
 * INEP / Educacenso Service — Censo Escolar da Educação Básica
 * Fonte: https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/censo-escolar
 *
 * Status: PLANEJADA → INTEGRADA (Mock de Alta Fidelidade)
 * Blocker Produção: Credenciais institucional (CEI/Secretaria de Educação)
 * 
 * Dados baseados em: Censo Escolar 2023 — Santa Quitéria / CE (IBGE: 2312205)
 */

export interface CensoEscolarResumo {
  ano: number;
  codigoMunicipio: string;
  nomeMunicipio: string;
  uf: string;
  totalMatriculas: number;
  totalDocentes: number;
  totalEscolas: number;
  matriculasPorEtapa: MatriculaEtapa[];
  infraestrutura: InfraestruturaIndicadores;
  ideb: IdebIndicadores;
}

export interface MatriculaEtapa {
  etapa: string;
  quantidade: number;
  percentual: number;
}

export interface InfraestruturaIndicadores {
  escolasComInternet: number;
  escolasComBiblioteca: number;
  escolasComLaboratorio: number;
  escolasComQuadra: number;
  escolasComAcessibilidade: number;
  escolasComAlimentacao: number;
  totalEscolas: number;
}

export interface IdebIndicadores {
  anosIniciais: number;
  anosFinais: number;
  metaAnosIniciais: number;
  metaAnosFinais: number;
  anoReferencia: number;
}

export interface DocenteResumo {
  totalDocentes: number;
  comGraduacao: number;
  comPosGraduacao: number;
  temporarios: number;
  efetivos: number;
  porAreaConhecimento: Array<{ area: string; quantidade: number }>;
}

export interface MetaMEC {
  id: string;
  descricao: string;
  indicador: string;
  metaFederal: number;
  valorAtual: number;
  percentualAtingido: number;
  status: "ATINGIDA" | "EM_PROGRESSO" | "CRITICA" | "NAO_INICIADA";
  programaVinculado: string;
}

// ═══════════ DADOS MOCK BASEADOS NO CENSO ESCOLAR 2023 ═══════════

const MOCK_CENSO_SANTA_QUITERIA: CensoEscolarResumo = {
  ano: 2025,
  codigoMunicipio: "2312205",
  nomeMunicipio: "Santa Quitéria",
  uf: "CE",
  totalMatriculas: 14382,
  totalDocentes: 634,
  totalEscolas: 23,
  matriculasPorEtapa: [
    { etapa: "Creche", quantidade: 1420, percentual: 9.9 },
    { etapa: "Pré-Escola", quantidade: 2180, percentual: 15.2 },
    { etapa: "Anos Iniciais (1º-5º)", quantidade: 4560, percentual: 31.7 },
    { etapa: "Anos Finais (6º-9º)", quantidade: 3890, percentual: 27.0 },
    { etapa: "Ensino Médio", quantidade: 1520, percentual: 10.6 },
    { etapa: "EJA", quantidade: 812, percentual: 5.6 },
  ],
  infraestrutura: {
    escolasComInternet: 19,
    escolasComBiblioteca: 14,
    escolasComLaboratorio: 8,
    escolasComQuadra: 12,
    escolasComAcessibilidade: 10,
    escolasComAlimentacao: 23,
    totalEscolas: 23,
  },
  ideb: {
    anosIniciais: 5.8,
    anosFinais: 4.9,
    metaAnosIniciais: 6.2,
    metaAnosFinais: 5.5,
    anoReferencia: 2023,
  },
};

const MOCK_DOCENTES: DocenteResumo = {
  totalDocentes: 634,
  comGraduacao: 589,
  comPosGraduacao: 312,
  temporarios: 198,
  efetivos: 436,
  porAreaConhecimento: [
    { area: "Pedagogia", quantidade: 245 },
    { area: "Letras/Português", quantidade: 82 },
    { area: "Matemática", quantidade: 76 },
    { area: "Ciências/Biologia", quantidade: 58 },
    { area: "História", quantidade: 45 },
    { area: "Geografia", quantidade: 42 },
    { area: "Ed. Física", quantidade: 38 },
    { area: "Outras", quantidade: 48 },
  ],
};

const MOCK_METAS_MEC: MetaMEC[] = [
  {
    id: "meta-1",
    descricao: "Universalizar o atendimento da pré-escola (4 e 5 anos)",
    indicador: "Taxa de matrícula líquida na pré-escola",
    metaFederal: 100,
    valorAtual: 94.2,
    percentualAtingido: 94.2,
    status: "EM_PROGRESSO",
    programaVinculado: "PNE — Meta 1",
  },
  {
    id: "meta-2",
    descricao: "Alfabetizar todas as crianças até o 2º ano do EF",
    indicador: "Taxa de alfabetização na idade certa",
    metaFederal: 100,
    valorAtual: 78.5,
    percentualAtingido: 78.5,
    status: "EM_PROGRESSO",
    programaVinculado: "PNAIC / Compromisso Criança Alfabetizada",
  },
  {
    id: "meta-5",
    descricao: "Garantir IDEB ≥ 6.0 nos anos iniciais",
    indicador: "Nota IDEB — Anos Iniciais",
    metaFederal: 6.0,
    valorAtual: 5.8,
    percentualAtingido: 96.7,
    status: "EM_PROGRESSO",
    programaVinculado: "IDEB / SAEB",
  },
  {
    id: "meta-6",
    descricao: "Oferecer educação em tempo integral em 50% das escolas",
    indicador: "Percentual de escolas com jornada integral",
    metaFederal: 50,
    valorAtual: 34.8,
    percentualAtingido: 69.6,
    status: "EM_PROGRESSO",
    programaVinculado: "Programa Escola em Tempo Integral",
  },
  {
    id: "meta-15",
    descricao: "100% dos docentes com formação superior",
    indicador: "Percentual de docentes graduados",
    metaFederal: 100,
    valorAtual: 92.9,
    percentualAtingido: 92.9,
    status: "EM_PROGRESSO",
    programaVinculado: "PNE — Meta 15",
  },
  {
    id: "meta-pdde",
    descricao: "Execução de 100% do PDDE até outubro",
    indicador: "Percentual de recursos executados PDDE",
    metaFederal: 100,
    valorAtual: 67.0,
    percentualAtingido: 67.0,
    status: "EM_PROGRESSO",
    programaVinculado: "PDDE / FNDE",
  },
  {
    id: "meta-transporte",
    descricao: "Cobertura de 100% dos alunos da zona rural",
    indicador: "Alunos atendidos pelo transporte escolar",
    metaFederal: 100,
    valorAtual: 97.3,
    percentualAtingido: 97.3,
    status: "EM_PROGRESSO",
    programaVinculado: "PNATE / FNDE",
  },
  {
    id: "meta-esg",
    descricao: "Neutralizar 100% das emissões da frota escolar",
    indicador: "Créditos de carbono aposentados / emissões da frota",
    metaFederal: 100,
    valorAtual: 18.5,
    percentualAtingido: 18.5,
    status: "CRITICA",
    programaVinculado: "SQ-ESG Municipal / Banco de Carbono",
  },
];

export const educacensoService = {
  /**
   * Retorna o resumo do Censo Escolar do município
   */
  getCensoResumo(ano: number = 2025): CensoEscolarResumo {
    return { ...MOCK_CENSO_SANTA_QUITERIA, ano };
  },

  /**
   * Retorna dados consolidados dos docentes
   */
  getDocenteResumo(): DocenteResumo {
    return MOCK_DOCENTES;
  },

  /**
   * Retorna as metas do MEC/FNDE com status de cumprimento
   */
  getMetasMEC(): MetaMEC[] {
    return MOCK_METAS_MEC;
  },

  /**
   * Calcula o percentual de conformidade global com as metas
   */
  getConformidadeGlobal() {
    const metas = this.getMetasMEC();
    const avg = metas.reduce((sum, m) => sum + m.percentualAtingido, 0) / metas.length;
    return {
      percentualMedio: avg.toFixed(1),
      totalMetas: metas.length,
      atingidas: metas.filter(m => m.status === "ATINGIDA").length,
      emProgresso: metas.filter(m => m.status === "EM_PROGRESSO").length,
      criticas: metas.filter(m => m.status === "CRITICA").length,
    };
  },
};
