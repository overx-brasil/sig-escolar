import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSchoolSelector } from "@/hooks/useSchoolSelector";
import { SchoolSelector } from "@/components/professor/SchoolSelector";
import { MetricCard, AlertItem, FinanceProgressCard } from "@/components/dashboard/MetricCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DollarSign, TrendingDown, BarChart3, Bell } from "lucide-react";

const QUICK_LINKS = [
  { label: "Financeiro", icon: DollarSign, href: "/financeiro" },
  { label: "Relatórios", icon: BarChart3, href: "/relatorios" },
  { label: "Notificações", icon: Bell, href: "/notificacoes" },
];

export default function ContadorDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { isMaster, schools, selectedSchoolId, setSelectedSchoolId } = useSchoolSelector();

  const { data: metrics, isLoading } = useQuery({
    queryKey: ["contador-metrics"],
    queryFn: async () => {
      const now = new Date();
      const curMonthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
      const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prevMonthStart = `${prevMonth.getFullYear()}-${String(prevMonth.getMonth() + 1).padStart(2, "0")}-01`;

      const [budgetRes, curExpensesRes, prevExpensesRes] = await Promise.all([
        supabase.from("budget_programs").select("name, total_budget, executed_amount"),
        supabase.from("expenses").select("amount").eq("status", "Aprovado").gte("date", curMonthStart),
        supabase.from("expenses").select("amount").eq("status", "Aprovado").gte("date", prevMonthStart).lt("date", curMonthStart),
      ]);

      const programs = budgetRes.data || [];
      const totalBudget = programs.reduce((s, p) => s + Number(p.total_budget), 0);
      const totalExecuted = programs.reduce((s, p) => s + Number(p.executed_amount), 0);

      const curExpenses = (curExpensesRes.data || []).reduce((s, e) => s + Number(e.amount), 0);
      const prevExpenses = (prevExpensesRes.data || []).reduce((s, e) => s + Number(e.amount), 0);
      const expDiff = curExpenses - prevExpenses;

      // Programs by execution
      const programExecution = programs
        .filter(p => Number(p.total_budget) > 0)
        .map(p => ({
          name: p.name,
          current: Number(p.executed_amount),
          total: Number(p.total_budget),
          pct: Math.round((Number(p.executed_amount) / Number(p.total_budget)) * 100),
        }))
        .sort((a, b) => b.pct - a.pct);

      const alertPrograms = programExecution.filter(p => p.pct >= 90);

      return {
        budget: totalBudget,
        executed: totalExecuted,
        balance: totalBudget - totalExecuted,
        programExecution,
        alertPrograms,
        expTrend: prevExpenses > 0 ? {
          value: `R$ ${Math.abs(expDiff).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`,
          direction: expDiff > 0 ? "up" as const : expDiff < 0 ? "down" as const : "neutral" as const,
        } : undefined,
      };
    },
  });

  const firstName = profile?.full_name?.split(" ")[0] || "Contador(a)";
  const fmt = (v: number) => `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 0 })}`;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Olá, {firstName}! 💰</h1>
        <p className="text-muted-foreground">Painel Financeiro — acompanhe orçamentos e despesas.</p>
      </div>

      {isMaster && schools && (
        <SchoolSelector schools={schools} value={selectedSchoolId} onChange={setSelectedSchoolId} />
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard title="Orçamento Total" value={fmt(metrics?.budget ?? 0)} icon={<DollarSign className="h-6 w-6 text-primary" />} borderColor="border-l-primary" />
        <MetricCard
          title="Total Executado"
          value={fmt(metrics?.executed ?? 0)}
          icon={<TrendingDown className="h-6 w-6 text-warning" />}
          borderColor="border-l-warning"
          trend={metrics?.expTrend}
        />
        <MetricCard title="Saldo Disponível" value={fmt(metrics?.balance ?? 0)} icon={<BarChart3 className="h-6 w-6 text-success" />} borderColor="border-l-success" />
      </div>

      {metrics?.alertPrograms && metrics.alertPrograms.length > 0 && (
        <div className="space-y-2">
          {metrics.alertPrograms.map(p => (
            <AlertItem key={p.name} severity={p.pct >= 100 ? "critical" : "warning"} message={`${p.name}: ${p.pct}% do orçamento executado`} />
          ))}
        </div>
      )}

      {metrics?.programExecution && metrics.programExecution.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-lg">Execução por Programa</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {metrics.programExecution.map(p => (
              <FinanceProgressCard key={p.name} label={p.name} current={p.current} total={p.total} />
            ))}
          </CardContent>
        </Card>
      )}

      <div>
        <h2 className="text-lg font-semibold mb-3">Acesso Rápido</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {QUICK_LINKS.map(link => (
            <Card key={link.href} className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => navigate(link.href)}>
              <CardContent className="p-6 flex flex-col items-center gap-3 text-center">
                <link.icon className="h-8 w-8 text-primary" />
                <span className="font-medium">{link.label}</span>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
