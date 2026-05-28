import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Users, FileText, AlertTriangle, BookOpen, Target, BarChart3, RefreshCw, Search, Download } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from "recharts";
import { MetricKPICard } from "@/components/dashboard/MetricKPICard";
import QueryStateHandler from "@/components/QueryStateHandler";
import { isMasterRole } from "@/lib/roleHelpers";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";

const PIE_COLORS = ["#3b82f6", "#8b5cf6", "#f59e0b", "#06b6d4", "#ef4444", "#22c55e", "#ec4899", "#6366f1", "#14b8a6", "#f97316", "#64748b"];

const InclusionMetricsTab = () => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const isMaster = isMasterRole(profile?.role);
  const [search, setSearch] = useState("");
  const [filterSchool, setFilterSchool] = useState("all");
  const [filterPei, setFilterPei] = useState("all");
  const [filterMediator, setFilterMediator] = useState("all");

  // Students PcD with school info
  const studentsQuery = useQuery({
    queryKey: ["inclusion-dashboard-students"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("students")
        .select("id, full_name, has_disability, disability_type, school_id, schools(name)")
        .eq("has_disability", true)
        .order("full_name");
      if (error) throw error;
      return (data || []) as any[];
    },
  });

  // Inclusion profiles
  const profilesQuery = useQuery({
    queryKey: ["inclusion-dashboard-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("student_inclusion_profiles").select("*");
      if (error) throw error;
      return data || [];
    },
  });

  // PEI plans
  const peisQuery = useQuery({
    queryKey: ["inclusion-dashboard-peis"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pei_plans").select("id, student_id, status, academic_year").eq("academic_year", 2026);
      if (error) throw error;
      return data || [];
    },
  });

  // AEE sessions this month
  const aeeQuery = useQuery({
    queryKey: ["inclusion-dashboard-aee"],
    queryFn: async () => {
      const now = new Date();
      const startOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
      const { data, error } = await supabase.from("aee_sessions").select("id, student_id, attendance_status").gte("session_date", startOfMonth);
      if (error) throw error;
      return data || [];
    },
  });

  // PEI goals
  const goalsQuery = useQuery({
    queryKey: ["inclusion-dashboard-goals"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pei_goals").select("id, pei_id, progress_status, progress_pct");
      if (error) throw error;
      return data || [];
    },
  });

  // Inclusion metrics
  const metricsQuery = useQuery({
    queryKey: ["inclusion-metrics"],
    queryFn: async () => {
      const { data, error } = await supabase.from("inclusion_metrics").select("*, schools(name)").order("inclusion_score", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  // Schools for filter
  const schoolsQuery = useQuery({
    queryKey: ["schools-for-filter"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (error) throw error;
      return data || [];
    },
  });

  // Calculate metrics mutation
  const calculateMutation = useMutation({
    mutationFn: async () => {
      const { data: schools } = await supabase.from("schools").select("id, name").eq("is_active", true);
      if (!schools?.length) throw new Error("Nenhuma escola ativa");
      const month = new Date().getMonth() + 1;
      const year = 2026;

      for (const school of schools) {
        const { data: allStudents } = await supabase.from("students").select("id, has_disability, disability_type").eq("school_id", school.id);
        const students = allStudents || [];
        const totalPcd = students.filter((s) => s.has_disability).length;
        const totalTea = students.filter((s) => s.disability_type?.toLowerCase().includes("tea") || s.disability_type?.toLowerCase().includes("autis")).length;
        const pcdIds = students.filter((s) => s.has_disability).map((s) => s.id);

        const { data: profiles } = await supabase.from("student_inclusion_profiles").select("student_id, needs_mediator").in("student_id", pcdIds.length ? pcdIds : ["none"]);
        const teaWithMediator = (profiles || []).filter((p) => p.needs_mediator).length;

        const { data: peis } = await supabase.from("pei_plans").select("id, student_id").eq("school_id", school.id).eq("academic_year", year);
        const pcdWithPei = new Set((peis || []).map((p) => p.student_id)).size;

        const peiIds = (peis || []).map((p) => p.id);
        const { data: goals } = await supabase.from("pei_goals").select("id, progress_status").in("pei_id", peiIds.length ? peiIds : ["none"]);
        const goalsTotal = (goals || []).length;
        const goalsAchieved = (goals || []).filter((g) => g.progress_status === "alcançada").length;

        const { data: sessions } = await supabase.from("aee_sessions").select("id, attendance_status").eq("school_id", school.id);
        const aeeSessions = (sessions || []).length;
        const aeePresent = (sessions || []).filter((s) => s.attendance_status === "Presente").length;

        const inclusionScore = Math.min(100, (
          (pcdWithPei / Math.max(1, totalPcd)) * 30 +
          (goalsAchieved / Math.max(1, goalsTotal)) * 25 +
          (aeePresent / Math.max(1, aeeSessions)) * 25 +
          (teaWithMediator / Math.max(1, totalTea)) * 20
        ));

        await supabase.from("inclusion_metrics").upsert({
          school_id: school.id,
          month, year,
          total_students_pcd: totalPcd,
          total_students_tea: totalTea,
          total_students_aee: aeeSessions > 0 ? pcdIds.length : 0,
          pcd_with_pei: pcdWithPei,
          pcd_without_pei: totalPcd - pcdWithPei,
          tea_with_mediator: teaWithMediator,
          tea_without_mediator: totalTea - teaWithMediator,
          pei_goals_achieved: goalsAchieved,
          pei_goals_total: goalsTotal,
          aee_sessions_month: aeeSessions,
          aee_attendance_rate: aeeSessions > 0 ? Math.round((aeePresent / aeeSessions) * 100) : 0,
          inclusion_score: Math.round(inclusionScore * 10) / 10,
          calculated_at: new Date().toISOString(),
        }, { onConflict: "school_id,month,year" });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inclusion-metrics"] });
      queryClient.invalidateQueries({ queryKey: ["inclusion-dashboard"] });
      toast.success("Indicadores de inclusão calculados com sucesso");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const students = studentsQuery.data || [];
  const profiles = profilesQuery.data || [];
  const peis = peisQuery.data || [];
  const aee = aeeQuery.data || [];
  const goals = goalsQuery.data || [];

  const profileMap = useMemo(() => new Map(profiles.map((p) => [p.student_id, p])), [profiles]);
  const peiSet = useMemo(() => new Set(peis.filter((p) => p.status === "ativo" || p.status === "em_revisao").map((p) => p.student_id)), [peis]);
  const aeeSet = useMemo(() => new Set(aee.map((s) => s.student_id)), [aee]);

  // Computed metrics
  const totalPcd = students.length;
  const totalTea = students.filter((s: any) => s.disability_type?.toLowerCase().includes("tea") || s.disability_type?.toLowerCase().includes("autis")).length;
  const activePeis = peis.filter((p) => p.status === "ativo").length;
  const pcdWithoutPei = students.filter((s) => !peiSet.has(s.id)).length;
  const aeeSessions = aee.length;
  const goalsAchieved = goals.filter((g) => g.progress_status === "alcançada").length;
  const goalsTotal = goals.length;
  const avgScore = metricsQuery.data?.length
    ? Math.round((metricsQuery.data.reduce((a, m: any) => a + (m.inclusion_score || 0), 0) / metricsQuery.data.length) * 10) / 10
    : 0;

  // Disability distribution for PieChart
  const disabilityDist = useMemo(() => {
    const counts: Record<string, number> = {};
    profiles.forEach((p: any) => {
      (p.disability_categories || []).forEach((cat: string) => {
        counts[cat] = (counts[cat] || 0) + 1;
      });
    });
    // Fallback to disability_type from students
    students.forEach((s: any) => {
      if (!profileMap.has(s.id) && s.disability_type) {
        counts[s.disability_type] = (counts[s.disability_type] || 0) + 1;
      }
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [profiles, students, profileMap]);

  // Filter students
  const filtered = useMemo(() => {
    return students.filter((s: any) => {
      if (search && !s.full_name?.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterSchool !== "all" && s.school_id !== filterSchool) return false;
      if (filterPei === "with" && !peiSet.has(s.id)) return false;
      if (filterPei === "without" && peiSet.has(s.id)) return false;
      if (filterMediator === "with" && !profileMap.get(s.id)?.needs_mediator) return false;
      if (filterMediator === "without" && profileMap.get(s.id)?.needs_mediator) return false;
      return true;
    });
  }, [students, search, filterSchool, filterPei, filterMediator, peiSet, profileMap]);

  const handleExportCsv = () => {
    exportToCsv("alunos-pcd.csv", ["Nome", "Escola", "Diagnóstico", "Tem PEI", "Tem AEE", "Mediador"], filtered.map((s: any) => {
      const inc = profileMap.get(s.id);
      return [s.full_name, (s as any).schools?.name || "", inc?.primary_diagnosis || s.disability_type || "", peiSet.has(s.id) ? "Sim" : "Não", aeeSet.has(s.id) ? "Sim" : "Não", inc?.needs_mediator ? inc.mediator_name || "Sim" : "Não"];
    }));
  };

  const handleExportPdf = () => {
    exportToPdf({
      title: "Alunos PcD/TEA", filename: "alunos-pcd.pdf", headers: ["Nome", "Escola", "Diagnóstico", "PEI", "AEE", "Mediador"],
      rows: filtered.map((s: any) => {
        const inc = profileMap.get(s.id);
        return [s.full_name, (s as any).schools?.name || "", inc?.primary_diagnosis || s.disability_type || "", peiSet.has(s.id) ? "Sim" : "Não", aeeSet.has(s.id) ? "Sim" : "Não", inc?.needs_mediator ? "Sim" : "Não"];
      }),
    });
  };

  const isLoading = studentsQuery.isLoading || profilesQuery.isLoading || peisQuery.isLoading;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h3 className="text-lg font-semibold">Painel de Inclusão</h3>
        {isMaster && (
          <Button onClick={() => calculateMutation.mutate()} disabled={calculateMutation.isPending} variant="outline" className="gap-2">
            <RefreshCw className={`h-4 w-4 ${calculateMutation.isPending ? "animate-spin" : ""}`} />
            Calcular Indicadores
          </Button>
        )}
      </div>

      {/* 6 Metric Cards */}
      <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricKPICard 
          label="Alunos PcD/TEA" 
          value={totalPcd.toString()} 
          icon={Users}
          trend={{ value: Math.round((totalTea / Math.max(1, totalPcd)) * 100), isPositive: true }}
          color="indigo"
        />
        <MetricKPICard 
          label="PEIs Ativos" 
          value={activePeis.toString()} 
          icon={FileText}
          trend={{ value: totalPcd > 0 ? Math.round((activePeis / totalPcd) * 100) : 0, isPositive: true }}
          color="emerald"
        />
        <MetricKPICard 
          label="PcD SEM PEI" 
          value={pcdWithoutPei.toString()} 
          icon={AlertTriangle}
          trend={{ value: totalPcd > 0 ? Math.round((pcdWithoutPei / totalPcd) * 100) : 0, isPositive: false }}
          color="rose"
        />
        <MetricKPICard 
          label="Sessões AEE" 
          value={aeeSessions.toString()} 
          icon={BookOpen}
          color="slate"
        />
        <MetricKPICard 
          label="Metas Alcançadas" 
          value={`${goalsAchieved}/${goalsTotal}`}
          icon={Target}
          trend={{ value: goalsTotal > 0 ? Math.round((goalsAchieved / goalsTotal) * 100) : 0, isPositive: true }}
          color="emerald"
        />
        <MetricKPICard 
          label="Índice Inclusão" 
          value={`${avgScore}%`} 
          icon={BarChart3}
          trend={{ value: 5, isPositive: true }}
          color="amber"
        />
      </div>

      {/* Legal alert */}
      {pcdWithoutPei > 0 && (
        <Card className="border-destructive bg-destructive/5">
          <CardContent className="pt-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-destructive">ATENÇÃO — Conformidade Legal</p>
                <p className="text-sm text-muted-foreground mt-1">
                  <strong>{pcdWithoutPei} aluno(s)</strong> PcD/TEA estão SEM Plano Educacional Individualizado. A <strong>Lei 13.146/2015</strong> e o <strong>Decreto 12.773/2025</strong> determinam que TODA escola deve elaborar PEI para alunos da educação especial. <strong>Prazo legal: 30 dias após a matrícula.</strong>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts Row */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* PieChart - Disability Distribution */}
        {disabilityDist.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-sm">Distribuição por Tipo de Deficiência</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={disabilityDist} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, value }) => `${name}: ${value}`}>
                    {disabilityDist.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* BarChart - School ranking */}
        {(metricsQuery.data || []).length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-sm">Score de Inclusão por Escola</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={(metricsQuery.data || []).slice(0, 8).map((m: any) => ({ name: (m as any).schools?.name?.substring(0, 12) || "Escola", score: m.inclusion_score || 0, pei: m.pcd_with_pei || 0, semPei: m.pcd_without_pei || 0 }))} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                  <RechartsTooltip />
                  <Legend />
                  <Bar dataKey="score" name="Score" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Student Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
            <CardTitle className="text-sm">Alunos PcD/TEA da Rede</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleExportCsv} className="gap-1"><Download className="h-3 w-3" /> CSV</Button>
              <Button variant="outline" size="sm" onClick={handleExportPdf} className="gap-1"><Download className="h-3 w-3" /> PDF</Button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input placeholder="Buscar aluno..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 h-8 text-sm" />
            </div>
            <Select value={filterSchool} onValueChange={setFilterSchool}>
              <SelectTrigger className="w-[160px] h-8 text-sm"><SelectValue placeholder="Escola" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as escolas</SelectItem>
                {(schoolsQuery.data || []).map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterPei} onValueChange={setFilterPei}>
              <SelectTrigger className="w-[120px] h-8 text-sm"><SelectValue placeholder="PEI" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="with">Com PEI</SelectItem>
                <SelectItem value="without">Sem PEI</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterMediator} onValueChange={setFilterMediator}>
              <SelectTrigger className="w-[130px] h-8 text-sm"><SelectValue placeholder="Mediador" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="with">Com mediador</SelectItem>
                <SelectItem value="without">Sem mediador</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <QueryStateHandler isLoading={isLoading} isError={!!studentsQuery.error} isEmpty={filtered.length === 0} emptyMessage="Nenhum aluno encontrado">
            <div className="rounded-md border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Escola</TableHead>
                    <TableHead>Diagnóstico</TableHead>
                    <TableHead className="text-center">PEI</TableHead>
                    <TableHead className="text-center">AEE</TableHead>
                    <TableHead className="text-center">Mediador</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.slice(0, 50).map((s: any) => {
                    const inc = profileMap.get(s.id);
                    const hasPei = peiSet.has(s.id);
                    const hasAee = aeeSet.has(s.id);
                    return (
                      <TableRow key={s.id}>
                        <TableCell className="font-medium">{s.full_name}</TableCell>
                        <TableCell className="text-sm">{(s as any).schools?.name}</TableCell>
                        <TableCell>
                          <span className="text-sm">{inc?.primary_diagnosis || s.disability_type || "—"}</span>
                          {inc?.tea_support_level && <Badge variant="outline" className="ml-1 text-xs">{inc.tea_support_level}</Badge>}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={hasPei ? "default" : "destructive"} className="text-xs">{hasPei ? "✓" : "✗"}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={hasAee ? "default" : "secondary"} className="text-xs">{hasAee ? "✓" : "—"}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          {inc?.needs_mediator ? (
                            <Badge variant="default" className="text-xs">✓ {inc.mediator_name?.split(" ")[0] || ""}</Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            {filtered.length > 50 && <p className="text-xs text-muted-foreground mt-2">Exibindo 50 de {filtered.length} alunos</p>}
          </QueryStateHandler>
        </CardContent>
      </Card>
    </div>
  );
};

export default InclusionMetricsTab;
