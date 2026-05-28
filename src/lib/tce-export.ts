import { format } from "date-fns";
import { exportToCsv } from "./exportCsv";

/**
 * Utilitário de Exportação para o Tribunal de Contas (TCE)
 * Padronizado conforme requisitos de auditoria externa (Gap #13)
 */

export interface TCERecord {
  data: string;
  elemento: string;
  projeto_atividade: string;
  fornecedor: string;
  documento: string;
  valor: number;
  status: string;
}

export const tceExportService = {
  /**
   * Exporta despesas no formato padronizado para o PAD/SIM do TCE
   */
  exportExpenses(expenses: any[], year: number) {
    const headers = [
      "DATA_LANCAMENTO",
      "ELEMENTO_DESPESA",
      "PROJETO_ATIVIDADE",
      "FORNECEDOR_NOME",
      "NUMERO_DOCUMENTO",
      "VALOR_BRUTO",
      "SITUACAO_CONTABIL"
    ];

    const rows = expenses.map(e => [
      format(new Date(e.date), "dd/MM/yyyy"),
      e.category || "3.3.90.30 - Material de Consumo",
      e.budget_programs?.name || "Geral",
      e.supplier || "NÃO IDENTIFICADO",
      e.invoice_number || "S/N",
      e.amount.toString().replace(".", ","),
      e.status === "pago" ? "LIQUIDADO/PAGO" : "EMPENHADO"
    ]);

    exportToCsv(`TCE_EXPORT_DESPESAS_${year}_${format(new Date(), "yyyyMMdd")}.csv`, headers, rows);
  },

  /**
   * Gera Sumário de Execução Orçamentária por Programa (Layout TCE)
   */
  exportBudgetSummary(programs: any[], year: number) {
    const headers = [
      "COD_PROGRAMA",
      "NOME_PROGRAMA",
      "DOTACAO_INICIAL",
      "CREDITOS_ADICIONAIS",
      "DOTACAO_ATUALIZADA",
      "EMPENHADO",
      "LIQUIDADO",
      "PAGO",
      "SALDO_DISPONIVEL"
    ];

    const rows = programs.map(p => [
      p.id.slice(0, 8),
      p.name,
      p.total_budget.toString().replace(".", ","),
      "0,00",
      p.total_budget.toString().replace(".", ","),
      p.executed_amount.toString().replace(".", ","),
      p.executed_amount.toString().replace(".", ","),
      p.executed_amount.toString().replace(".", ","),
      (p.total_budget - p.executed_amount).toString().replace(".", ",")
    ]);

    exportToCsv(`TCE_EXPORT_ORCAMENTO_${year}_${format(new Date(), "yyyyMMdd")}.csv`, headers, rows);
  }
};
