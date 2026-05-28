import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";

import { supabase } from "@/integrations/supabase/client";
import { DollarSign, Eye, EyeOff, Database, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import FinancialDashboardTab from "@/components/financeiro/FinancialDashboardTab";
import FinancialExpensesTab from "@/components/financeiro/FinancialExpensesTab";
import FinancialComplianceTab from "@/components/financeiro/FinancialComplianceTab";
import { PageTransition } from "@/components/ui/page-transition";
import { Button } from "@/components/ui/button";
import FinancialQueryHandler from "@/components/FinancialQueryHandler";
import { siconfiService } from "@/services/gov/siconfiService";
import { GammaAIButton } from "@/components/ui/GammaAIButton";
import { getBudgetPrograms, getExpenses } from "@/services/finance/financialService";
import ComplianceConfrontationCard from "@/components/shared/ComplianceConfrontationCard";
import BbGestaoAgilExportButton from "@/components/gov/BbGestaoAgilExportButton";
import { generateExecutiveFinancialReport } from "@/lib/financialPdfReport";
import { FileText } from "lucide-react";



const currentYear = new Date().getFullYear();
const availableYears = [currentYear, currentYear - 1, currentYear - 2];

export default function FinancialPage() {
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [hideValues, setHideValues] = useState(false);
  const [filters, setFilters] = useState<{ programId?: string; status?: string; startDate?: string; endDate?: string }>({});

  const { data: programs = [], isLoading: loadingPrograms, isError: isErrorPrograms, error: errorPrograms, refetch: refetchPrograms } = useQuery({
    queryKey: ["financial-overview", selectedYear],
    queryFn: () => getBudgetPrograms(selectedYear),
  });

  const { data: expenses = [], isLoading: loadingExpenses } = useQuery({
    queryKey: ["expenses", selectedYear, filters],
    queryFn: () => getExpenses(selectedYear, filters),
  });

  const { data: treasuryData, isLoading: loadingTreasury } = useQuery({
    queryKey: ["siconfi-dca", selectedYear],
    queryFn: () => siconfiService.getDCA(selectedYear, "2312205"),
  });

  const { profile } = useAuth();
  const canManage = profile?.role === "desenvolvedor" || profile?.role === "secretario" || profile?.role === "gestor";
  const canDelete = profile?.role === "desenvolvedor";

  const fmt = useMemo(() => (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }), []);

  const totalBudget = useMemo(() => programs.reduce((sum, p) => sum + Number(p.total_budget), 0), [programs]);
  const totalExecuted = useMemo(() => programs.reduce((sum, p) => sum + Number(p.executed_amount), 0), [programs]);
  const totalBalance = useMemo(() => totalBudget - totalExecuted, [totalBudget, totalExecuted]);
  const executionPct = useMemo(() => totalBudget > 0 ? (totalExecuted / totalBudget) * 100 : 0, [totalBudget, totalExecuted]);

  // Mocking budget alerts for now as requested by previous logic context
  const budgetAlerts = useMemo(() => {
    return programs.filter(p => (Number(p.executed_amount) / Number(p.total_budget)) > 0.9).map(p => ({
      program: { id: p.id },
      threshold: { pct: 90, label: "Acima de 90%" }
    }));
  }, [programs]);

  if (loadingPrograms || isErrorPrograms) {
    return (
      <FinancialQueryHandler
        isLoading={loadingPrograms}
        isError={isErrorPrograms}
        error={errorPrograms}
        onRetry={refetchPrograms}
      >
        {null}
      </FinancialQueryHandler>
    );
  }

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">
        {/* White-First Header Section */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5 mx-4 md:mx-0">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <DollarSign className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-emerald-50 text-emerald-600 bg-opacity-10 border-emerald-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Cofre da Educação
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Badge className="bg-primary/10 text-primary border-primary/10 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2 cursor-pointer">
                      <Database className="h-3 w-3 animate-pulse" /> SICONFI Sync
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent className="bg-slate-900 border-none text-[9px] font-black uppercase tracking-widest text-white">
                    Dados sincronizados com o Tesouro Nacional
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
              Ledger <span className="text-primary italic">Financeiro & Orçamentário</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
              Consolidação de repasses, empenhos, liquidação de despesas e monitoramento de programas orçamentários.
            </p>
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <ComplianceConfrontationCard type="fiscal" />

        <div className="flex items-center gap-4 relative z-10">
          <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
            <SelectTrigger className="h-12 w-[130px] bg-white border-primary/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-premium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-primary/5 shadow-premium bg-white text-foreground">
              {availableYears.map(y => (
                <SelectItem key={y} value={String(y)} className="font-bold">{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        {/* Advanced Filters */}
        <div className="flex items-center gap-3">
          {/* Program Filter */}
          <Select value={filters.programId ?? ""} onValueChange={v => setFilters(prev => ({ ...prev, programId: v }))}>
            <SelectTrigger className="h-12 w-[180px] bg-white border-primary/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-premium">
              <SelectValue placeholder="Programa" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-primary/5 shadow-premium bg-white text-foreground max-h-60 overflow-auto">
              <SelectItem value="all" className="font-bold">Todos</SelectItem>
              {programs.map(p => (
                <SelectItem key={p.id} value={p.id} className="font-bold">{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select value={filters.status ?? ""} onValueChange={v => setFilters(prev => ({ ...prev, status: v }))}>
            <SelectTrigger className="h-12 w-[140px] bg-white border-primary/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-premium">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-primary/5 shadow-premium bg-white text-foreground">
              <SelectItem value="all" className="font-bold">Todos</SelectItem>
              <SelectItem value="Pendente" className="font-bold">Pendente</SelectItem>
              <SelectItem value="Pago" className="font-bold">Pago</SelectItem>
              <SelectItem value="Cancelado" className="font-bold">Cancelado</SelectItem>
            </SelectContent>
          </Select>

          {/* Date Range Filters */}
          <input
            type="date"
            aria-label="Data inicial"
            value={filters.startDate ?? ""}
            onChange={e => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
            className="h-12 rounded-2xl border border-primary/10 bg-white px-2 text-sm"
          />
          <span className="text-sm text-slate-600">até</span>
          <input
            type="date"
            aria-label="Data final"
            value={filters.endDate ?? ""}
            onChange={e => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
            className="h-12 rounded-2xl border border-primary/10 bg-white px-2 text-sm"
          />
        </div>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setHideValues(!hideValues)}
                  className="h-12 w-12 rounded-2xl bg-white border border-primary/5 text-primary hover:bg-slate-50 transition-all shadow-sm"
                >
                  {hideValues ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent className="bg-slate-900 border-white/10 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2">
                {hideValues ? "Mostrar Dinheiro" : "Esconder Dinheiro"}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <GammaAIButton
            prompt={`Relatório Estratégico de Execução Financeira ${selectedYear}. Análise de programas orçamentários, FUNDEB e conformidade fiscal para a Secretaria de Educação.`}
            buttonText="Relatório Executivo AI"
          />
          <BbGestaoAgilExportButton programa="PDDE" malhaFinaScore={85} />
          <Button
            variant="outline"
            onClick={() => generateExecutiveFinancialReport({
              year: selectedYear,
              programs,
              expenses,
              totalBudget,
              totalExecuted,
              totalBalance,
              executionPct
            })}
            className="h-12 px-6 rounded-2xl text-[10px] font-black uppercase tracking-widest gap-2 bg-white border-primary/5 hover:bg-slate-50 transition-all shadow-sm"
          >
            <FileText className="h-4 w-4 text-indigo-600" /> Relatório Executivo
          </Button>
        </div>

        <Tabs defaultValue="dashboard" className="w-full space-y-10">
          <div className="flex bg-white/70 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto">
            <TabsList className="bg-transparent h-12 gap-2">
              <TabsTrigger value="dashboard" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white text-[10px] font-black uppercase tracking-widest transition-all px-8 border border-transparent shadow-sm">
                Resumo Financeiro
              </TabsTrigger>
              <TabsTrigger value="expenses" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white text-[10px] font-black uppercase tracking-widest transition-all px-8 border border-transparent shadow-sm">
                Gastos da Educação
              </TabsTrigger>
              <TabsTrigger value="conformidade" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white text-[10px] font-black uppercase tracking-widest transition-all px-8 border border-transparent shadow-sm">
                Tudo Certinho (Regras)
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="dashboard" className="focus-visible:outline-none">
            <FinancialDashboardTab
              programs={programs}
              expenses={expenses}
              hideValues={hideValues}
              treasuryData={treasuryData}
              fmt={fmt}
              canManage={canManage}
              canDelete={canDelete}
              budgetAlerts={budgetAlerts}
              totalBudget={totalBudget}
              totalExecuted={totalExecuted}
              totalBalance={totalBalance}
              executionPct={executionPct}
            />
          </TabsContent>

          <TabsContent value="expenses" className="focus-visible:outline-none">
            <FinancialExpensesTab
              programs={programs}
              expenses={expenses}
              fmt={fmt}
              canManage={canManage}
              canDelete={canDelete}
              loadingExpenses={loadingExpenses}
            />
          </TabsContent>

          <TabsContent value="conformidade" className="focus-visible:outline-none">
            <FinancialComplianceTab
              programs={programs}
              expenses={expenses}
              selectedYear={selectedYear}
              fmt={fmt}
              totalBudget={totalBudget}
              totalExecuted={totalExecuted}
              totalBalance={totalBalance}
              executionPct={executionPct}
            />
          </TabsContent>
        </Tabs>
      </div>
    </PageTransition>
  );
}
