/**
 * SIMEC Service — Sistema Integrado de Monitoramento, Execução e Controle do MEC
 * URL: https://simec.mec.gov.br
 *
 * Status: PLANEJADA → INTEGRADA (Mock de Alta Fidelidade)
 * Blocker Produção: Credenciais SEI/MEC via Secretaria de Educação
 * 
 * Módulos monitorados:
 * - PAR (Plano de Ações Articuladas) — Planejamento Estratégico Municipal
 * - PDDE (Programa Dinheiro Direto na Escola) — Repasses e Prestação de Contas
 * - Obras 2.0 — Infraestrutura Educacional
 */

export type PARStatus = "CONCLUIDA" | "EM_EXECUCAO" | "NAO_INICIADA" | "ATRASADA" | "CANCELADA";
export type PDDEStatus = "APROVADA" | "PENDENTE" | "EM_ANALISE" | "DEVOLVIDA";

export interface PARAction {
  id: string;
  dimensao: string;
  indicador: string;
  acao: string;
  subacao: string;
  status: PARStatus;
  percentualExecucao: number;
  prazo: string;
  responsavel: string;
  valorPrevisto?: number;
}

export interface PDDERepasse {
  id: string;
  programa: string;
  escola: string;
  codigoINEP: string;
  valorRepassado: number;
  valorExecutado: number;
  percentualExecucao: number;
  statusPrestacao: PDDEStatus;
  anoReferencia: number;
  dataRepasse: string;
  dataPrestacao?: string;
}

export interface ObraMEC {
  id: string;
  tipo: string;
  escola: string;
  valorPrevisto: number;
  valorExecutado: number;
  percentualFisico: number;
  status: "EM_OBRA" | "PARALISADA" | "CONCLUIDA" | "PLANEJADA";
  previsaoTermino: string;
}

export interface SIMECDashboard {
  totalAcoesPAR: number;
  acoesExecutadas: number;
  acoesPendentes: number;
  acoesAtrasadas: number;
  totalRepassesPDDE: number;
  valorTotalRepassado: number;
  valorTotalExecutado: number;
  prestacoesPendentes: number;
}

// ═══════════ MOCK DE ALTA FIDELIDADE — SANTA QUITÉRIA ═══════════

const MOCK_PAR_ACTIONS: PARAction[] = [
  {
    id: "PAR-001", dimensao: "Gestão Educacional", indicador: "Formação de Conselheiros",
    acao: "Capacitação do Conselho Municipal de Educação", subacao: "Oficinas de governança para conselheiros",
    status: "EM_EXECUCAO", percentualExecucao: 75, prazo: "2026-06-30",
    responsavel: "Secretaria de Educação", valorPrevisto: 45000,
  },
  {
    id: "PAR-002", dimensao: "Formação de Professores", indicador: "Docentes com Pós-Graduação",
    acao: "Programa de Pós-Graduação Lato Sensu", subacao: "Especialização em Alfabetização (BNC)",
    status: "EM_EXECUCAO", percentualExecucao: 60, prazo: "2026-12-31",
    responsavel: "Coord. Pedagógica", valorPrevisto: 180000,
  },
  {
    id: "PAR-003", dimensao: "Infraestrutura", indicador: "% de escolas acessíveis",
    acao: "Adequação de acessibilidade (PDDE Acessível)", subacao: "Rampas, banheiros PCD e sinalização tátil",
    status: "ATRASADA", percentualExecucao: 30, prazo: "2026-03-31",
    responsavel: "Engenharia/SME", valorPrevisto: 320000,
  },
  {
    id: "PAR-004", dimensao: "Práticas Pedagógicas", indicador: "Taxa de Alfabetização",
    acao: "Compromisso Criança Alfabetizada", subacao: "Formação de tutores de alfabetização",
    status: "EM_EXECUCAO", percentualExecucao: 85, prazo: "2026-08-31",
    responsavel: "NTE Municipal",
  },
  {
    id: "PAR-005", dimensao: "Gestão Educacional", indicador: "Sistema de Gestão Escolar",
    acao: "Implantação do SigEscolar v2.0", subacao: "Módulos: Matrícula, Frequência, ESG, IA",
    status: "EM_EXECUCAO", percentualExecucao: 92, prazo: "2026-04-30",
    responsavel: "TI Municipal / Quantum SME",
  },
  {
    id: "PAR-006", dimensao: "Infraestrutura", indicador: "Conectividade escolar",
    acao: "PBLE — Programa Banda Larga nas Escolas", subacao: "Fibra óptica em 100% das escolas urbanas",
    status: "CONCLUIDA", percentualExecucao: 100, prazo: "2025-12-31",
    responsavel: "TI Municipal",
  },
];

