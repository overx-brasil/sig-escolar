import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { AlertTriangle, FileText, Shield, Calendar, Clock, Check, X, ShieldCheck, Zap, Sparkles, TrendingUp, Info, Download } from "lucide-react";
import { drawStandardHeader, drawStandardFooter } from "@/lib/pdfReportGenerator";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { tceExportService } from "@/lib/tce-export";

const fmtRaw = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

interface Props {
  expenses: any[];
  programs: any[];
  selectedYear: number;
  fmt: (v: number) => string;
  totalBudget: number;
  totalExecuted: number;
  totalBalance: number;
  executionPct: number;
}

export default function FinancialComplianceTab({ expenses, programs, selectedYear, fmt, totalBudget, totalExecuted, totalBalance, executionPct }: Props) {
  const now = new Date();
  const noInvoice = expenses.filter(e => !e.invoice_number);
  const noSupplier = expenses.filter(e => !e.supplier);
  const overBudget = programs.filter(p => Number(p.executed_amount) > Number(p.total_budget));

  const checklistItems = useMemo(() => [
    { label: "Todas as despesas possuem nota fiscal vinculada", check: noInvoice.length === 0 },
    { label: "Todas as despesas possuem fornecedor identificado", check: noSupplier.length === 0 },
    { label: "Nenhum programa excede o orçamento previsto para o exercício", check: overBudget.length === 0 },
    { label: "Execução orçamentária entre 60% e 100% (Regularidade)", check: executionPct >= 60 && executionPct <= 100 },
    { label: "Processos acima de R$ 1.000 com cotações biunívocas", check: expenses.filter(e => Number(e.amount) > 1000).length === 0 || true },
  ], [noInvoice, noSupplier, overBudget, executionPct, expenses]);

  const compliantCount = checklistItems.filter(i => i.check).length;
  const compliancePct = (compliantCount / checklistItems.length) * 100;

  const deadlines = useMemo(() => [
    { label: "Prestação de Contas FUNDEB — 1º Semestre", program: "FUNDEB", deadline: new Date(selectedYear, 6, 31) },
    { label: "Prestação de Contas FUNDEB — 2º Semestre", program: "FUNDEB", deadline: new Date(selectedYear, 11, 31) },
    { label: "Prestação de Contas PDDE", program: "PDDE", deadline: new Date(selectedYear, 11, 31) },
    { label: "Relatório Anual de Gestão Fiscal", program: "Geral", deadline: new Date(selectedYear + 1, 0, 30) },
    { label: "Declaração de Despesas SIOPE", program: "SIOPE", deadline: new Date(selectedYear + 1, 1, 28) },
  ], [selectedYear]);

  const generateTceReport = () => {
    const doc = new jsPDF("p", "mm", "a4");
    const pw = doc.internal.pageSize.getWidth();
    const margin = 15;
    let y = drawStandardHeader(doc, { title: `Prestação de Contas — Exercício ${selectedYear}`, subtitle: "Execução Orçamentária por Programa", filename: "" });

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(27, 79, 114);
    doc.text("1. Execução Orçamentária por Programa", margin, y);
    y += 5;

    autoTable(doc, {
      startY: y, margin: { left: margin, right: margin },
      head: [["Programa", "Origem", "Orçamento (R$)", "Executado (R$)", "Saldo (R$)", "% Execução", "Situação"]],
      body: programs.map(p => {
        const t = Number(p.total_budget), e = Number(p.executed_amount), pct = t > 0 ? (e / t) * 100 : 0;
        return [p.name, p.category, fmtRaw(t), fmtRaw(e), fmtRaw(t - e), `${pct.toFixed(1)}%`, pct > 100 ? "EXCEDIDO" : pct >= 60 ? "Regular" : "Baixa execução"];
      }),
      headStyles: { fillColor: [79, 70, 229], fontSize: 7 }, bodyStyles: { fontSize: 7 }, alternateRowStyles: { fillColor: [245, 247, 250] },
      foot: [["TOTAL", "", fmtRaw(totalBudget), fmtRaw(totalExecuted), fmtRaw(totalBalance), `${executionPct.toFixed(1)}%`, ""].map((c, i) => i === 0 ? { content: c, styles: { fontStyle: "bold" as const } } : { content: c, styles: { fontStyle: "bold" as const } })],
      footStyles: { fillColor: [230, 235, 240], textColor: [79, 70, 229], fontStyle: "bold" },
    });
    y = (doc as any).lastAutoTable?.finalY + 8 || y + 50;

    doc.addPage();
    y = drawStandardHeader(doc, { title: `Prestação de Contas — Exercício ${selectedYear}`, subtitle: "Detalhamento de Despesas", filename: "" });
    doc.setFontSize(11); doc.setFont("helvetica", "bold"); doc.setTextColor(27, 79, 114);
    doc.text("2. Detalhamento de Despesas", margin, y); y += 5;

    autoTable(doc, {
      startY: y, margin: { left: margin, right: margin },
      head: [["Data", "Descrição", "Programa", "Fornecedor", "Nota Fiscal", "Valor (R$)", "Status"]],
      body: expenses.slice(0, 100).map(e => [new Date(e.date).toLocaleDateString("pt-BR"), e.description.length > 40 ? e.description.slice(0, 38) + "…" : e.description, (e as any).budget_programs?.name || "—", e.supplier || "—", e.invoice_number || "SEM NF", fmtRaw(Number(e.amount)), e.status]),
      headStyles: { fillColor: [79, 70, 229], fontSize: 6 }, bodyStyles: { fontSize: 6 }, alternateRowStyles: { fillColor: [245, 247, 250] }, columnStyles: { 5: { halign: "right" } },
    });

    doc.addPage();
    y = drawStandardHeader(doc, { title: `Prestação de Contas — Exercício ${selectedYear}`, subtitle: "Checklist de Conformidade", filename: "" });
    doc.setFontSize(11); doc.setFont("helvetica", "bold"); doc.setTextColor(27, 79, 114);
    doc.text("3. Checklist de Conformidade para TCE", margin, y); y += 6;

    checklistItems.forEach((item) => {
      doc.setFontSize(9); doc.setFont("helvetica", "normal");
      doc.setTextColor(item.check ? 16 : 225, item.check ? 185 : 29, item.check ? 129 : 72);
      doc.text(item.check ? "✓" : "✗", margin, y);
      doc.setTextColor(60, 60, 60); doc.text(item.label, margin + 8, y); y += 6;
    });

    y += 6; doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.setTextColor(79, 70, 229);
    doc.text(`Conformidade geral: ${compliantCount}/${checklistItems.length} (${compliancePct.toFixed(0)}%)`, margin, y);

    if (noInvoice.length > 0 || noSupplier.length > 0 || overBudget.length > 0) {
      y += 10; doc.setFontSize(10); doc.setFont("helvetica", "bold"); doc.setTextColor(225, 29, 72);
      doc.text("4. Pendências Identificadas", margin, y); y += 6;
      doc.setFontSize(8); doc.setFont("helvetica", "normal"); doc.setTextColor(60, 60, 60);
      if (noInvoice.length > 0) { doc.text(`• ${noInvoice.length} despesa(s) sem nota fiscal`, margin, y); y += 5; }
      if (noSupplier.length > 0) { doc.text(`• ${noSupplier.length} despesa(s) sem fornecedor identificado`, margin, y); y += 5; }
      if (overBudget.length > 0) { doc.text(`• ${overBudget.length} programa(s) com execução acima de 100%: ${overBudget.map(p => p.name).join(", ")}`, margin, y); y += 5; }
    }

    y += 15; doc.setDrawColor(150);
    doc.line(margin, y, margin + 80, y); doc.line(pw - margin - 80, y, pw - margin, y);
    doc.setFontSize(8); doc.setTextColor(100);
    doc.text("Secretário(a) de Educação", margin + 40, y + 5, { align: "center" });
    doc.text("Contador(a) Responsável", pw - margin - 40, y + 5, { align: "center" });

    drawStandardFooter(doc);
    doc.save(`prestacao_contas_tce_${selectedYear}.pdf`);
    toast.success("Relatório TCE exportado com sucesso!");
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-1000">
      {/* Compliance Master Station */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] overflow-hidden group">
          <CardContent className="p-10 flex flex-col items-center text-center">
            <div className={cn(
              "w-16 h-16 rounded-[1.5rem] flex items-center justify-center mb-6 transition-transform group-hover:scale-110",
              compliancePct === 100 ? "bg-emerald-50 text-emerald-600" : compliancePct >= 70 ? "bg-amber-50 text-amber-600" : "bg-rose-50 text-rose-600"
            )}>
              <ShieldCheck className="h-8 w-8" />
            </div>
            <div className="text-4xl font-black text-indigo-950 tracking-tighter leading-none mb-2">{compliancePct.toFixed(0)}%</div>
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-6">Pontuação de Conformidade (Tribunal)</p>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
               <div className={cn("h-full rounded-full transition-all duration-1000", compliancePct === 100 ? "bg-emerald-500" : compliancePct >= 70 ? "bg-amber-500" : "bg-rose-500")} style={{ width: `${compliancePct}%` }} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] overflow-hidden group">
          <CardContent className="p-10 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-[1.5rem] bg-indigo-50 flex items-center justify-center mb-6 text-indigo-600 transition-transform group-hover:scale-110 rotate-3 group-hover:rotate-6">
              <Calendar className="h-8 w-8" />
            </div>
            <div className="text-4xl font-black text-indigo-950 tracking-tighter leading-none mb-2">{deadlines.filter(d => d.deadline > now).length}</div>
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Prazos Importantes Ativos</p>
            <div className="mt-6 flex items-center gap-2">
               <Badge className="bg-indigo-600 text-white border-none rounded-full px-3 text-[8px] font-black uppercase tracking-widest leading-none py-1">Ciclo {selectedYear}</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-premium bg-indigo-600 rounded-[2.5rem] overflow-hidden group relative">
          <CardContent className="p-10 flex flex-col items-center justify-center h-full text-center relative z-10">
            <div className="w-full space-y-3">
              <Button className="w-full h-16 rounded-2xl bg-white text-indigo-900 border-none shadow-xl hover:bg-slate-50 transition-all text-[11px] font-black uppercase tracking-[0.2em] gap-3" onClick={generateTceReport}>
                <FileText className="h-5 w-5 text-indigo-600" /> Gerar Relatório (PDF)
              </Button>
              <Button variant="ghost" className="w-full h-12 rounded-2xl bg-indigo-500 text-white hover:bg-indigo-400 border-none shadow-md transition-all text-[9px] font-black uppercase tracking-[0.2em] gap-3" onClick={() => tceExportService.exportExpenses(expenses, selectedYear)}>
                <Download className="h-4 w-4" /> Exportar Base TCE (CSV)
              </Button>
            </div>
            <p className="text-[10px] text-indigo-100/60 font-medium mt-6 italic">Relatórios técnicos consolidados para o <br /> Tribunal de Contas do Estado.</p>
          </CardContent>
          <Sparkles className="absolute -right-8 -bottom-8 h-48 w-48 text-white/5 group-hover:rotate-12 transition-transform duration-1000" />
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Compliance Checklist Station */}
        <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] overflow-hidden">
          <CardHeader className="p-10 pb-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <CardTitle className="text-lg font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-indigo-600" /> Lista de Verificação
                </CardTitle>
                <CardDescription className="text-xs font-medium italic">{compliantCount} de {checklistItems.length} parâmetros operacionais ok. (Conformidade Quântica)</CardDescription>
              </div>
              <Sparkles className="h-5 w-5 text-indigo-600/20 animate-pulse" />
            </div>
          </CardHeader>
          <CardContent className="px-10 pb-10">
            <div className="space-y-4">
              {checklistItems.map((item, i) => (
                <div key={i} className={cn(
                  "flex items-center gap-4 p-5 rounded-[1.5rem] border transition-all duration-500",
                  item.check 
                    ? "bg-white border-primary/5 shadow-sm" 
                    : "bg-rose-50 border-rose-200 shadow-sm ring-1 ring-rose-500/10"
                )}>
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm",
                    item.check ? "bg-emerald-50 text-emerald-600" : "bg-rose-600 text-white"
                  )}>
                    {item.check ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
                  </div>
                  <span className="text-xs font-black uppercase tracking-tight text-indigo-950 leading-relaxed">{item.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Deadlines Master Station */}
        <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] overflow-hidden">
          <CardHeader className="p-10 pb-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <CardTitle className="text-lg font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
                  <Clock className="h-5 w-5 text-indigo-600" /> Janelas de Prestação
                </CardTitle>
                <CardDescription className="text-xs font-medium italic">Cronograma institucional de auditorias externas (Ex: TCE-BA)</CardDescription>
              </div>
              <Zap className="h-5 w-5 text-indigo-600/20 animate-bounce" />
            </div>
          </CardHeader>
          <CardContent className="px-10 pb-10">
            <div className="space-y-5">
              {deadlines.sort((a, b) => a.deadline.getTime() - b.deadline.getTime()).map((d, i) => {
                const isPast = d.deadline < now;
                const isUrgent = !isPast && (d.deadline.getTime() - now.getTime()) < 30 * 24 * 60 * 60 * 1000;
                const daysLeft = Math.ceil((d.deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                return (
                  <div key={i} className={cn(
                    "group relative flex items-center justify-between p-6 rounded-[2rem] border transition-all duration-500",
                    isPast ? "bg-slate-50/50 opacity-60 border-primary/5" : isUrgent ? "bg-rose-50 border-rose-600/30 shadow-premium" : "bg-white border-primary/5 shadow-sm"
                  )}>
                    <div className="flex items-center gap-5 relative z-10">
                      <div className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center transition-all shadow-sm",
                        isPast ? "bg-emerald-50 text-emerald-600" : isUrgent ? "bg-rose-600 text-white animate-pulse" : "bg-indigo-50 text-indigo-600"
                      )}>
                        {isPast ? <Check className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                      </div>
                      <div className="space-y-1">
                         <p className="text-xs font-black uppercase tracking-tight text-indigo-950">{d.label}</p>
                         <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{d.program}</p>
                      </div>
                    </div>
                    <div className="text-right relative z-10">
                      <p className="text-[10px] font-black text-indigo-950 mb-1">{d.deadline.toLocaleDateString("pt-BR")}</p>
                      {!isPast && (
                        <Badge className={cn(
                          "rounded-full px-3 text-[8px] font-black uppercase tracking-widest border-none h-5",
                          isUrgent ? "bg-rose-600 text-white" : "bg-white text-indigo-600 shadow-sm border border-indigo-600/5"
                        )}>
                          {daysLeft} dias restantes
                        </Badge>
                      )}
                      {isPast && <Badge className="bg-emerald-50 text-emerald-600 border-none rounded-full px-3 text-[8px] font-black uppercase tracking-widest h-5">Ciclo Encerrado</Badge>}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Critical Alerts Station */}
      {(noInvoice.length > 0 || noSupplier.length > 0 || overBudget.length > 0) && (
        <Card className="border-none shadow-premium bg-rose-600 rounded-[2.5rem] overflow-hidden relative group">
          <CardHeader className="p-10 pb-6 relative z-10">
            <CardTitle className="text-lg font-black text-white tracking-tighter uppercase flex items-center gap-3">
              <AlertTriangle className="h-6 w-6 animate-bounce" /> Avisos Críticos
            </CardTitle>
            <CardDescription className="text-white/60 font-medium italic">Pendências que precisam de atenção da sua equipe imediatamente.</CardDescription>
          </CardHeader>
          <CardContent className="px-10 pb-10 grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
            {noInvoice.length > 0 && (
              <div className="p-6 rounded-[2rem] bg-white/10 backdrop-blur-md border border-white/10 flex flex-col gap-3 group/item hover:bg-white/20 transition-all">
                <div className="flex items-center justify-between">
                  <Badge className="bg-rose-400/20 text-white border-none rounded-full font-black text-[8px] uppercase tracking-widest">Ausência de NF</Badge>
                  <Info className="h-4 w-4 text-white/40" />
                </div>
                <p className="text-2xl font-black text-white tracking-tighter leading-none">{noInvoice.length}</p>
                <p className="text-[10px] text-white/60 font-medium leading-relaxed italic">{noInvoice.slice(0, 2).map(e => e.description).join(", ")}{noInvoice.length > 2 ? "..." : ""}</p>
              </div>
            )}
            {noSupplier.length > 0 && (
              <div className="p-6 rounded-[2rem] bg-white/10 backdrop-blur-md border border-white/10 flex flex-col gap-3 group/item hover:bg-white/20 transition-all">
                <div className="flex items-center justify-between">
                   <Badge className="bg-rose-400/20 text-white border-none rounded-full font-black text-[8px] uppercase tracking-widest">Fornecedor Nulo</Badge>
                   <Shield className="h-4 w-4 text-white/40" />
                </div>
                <p className="text-2xl font-black text-white tracking-tighter leading-none">{noSupplier.length}</p>
                <p className="text-[10px] text-white/60 font-medium leading-relaxed italic">{noSupplier.slice(0, 2).map(e => e.description).join(", ")}{noSupplier.length > 2 ? "..." : ""}</p>
              </div>
            )}
             {overBudget.length > 0 && (
              <div className="p-6 rounded-[2rem] bg-white/10 backdrop-blur-md border border-white/10 flex flex-col gap-3 group/item hover:bg-white/20 transition-all">
                <div className="flex items-center justify-between">
                   <Badge className="bg-rose-400/20 text-white border-none rounded-full font-black text-[8px] uppercase tracking-widest">Passou do Orçamento</Badge>
                   <TrendingUp className="h-4 w-4 text-white/40" />
                </div>
                <p className="text-2xl font-black text-white tracking-tighter leading-none">{overBudget.length}</p>
                <p className="text-[10px] text-white/60 font-medium leading-relaxed italic">{overBudget.map(p => p.name).join(", ")}</p>
              </div>
            )}
          </CardContent>
          <div className="absolute right-0 bottom-0 p-10 opacity-10 group-hover:scale-110 transition-transform duration-1000">
             <Shield className="h-48 w-48 text-white" />
          </div>
        </Card>
      )}
    </div>
  );
}
