import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AcademicYearFilter from "@/components/dashboard/AcademicYearFilter";
import { MetricCard, AlertItem, FinanceProgressCard } from "@/components/dashboard/MetricCard";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, Cell, Legend } from
"recharts";
import {
  useDashboardStats,
  useAttendanceStats,
  useEnrollmentsByLevel,
  useEvasionRate } from
"@/hooks/useDashboardData";
import QualityIndexCard from "@/components/dashboard/QualityIndexCard";
import DropoutRiskCard from "@/components/dashboard/DropoutRiskCard";
import ExternalIndicatorsPanel from "@/components/dashboard/ExternalIndicatorsPanel";
import {
  GraduationCap, School, Users, BookOpen, CheckCircle2,
  AlertTriangle, Shield, Calendar, BarChart3, TrendingUp,
  Bell, DollarSign } from
"lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const BAR_COLORS = ["hsl(207,61%,28%)", "hsl(207,61%,35%)", "hsl(207,50%,45%)", "hsl(200,60%,55%)", "hsl(200,60%,65%)"];

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-32 rounded-xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) =>
        <Skeleton key={i} className="h-28" />
        )}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </div>);

}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg shadow-lg p-3 text-sm">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      {payload.map((p: any, i: number) =>
      <p key={i} className="text-muted-foreground">
          <span className="inline-block w-3 h-3 rounded-full mr-2" style={{ background: p.color }} />
          {p.name}: <span className="font-medium text-foreground">{p.value}</span>
        </p>
      )}
    </div>);

};