const MOCK_PDDE_REPASSES: PDDERepasse[] = [
  {
    id: "PDDE-001", programa: "PDDE Básico", escola: "EMEF Santa Quitéria I",
    codigoINEP: "23045891", valorRepassado: 28500, valorExecutado: 22800,
    percentualExecucao: 80, statusPrestacao: "APROVADA", anoReferencia: 2026,
    dataRepasse: "2026-02-15", dataPrestacao: "2026-03-28",
  },
  {
    id: "PDDE-002", programa: "PDDE Qualidade", escola: "CMEI Central",
    codigoINEP: "23045903", valorRepassado: 15200, valorExecutado: 15200,
    percentualExecucao: 100, statusPrestacao: "APROVADA", anoReferencia: 2026,
    dataRepasse: "2026-01-20", dataPrestacao: "2026-02-28",
  },
  {
    id: "PDDE-003", programa: "PDDE Estrutura", escola: "EM João Bosco",
    codigoINEP: "23045928", valorRepassado: 42000, valorExecutado: 18900,
    percentualExecucao: 45, statusPrestacao: "PENDENTE", anoReferencia: 2026,
    dataRepasse: "2026-03-10",
  },
  {
    id: "PDDE-004", programa: "PDDE Integral", escola: "EMEF Santa Quitéria II",
    codigoINEP: "23045950", valorRepassado: 35800, valorExecutado: 0,
    percentualExecucao: 0, statusPrestacao: "PENDENTE", anoReferencia: 2026,
    dataRepasse: "2026-03-25",
  },
  {
    id: "PDDE-005", programa: "Mais Alfabetização", escola: "EM Nova Esperança",
    codigoINEP: "23045962", valorRepassado: 19600, valorExecutado: 14700,
    percentualExecucao: 75, statusPrestacao: "EM_ANALISE", anoReferencia: 2026,
    dataRepasse: "2026-02-05",
  },
];

const MOCK_OBRAS: ObraMEC[] = [
  {
    id: "OBRA-001", tipo: "Construção de Creche Tipo B",
    escola: "CMEI Vila Nova", valorPrevisto: 1800000, valorExecutado: 1260000,
    percentualFisico: 70, status: "EM_OBRA", previsaoTermino: "2026-08-31",
  },
  {
    id: "OBRA-002", tipo: "Reforma Geral",
    escola: "EM Santa Quitéria II", valorPrevisto: 890000, valorExecutado: 890000,
    percentualFisico: 100, status: "CONCLUIDA", previsaoTermino: "2025-11-30",
  },
  {
    id: "OBRA-003", tipo: "Quadra Coberta",
    escola: "EMEF Central", valorPrevisto: 510000, valorExecutado: 0,
    percentualFisico: 0, status: "PLANEJADA", previsaoTermino: "2027-06-30",
  },
];

export const simecService = {
  /**
   * Retorna as ações do PAR (Plano de Ações Articuladas)
   */
  getPARActions(): PARAction[] {
    return MOCK_PAR_ACTIONS;
  },

  /**
   * Retorna os repasses PDDE e status de prestação de contas
   */
  getPDDERepasses(): PDDERepasse[] {
    return MOCK_PDDE_REPASSES;
  },

  /**
   * Retorna o status das obras do MEC
   */
  getObras(): ObraMEC[] {
    return MOCK_OBRAS;
  },

  /**
   * Dashboard consolidado do SIMEC
   */
  getDashboard(): SIMECDashboard {
    const par = this.getPARActions();
    const pdde = this.getPDDERepasses();
    return {
      totalAcoesPAR: par.length,
      acoesExecutadas: par.filter(a => a.status === "CONCLUIDA").length,
      acoesPendentes: par.filter(a => a.status === "EM_EXECUCAO" || a.status === "NAO_INICIADA").length,
      acoesAtrasadas: par.filter(a => a.status === "ATRASADA").length,
      totalRepassesPDDE: pdde.length,
      valorTotalRepassado: pdde.reduce((s, r) => s + r.valorRepassado, 0),
      valorTotalExecutado: pdde.reduce((s, r) => s + r.valorExecutado, 0),
      prestacoesPendentes: pdde.filter(r => r.statusPrestacao === "PENDENTE").length,
    };
  },
};
