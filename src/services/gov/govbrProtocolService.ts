/**
 * Protocolo Gov.br — Processo Eletrônico Nacional (PEN)
 * URL: https://www.gov.br/gestao/pt-br/assuntos/processo-eletronico-nacional
 * Barramento: tramita.gov.br
 *
 * Status: PLANEJADA → INTEGRADA (Mock de Alta Fidelidade)
 * Blocker Produção: Adesão ao Barramento PEN via termo de adesão (Gabinete do Prefeito)
 *
 * Funcionalidades:
 * - Tramitação eletrônica de ofícios entre Secretaria e MEC/FNDE
 * - Protocolo unificado com numeração NUP (Número Único de Protocolo)
 * - Rastreamento em tempo real de processos
 */

export type ProtocolStatus = "ABERTO" | "EM_TRAMITE" | "RECEBIDO" | "ARQUIVADO" | "DEVOLVIDO";
export type ProtocolPriority = "URGENTE" | "NORMAL" | "BAIXA";
export type ProtocolCategory = "OFICIO" | "REQUERIMENTO" | "PRESTACAO_CONTAS" | "DENUNCIA" | "CONSULTA" | "ADESAO";

export interface ProtocolProcess {
  id: string;
  nup: string;                    // Número Único de Protocolo (NUP)
  assunto: string;
  categoria: ProtocolCategory;
  prioridade: ProtocolPriority;
  status: ProtocolStatus;
  remetente: string;
  destinatario: string;
  dataAbertura: string;
  dataUltimaMovimentacao: string;
  observacao?: string;
  tramitacoes: ProtocolTramitacao[];
}

export interface ProtocolTramitacao {
  data: string;
  de: string;
  para: string;
  acao: string;
  despacho?: string;
}

export interface ProtocolStats {
  totalProcessos: number;
  abertos: number;
  emTramite: number;
  recebidos: number;
  arquivados: number;
  tempoMedioRespostaDias: number;
}

// ═══════════ MOCK DE PROCESSOS ═══════════

const MOCK_PROCESSES: ProtocolProcess[] = [
  {
    id: "PROC-001",
    nup: "23000.001234/2026-15",
    assunto: "Solicitação de Recursos Adicionais PDDE — Escola em Tempo Integral",
    categoria: "REQUERIMENTO",
    prioridade: "URGENTE",
    status: "EM_TRAMITE",
    remetente: "Secretaria de Educação — Santa Quitéria/CE",
    destinatario: "FNDE — Coordenação Geral do PDDE",
    dataAbertura: "2026-03-10T08:00:00Z",
    dataUltimaMovimentacao: "2026-03-28T14:30:00Z",
    tramitacoes: [
      { data: "2026-03-10T08:00:00Z", de: "SME Santa Quitéria", para: "SEDUC-CE", acao: "Envio inicial", despacho: "Encaminhar ao FNDE após parecer técnico" },
      { data: "2026-03-18T10:15:00Z", de: "SEDUC-CE", para: "FNDE/MEC", acao: "Parecer favorável", despacho: "Processo instruído corretamente. Segue ao FNDE." },
      { data: "2026-03-28T14:30:00Z", de: "FNDE/MEC", para: "CGPD/FNDE", acao: "Em análise", despacho: "Aguardando disponibilidade orçamentária" },
    ],
  },
  {
    id: "PROC-002",
    nup: "23000.000892/2026-08",
    assunto: "Prestação de Contas PNATE 2025 — Transporte Escolar",
    categoria: "PRESTACAO_CONTAS",
    prioridade: "NORMAL",
    status: "RECEBIDO",
    remetente: "Secretaria de Educação — Santa Quitéria/CE",
    destinatario: "FNDE — Coordenação PNATE",
    dataAbertura: "2026-02-15T09:00:00Z",
    dataUltimaMovimentacao: "2026-03-05T16:00:00Z",
    tramitacoes: [
      { data: "2026-02-15T09:00:00Z", de: "SME Santa Quitéria", para: "FNDE/MEC", acao: "Envio de prestação de contas" },
      { data: "2026-03-05T16:00:00Z", de: "FNDE/MEC", para: "SME Santa Quitéria", acao: "Acusação de recebimento", despacho: "Documentação completa. Em fila de análise." },
    ],
  },
  {
    id: "PROC-003",
    nup: "23000.002105/2026-42",
    assunto: "Adesão ao Programa Escola em Tempo Integral 2026",
    categoria: "ADESAO",
    prioridade: "URGENTE",
    status: "ABERTO",
    remetente: "Secretaria de Educação — Santa Quitéria/CE",
    destinatario: "MEC — Secretaria de Educação Básica",
    dataAbertura: "2026-04-01T07:30:00Z",
    dataUltimaMovimentacao: "2026-04-01T07:30:00Z",
    tramitacoes: [
      { data: "2026-04-01T07:30:00Z", de: "SME Santa Quitéria", para: "SEDUC-CE", acao: "Envio inicial", despacho: "5 escolas indicadas para adesão ao programa" },
    ],
  },
  {
    id: "PROC-004",
    nup: "23000.000450/2025-91",
    assunto: "Ofício de Resposta — Auditoria CGU sobre FUNDEB 2024",
    categoria: "OFICIO",
    prioridade: "URGENTE",
    status: "ARQUIVADO",
    remetente: "Gabinete do Prefeito — Santa Quitéria/CE",
    destinatario: "CGU — Controladoria Regional do Ceará",
    dataAbertura: "2025-11-20T10:00:00Z",
    dataUltimaMovimentacao: "2026-01-15T11:00:00Z",
    tramitacoes: [
      { data: "2025-11-20T10:00:00Z", de: "Gabinete", para: "CGU-CE", acao: "Resposta à diligência" },
      { data: "2025-12-10T14:00:00Z", de: "CGU-CE", para: "Gabinete", acao: "Aceite de documentação" },
      { data: "2026-01-15T11:00:00Z", de: "CGU-CE", para: "Arquivo", acao: "Processo arquivado", despacho: "Sem irregularidades constatadas." },
    ],
  },
];