export default function SecretariaDashboard() {
  const [academicYear, setAcademicYear] = useState(new Date().getFullYear());
  const { data: stats, isLoading: loadingStats } = useDashboardStats(academicYear);
  const { data: attendance, isLoading: loadingAttendance } = useAttendanceStats(academicYear);
  const { data: enrollments, isLoading: loadingEnrollments } = useEnrollmentsByLevel(academicYear);
  const { data: evasion, isLoading: loadingEvasion } = useEvasionRate(academicYear);

  const isLoading = loadingStats || loadingAttendance || loadingEnrollments || loadingEvasion;

  if (isLoading) return <DashboardSkeleton />;

  const enrollmentsByLevel = enrollments?.enrollmentsByLevel ?? [];
  const enrollmentsBySchool = enrollments?.enrollmentsBySchool ?? [];
  const monthlyData = attendance?.monthlyAttendance ?? [];
  const budgetPrograms = stats?.budgetPrograms ?? [];

  const alerts: {message: string;severity: "critical" | "warning";}[] = [];
  if (attendance && attendance.avgFrequency < 75) {
    alerts.push({ message: `Frequência média da rede está em ${attendance.avgFrequency}% (abaixo de 75%)`, severity: "critical" });
  }
  if (evasion && parseFloat(evasion.evasionRate) > 3) {
    alerts.push({ message: `Taxa de evasão em ${evasion.evasionRate}% (${evasion.evaded} alunos)`, severity: "critical" });
  }
  if (stats && stats.totalClasses === 0) {
    alerts.push({ message: "Nenhuma turma ativa cadastrada", severity: "warning" });
  }
  if (enrollmentsByLevel.length === 0) {
    alerts.push({ message: "Nenhuma matrícula ativa encontrada", severity: "warning" });
  }
  budgetPrograms.forEach((p) => {
    const pct = p.total_budget > 0 ? p.executed_amount / p.total_budget * 100 : 0;
    if (pct >= 90) {
      alerts.push({ message: `${p.name}: execução em ${pct.toFixed(0)}% do orçamento`, severity: "critical" });
    }
  });
  if (alerts.length === 0) {
    alerts.push({ message: "Nenhum alerta no momento — tudo funcionando bem!", severity: "warning" });
  }

  const today = format(new Date(), "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR });

  return (
    <div className="space-y-6">
      {/* Header Executivo */}
      <div className="rounded-xl p-6 md:p-8 text-primary-foreground relative overflow-hidden" style={{ background: "linear-gradient(135deg, hsl(207,61%,28%), hsl(207,50%,45%))" }}>
        <div className="absolute inset-0 opacity-[0.06]">
          <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full border-[3px] border-accent" />
          <div className="absolute bottom-0 left-1/3 w-48 h-48 rounded-full border-[3px] border-primary-foreground" />
        </div>
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-primary-foreground/15 flex items-center justify-center">
              <Shield className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-primary-foreground">Painel da Secretaria de Educação</h1>
              <p className="text-sm opacity-80 capitalize">{today}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg px-3 py-1.5 text-sm font-medium flex items-center gap-2 bg-muted-foreground text-primary">
              <Calendar className="h-4 w-4" />
              Ano Letivo
            </div>
            <AcademicYearFilter value={academicYear} onChange={setAcademicYear} className="w-28 bg-white/15 border-white/20 text-primary-foreground [&>span]:text-primary-foreground" />
          </div>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-3 sm:gap-4">
        <MetricCard
          title="Total de Alunos"
          value={stats?.totalStudents.toLocaleString("pt-BR") ?? "0"}
          iconComponent={GraduationCap}
          gradient="bg-primary"
          borderColor="border-l-primary"
          trend={evasion?.enrollmentTrend} />

        <MetricCard
          title="Escolas Ativas"
          value={stats?.activeSchools ?? 0}
          iconComponent={School}
          gradient="bg-[hsl(207,50%,45%)]"
          borderColor="border-l-[hsl(207,50%,45%)]" />
        
        <MetricCard
          title="Professores"
          value={stats?.totalTeachers ?? 0}
          iconComponent={Users}
          gradient="bg-accent"
          borderColor="border-l-accent" />
        
        <MetricCard
          title="Turmas"
          value={stats?.totalClasses ?? 0}
          iconComponent={BookOpen}
          gradient="bg-[hsl(260,50%,55%)]"
          borderColor="border-l-[hsl(260,50%,55%)]" />
        
        <MetricCard
          title="Frequência Média"
          value={`${attendance?.avgFrequency ?? 0}%`}
          iconComponent={CheckCircle2}
          gradient="bg-success"
          borderColor="border-l-success"
          valueColor="text-success"
          trend={attendance?.frequencyTrend} />
        
        <MetricCard
          title="Taxa de Evasão"
          value={`${evasion?.evasionRate ?? 0}%`}
          iconComponent={AlertTriangle}
          gradient="bg-warning"
          borderColor="border-l-warning"
          valueColor="text-warning"
          trend={evasion?.evasionTrend} />
        
      </div>

      <QualityIndexCard academicYear={academicYear} />
      <DropoutRiskCard />

      {/* Indicadores Oficiais */}
      <ExternalIndicatorsPanel />

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <Card className="shadow-md">
            <CardHeader className="flex flex-row items-center gap-3 pb-2">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <BarChart3 className="h-5 w-5 text-primary" />
              </div>
              <CardTitle className="text-base">Matrículas por Etapa</CardTitle>
            </CardHeader>
            <CardContent>
              {enrollmentsByLevel.length > 0 ?
              <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={enrollmentsByLevel}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="etapa" tick={{ fontSize: 12 }} />
                    <YAxis />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="quantidade" name="Alunos" radius={[6, 6, 0, 0]}>
                      {enrollmentsByLevel.map((_, i) =>
                    <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                    )}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer> :

              <p className="text-muted-foreground text-sm py-8 text-center">Sem dados de matrícula disponíveis</p>
              }
            </CardContent>
          </Card>

          <Card className="shadow-md">
            <CardHeader className="flex flex-row items-center gap-3 pb-2">
              <div className="w-9 h-9 rounded-lg bg-success/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-success" />
              </div>
              <CardTitle className="text-base">Frequência Mensal (%)</CardTitle>
            </CardHeader>
            <CardContent>
              {monthlyData.length > 0 ?
              <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={monthlyData}>
                    <defs>
                      <linearGradient id="gradFreq" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(145,63%,42%)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(145,63%,42%)" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gradAus" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(4,74%,57%)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(4,74%,57%)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="mes" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Area type="monotone" dataKey="frequencia" stroke="hsl(145,63%,42%)" fill="url(#gradFreq)" name="Frequência (%)" strokeWidth={2} />
                    <Area type="monotone" dataKey="ausentes" stroke="hsl(4,74%,57%)" fill="url(#gradAus)" name="Ausências" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer> :

              <p className="text-muted-foreground text-sm py-8 text-center">Sem dados de frequência disponíveis</p>
              }
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="shadow-md">
            <CardHeader className="flex flex-row items-center gap-3 pb-2">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <School className="h-5 w-5 text-primary" />
              </div>
              <CardTitle className="text-base">Alunos por Escola</CardTitle>
            </CardHeader>
            <CardContent>
              {enrollmentsBySchool.length > 0 ?
              <ResponsiveContainer width="100%" height={Math.max(280, enrollmentsBySchool.length * 44)}>
                  <BarChart data={enrollmentsBySchool} layout="vertical" margin={{ left: 20, right: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="value" name="Alunos" radius={[0, 6, 6, 0]} label={{ position: "right", fontSize: 11 }}>
                      {enrollmentsBySchool.map((_, i) =>
                    <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                    )}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer> :

              <p className="text-muted-foreground text-sm py-8 text-center">Sem dados de escola disponíveis</p>
              }
            </CardContent>
          </Card>

          <Card className="shadow-md border-t-4 border-t-destructive">
            <CardHeader className="flex flex-row items-center gap-3 pb-2">
              <div className="w-9 h-9 rounded-lg bg-destructive/10 flex items-center justify-center">
                <Bell className="h-5 w-5 text-destructive" />
              </div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base">Alertas da Rede</CardTitle>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-destructive/10 text-destructive">
                  {alerts.length}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 max-h-[240px] overflow-y-auto">
              {alerts.map((a, i) =>
              <AlertItem key={i} message={a.message} severity={a.severity} />
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {budgetPrograms.length > 0 &&
      <Card className="shadow-md">
          <CardHeader className="flex flex-row items-center gap-3 pb-2">
            <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center">
              <DollarSign className="h-5 w-5 text-accent" />
            </div>
            <CardTitle className="text-base">Painel Financeiro Resumido</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {budgetPrograms.slice(0, 6).map((p) =>
          <FinanceProgressCard
            key={p.id}
            label={p.name}
            current={p.executed_amount}
            total={p.total_budget} />

          )}
          </CardContent>
        </Card>
      }
    </div>);

}