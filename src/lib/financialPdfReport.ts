import { 
  buildReport, 
  finalizeReport, 
  addSection, 
  addTable, 
  addSummaryCards, 
  drawPieChart, 
  drawHorizontalBarChart,
  checkPageBreak,
  COLORS 
} from "./pdfReportGenerator";

interface FinancialReportData {
  year: number;
  programs: any[];
  expenses: any[];
  totalBudget: number;
  totalExecuted: number;
  totalBalance: number;
  executionPct: number;
  municipio?: string;
}

export function generateExecutiveFinancialReport(data: FinancialReportData) {
  const { doc, y: startY, pageWidth, margin } = buildReport({
    title: "Relatório Executivo de Gestão Financeira",
    subtitle: `Exercício Orçamentário ${data.year}`,
    filename: `Relatorio_Financeiro_${data.year}.pdf`,
    municipio: data.municipio
  });

  let y = startY;

  // 1. Resumo Executivo
  y = addSection(doc, "1. Resumo Executivo", y);
  y = addSummaryCards(doc, [
    { label: "Orçamento Total", value: formatCurrency(data.totalBudget) },
    { label: "Total Executado", value: formatCurrency(data.totalExecuted) },
    { label: "Saldo Disponível", value: formatCurrency(data.totalBalance), highlight: data.totalBalance < 0 },
    { label: "Execução (%)", value: `${data.executionPct.toFixed(1)}%` }
  ], margin, y, pageWidth - margin * 2);

  y += 5;

  // 2. Gráficos de Distribuição
  y = addSection(doc, "2. Análise de Distribuição", y);
  
  // Status Distribution (Pie)
  const statusTotals: Record<string, number> = { Pendente: 0, Empenhado: 0, Liquidado: 0, Pago: 0 };
  data.expenses.forEach(e => { if (statusTotals[e.status] !== undefined) statusTotals[e.status] += Number(e.amount); });
  
  const pieSlices = [
    { label: "Pendente", value: statusTotals.Pendente, color: "#f59e0b" },
    { label: "Empenhado", value: statusTotals.Empenhado, color: "#4f46e5" },
    { label: "Liquidado", value: statusTotals.Liquidado, color: "#9333ea" },
    { label: "Pago", value: statusTotals.Pago, color: "#10b981" },
  ].filter(s => s.value > 0);

  const chartY = y + 25;
  drawPieChart(doc, pieSlices, margin + 40, chartY, 20, "Distribuição por Status");

  // Program Distribution (Bar)
  const barData = data.programs.map(p => ({
    label: p.name,
    value: Number(p.executed_amount),
    color: "#4f46e5"
  })).slice(0, 5); // top 5

  drawHorizontalBarChart(doc, barData, margin + 90, y + 5, 90, "Execução por Programa (Top 5)");

  y = chartY + 35;

  // 3. Detalhamento por Programa
  y = checkPageBreak(doc, y, 60, { title: "Programas", filename: "financial.pdf" });
  y = addSection(doc, "3. Detalhamento por Programa Orçamentário", y);
  
  const programHeaders = ["Programa", "Origem", "Orçamento", "Executado", "Saldo", "%"];
  const programRows = data.programs.map(p => {
    const t = Number(p.total_budget);
    const e = Number(p.executed_amount);
    return [
      p.name,
      p.category,
      formatCurrency(t),
      formatCurrency(e),
      formatCurrency(t - e),
      t > 0 ? ((e / t) * 100).toFixed(1) + "%" : "0%"
    ];
  });

  y = addTable(doc, y, programHeaders, programRows);

  // 4. Últimas Despesas Processadas
  y = checkPageBreak(doc, y, 40, { title: "Despesas", filename: "financial.pdf" });
  y = addSection(doc, "4. Últimas Despesas Processadas", y);
  
  const expenseHeaders = ["Data", "Descrição", "Credor", "Valor", "Status"];
  const expenseRows = data.expenses.slice(0, 15).map(e => [
    e.date ? new Date(e.date).toLocaleDateString("pt-BR") : "—",
    e.description,
    e.supplier || "—",
    formatCurrency(Number(e.amount)),
    e.status
  ]);

  y = addTable(doc, y, expenseHeaders, expenseRows);

  finalizeReport(doc, `Relatorio_Financeiro_${data.year}.pdf`);
}

function formatCurrency(v: number): string {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