export const govbrProtocolService = {
  /**
   * Retorna todos os processos protocolados
   */
  getProcesses(): ProtocolProcess[] {
    return MOCK_PROCESSES;
  },

  /**
   * Busca processo por NUP
   */
  getProcessByNUP(nup: string): ProtocolProcess | undefined {
    return MOCK_PROCESSES.find(p => p.nup === nup);
  },

  /**
   * Filtra processos por status
   */
  getProcessesByStatus(status: ProtocolStatus): ProtocolProcess[] {
    return MOCK_PROCESSES.filter(p => p.status === status);
  },

  /**
   * Cria um novo processo (mock)
   */
  createProcess(assunto: string, categoria: ProtocolCategory, destinatario: string, prioridade: ProtocolPriority = "NORMAL"): ProtocolProcess {
    const process: ProtocolProcess = {
      id: `PROC-${Date.now()}`,
      nup: `23000.${String(Math.floor(Math.random() * 999999)).padStart(6, "0")}/${new Date().getFullYear()}-${String(Math.floor(Math.random() * 99)).padStart(2, "0")}`,
      assunto,
      categoria,
      prioridade,
      status: "ABERTO",
      remetente: "Secretaria de Educação — Santa Quitéria/CE",
      destinatario,
      dataAbertura: new Date().toISOString(),
      dataUltimaMovimentacao: new Date().toISOString(),
      tramitacoes: [
        { data: new Date().toISOString(), de: "SME Santa Quitéria", para: destinatario, acao: "Processo aberto" },
      ],
    };
    console.log(`[GovBR Protocol] Processo criado: ${process.nup}`);
    return process;
  },

  /**
   * Estatísticas de protocolo
   */
  getStats(): ProtocolStats {
    const procs = this.getProcesses();
    return {
      totalProcessos: procs.length,
      abertos: procs.filter(p => p.status === "ABERTO").length,
      emTramite: procs.filter(p => p.status === "EM_TRAMITE").length,
      recebidos: procs.filter(p => p.status === "RECEBIDO").length,
      arquivados: procs.filter(p => p.status === "ARQUIVADO").length,
      tempoMedioRespostaDias: 18, // Média simulada
    };
  },
};
