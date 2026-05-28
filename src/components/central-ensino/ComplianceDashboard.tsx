import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Shield, AlertTriangle, CheckCircle2, XCircle, Loader2 } from "lucide-react";

interface ComplianceItem {
  label: string;
  status: "conforme" | "atencao" | "critico";
  detail: string;
  baseLegal: string;
}

export function ComplianceDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["compliance-dashboard"],
    queryFn: async () => {
      // Fetch key compliance metrics
      const [
        { count: totalStudents },
        { count: activePcd },
        peiResult,
        { count: totalTeachers },
        budgetResult,
        { count: attendanceTotal },
        { count: attendancePresent },
      ] = await Promise.all([
        supabase.from("students").select("id", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("students").select("id", { count: "exact", head: true }).eq("has_disability", true).eq("is_active", true),
        supabase.from("pei_plans").select("student_id, status"),
        supabase.from("teachers").select("id", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("budget_programs").select("name, total_budget, executed_amount"),
        supabase.from("attendance").select("id", { count: "exact", head: true }),
        supabase.from("attendance").select("id", { count: "exact", head: true }).eq("status", "Presente"),
      ]);

      const peiPlans = peiResult.data || [];
      const pcdCount = activePcd || 0;
      const activePeis = new Set(peiPlans.filter((p) => p.status === "Ativo").map((p) => p.student_id));
      const pcdWithPei = activePeis.size;
      const pcdWithoutPei = pcdCount - pcdWithPei;
      const peiCoverage = pcdCount > 0 ? Math.round((pcdWithPei / pcdCount) * 100) : 100;

      const attendanceRate = (attendanceTotal || 0) > 0
        ? Math.round(((attendancePresent || 0) / (attendanceTotal || 1)) * 100)
        : 0;

      const programs = budgetResult.data || [];
      const totalBudget = programs.reduce((s: number, p: any) => s + (p.total_budget || 0), 0);
      const totalExecuted = programs.reduce((s: number, p: any) => s + (p.executed_amount || 0), 0);
      const executionRate = totalBudget > 0 ? Math.round((totalExecuted / totalBudget) * 100) : 0;

      return {
        totalStudents: totalStudents || 0,
        totalTeachers: totalTeachers || 0,
        pcdCount,
        pcdWithPei,
        pcdWithoutPei,
        peiCoverage,
        attendanceRate,
        executionRate,
        totalBudget,
        totalExecuted,
      };
    },
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-sm text-muted-foreground">Analisando conformidade...</span>
        </CardContent>
      </Card>
    );
  }

  const items: ComplianceItem[] = [
    {
      label: "Cobertura PEI para alunos PcD",
      status: (stats?.peiCoverage ?? 0) >= 90 ? "conforme" : (stats?.peiCoverage ?? 0) >= 70 ? "atencao" : "critico",
      detail: `${stats?.pcdWithPei} de ${stats?.pcdCount} alunos PcD possuem PEI ativo (${stats?.peiCoverage}%). ${stats?.pcdWithoutPei} alunos sem PEI.`,
      baseLegal: "Decreto 12.773/2025, Art. 3°; Lei 13.146/2015",
    },
    {
      label: "Frequência média da rede",
      status: (stats?.attendanceRate ?? 0) >= 85 ? "conforme" : (stats?.attendanceRate ?? 0) >= 75 ? "atencao" : "critico",
      detail: `Taxa de presença: ${stats?.attendanceRate}%. Mínimo legal: 75%.`,
      baseLegal: "LDB 9.394/1996, Art. 24, VI",
    },
    {
      label: "Execução orçamentária",
      status: (stats?.executionRate ?? 0) >= 80 ? "conforme" : (stats?.executionRate ?? 0) >= 50 ? "atencao" : "critico",
      detail: `${stats?.executionRate}% executado (R$ ${((stats?.totalExecuted || 0) / 1000).toFixed(0)}k de R$ ${((stats?.totalBudget || 0) / 1000).toFixed(0)}k).`,
      baseLegal: "Lei 14.113/2020 (FUNDEB); Lei 11.947/2009 (PNAE)",
    },
    {
      label: "Cadastro de alunos na rede",
      status: (stats?.totalStudents ?? 0) > 0 ? "conforme" : "critico",
      detail: `${stats?.totalStudents} alunos ativos cadastrados.`,
      baseLegal: "Portaria INEP — Censo Escolar",
    },
    {
      label: "Registro de professores",
      status: (stats?.totalTeachers ?? 0) > 0 ? "conforme" : "critico",
      detail: `${stats?.totalTeachers} professores/servidores ativos.`,
      baseLegal: "LDB Art. 67; FUNDEB VAAF",
    },
  ];

  const conformeCount = items.filter((i) => i.status === "conforme").length;
  const conformePercent = Math.round((conformeCount / items.length) * 100);

  const statusIcon = (status: string) => {
    switch (status) {
      case "conforme": return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case "atencao": return <AlertTriangle className="h-4 w-4 text-amber-500" />;
      case "critico": return <XCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "conforme": return <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-[10px]">🟢 Conforme</Badge>;
      case "atencao": return <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-[10px]">🟡 Atenção</Badge>;
      case "critico": return <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-[10px]">🔴 Crítico</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      {/* Summary card */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Painel de Conformidade
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 p-3 rounded-lg bg-muted/50">
            <div className="text-center">
              <p className="text-3xl font-bold">{conformePercent}%</p>
              <p className="text-xs text-muted-foreground">Conformidade</p>
            </div>
            <div className="flex-1">
              <div className="flex justify-between text-sm mb-1">
                <span>{conformeCount} de {items.length} exigências atendidas</span>
              </div>
              <Progress value={conformePercent} className="h-3" />
              <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                <span>🟢 {items.filter(i => i.status === "conforme").length}</span>
                <span>🟡 {items.filter(i => i.status === "atencao").length}</span>
                <span>🔴 {items.filter(i => i.status === "critico").length}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Checklist */}
      <div className="space-y-2">
        {items.map((item, i) => (
          <Card key={i}>
            <CardContent className="py-3 px-4">
              <div className="flex items-start gap-3">
                {statusIcon(item.status)}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-sm">{item.label}</p>
                    {statusBadge(item.status)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{item.detail}</p>
                  <p className="text-[10px] text-muted-foreground/70 mt-0.5 italic">{item.baseLegal}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
