import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LineChart, Line } from "recharts";
import { AlertTriangle, Brain, GitBranch, CheckCircle2, Clock, ShieldAlert } from "lucide-react";
import { differenceInDays, format, subMonths, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { MetricKPICard } from "@/components/dashboard/MetricKPICard";
import { cn } from "@/lib/utils";

const RISK_COLORS: Record<string, string> = {
  baixo: "hsl(142, 71%, 45%)",
  moderado: "hsl(45, 93%, 47%)",
  alto: "hsl(25, 95%, 53%)",
  critico: "hsl(0, 84%, 60%)",
};

const STATUS_LABELS: Record<string, string> = {
  pendente: "Pendente",
  encaminhado: "Encaminhado",
  em_atendimento: "Em Atendimento",
  retorno_escola: "Retorno à Escola",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

export function MentalHealthDashboardTab() {
  const { data: screenings } = useQuery({
    queryKey: ["mental-health-screenings-dash"],
    queryFn: async () => {
      const { data } = await supabase.from("mental_health_screenings").select("*, students(full_name)");
      return data || [];
    },
  });

  const { data: referrals } = useQuery({
    queryKey: ["mental-health-referrals-dash"],
    queryFn: async () => {
      const { data } = await supabase.from("mental_health_referrals").select("*");
      return data || [];
    },
  });

  const { data: totalStudents } = useQuery({
    queryKey: ["total-active-students"],
    queryFn: async () => {
      const { count } = await supabase.from("students").select("id", { count: "exact", head: true }).eq("is_active", true);
      return count || 0;
    },
  });

  const total = screenings?.length || 0;
  const riskDist = ["baixo", "moderado", "alto", "critico"].map((level) => ({
    name: level.charAt(0).toUpperCase() + level.slice(1),
    value: screenings?.filter((s: any) => s.risk_level === level).length || 0,
    color: RISK_COLORS[level],
  }));

  const statusDist = Object.entries(STATUS_LABELS).map(([key, label]) => ({
    name: label,
    value: referrals?.filter((r: any) => r.status === key).length || 0,
  }));

  const criticalCount = screenings?.filter((s: any) => s.risk_level === "critico").length || 0;
  const highCount = screenings?.filter((s: any) => s.risk_level === "alto").length || 0;
  const referralNeeded = screenings?.filter((s: any) => s.referral_needed).length || 0;
  const resolvedCount = referrals?.filter((r: any) => r.status === "concluido").length || 0;
  const totalReferrals = referrals?.length || 0;
  const resolutionRate = totalReferrals > 0 ? Math.round((resolvedCount / totalReferrals) * 100) : 0;

  // Coverage
  const uniqueStudentsScreened = new Set(screenings?.map((s: any) => s.student_id)).size;
  const coverage = totalStudents && totalStudents > 0 ? Math.round((uniqueStudentsScreened / totalStudents) * 100) : 0;

  // Average resolution time
  const resolvedReferrals = referrals?.filter((r: any) => r.status === "concluido" && r.return_date && r.referred_at) || [];
  const avgDays = resolvedReferrals.length > 0
    ? Math.round(resolvedReferrals.reduce((sum: number, r: any) => sum + differenceInDays(new Date(r.return_date), new Date(r.referred_at)), 0) / resolvedReferrals.length)
    : 0;

  // Critical without referral
  const referredStudentIds = new Set(referrals?.map((r: any) => r.student_id) || []);
  const criticalWithoutReferral = screenings?.filter(
    (s: any) => (s.risk_level === "critico" || s.risk_level === "alto") && !referredStudentIds.has(s.student_id)
  ) || [];

  // Time series — last 12 months
  const timeSeries = Array.from({ length: 12 }, (_, i) => {
    const monthDate = subMonths(new Date(), 11 - i);
    const monthStart = startOfMonth(monthDate);
    const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);
    const count = screenings?.filter((s: any) => {
      const d = new Date(s.screening_date);
      return d >= monthStart && d <= monthEnd;
    }).length || 0;
    return {
      month: format(monthDate, "MMM/yy", { locale: ptBR }),
      triagens: count,
    };
  });

  const signFrequency = [
    { name: "Ansiedade", count: screenings?.filter((s: any) => s.anxiety_signs).length || 0 },
    { name: "Declínio acadêm.", count: screenings?.filter((s: any) => s.academic_decline).length || 0 },
    { name: "Insônia", count: screenings?.filter((s: any) => s.sleep_issues).length || 0 },
    { name: "Isolamento", count: screenings?.filter((s: any) => s.social_isolation).length || 0 },
    { name: "Conflito familiar", count: screenings?.filter((s: any) => s.family_conflict).length || 0 },
    { name: "Depressão", count: screenings?.filter((s: any) => s.depression_signs).length || 0 },
    { name: "Apetite", count: screenings?.filter((s: any) => s.appetite_changes).length || 0 },
    { name: "Bullying (vítima)", count: screenings?.filter((s: any) => s.bullying_victim).length || 0 },
  ].sort((a, b) => b.count - a.count);

  return (
    <div className="space-y-6">
      {/* Critical alerts */}
      {criticalCount > 0 && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-destructive animate-pulse" />
          <span className="text-sm font-medium text-destructive">
            {criticalCount} caso(s) crítico(s) identificado(s) — encaminhamento urgente necessário
          </span>
        </div>
      )}

      {criticalWithoutReferral.length > 0 && (
        <div className="bg-orange-50 border border-orange-300 rounded-lg p-4 space-y-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-orange-600" />
            <span className="text-sm font-semibold text-orange-800">
              {criticalWithoutReferral.length} aluno(s) com risco alto/crítico SEM encaminhamento
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {criticalWithoutReferral.slice(0, 8).map((s: any) => (
              <Badge key={s.id} variant="outline" className="text-xs border-orange-300 text-orange-800">
                {s.students?.full_name || "Aluno"}
              </Badge>
            ))}
            {criticalWithoutReferral.length > 8 && (
              <Badge variant="outline" className="text-xs">+{criticalWithoutReferral.length - 8} mais</Badge>
            )}
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <MetricKPICard
          label="Triagens Realizadas"
          value={total.toString()}
          icon={Brain}
          trend={{ value: 8, isPositive: true }}
          color="indigo"
        />
        <MetricKPICard
          label="Casos de Risco"
          value={(highCount + criticalCount).toString()}
          icon={AlertTriangle}
          trend={{ value: 2, isPositive: false }}
          color="rose"
        />
        <MetricKPICard
          label="Encaminhamentos"
          value={totalReferrals.toString()}
          icon={GitBranch}
          trend={{ value: 15, isPositive: true }}
          color="blue"
        />
        <MetricKPICard
          label="Taxa de Resolução"
          value={`${resolutionRate}%`}
          icon={CheckCircle2}
          trend={{ value: 5, isPositive: true }}
          color="emerald"
        />
        <MetricKPICard
          label="Cobertura da Rede"
          value={`${coverage}%`}
          icon={ShieldAlert}
          trend={{ value: 3, isPositive: true }}
          color="amber"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] p-6 group hover:bg-white transition-all overflow-hidden relative border border-primary/5">
          <CardHeader>
            <CardTitle className="text-lg font-black text-slate-950 tracking-tighter uppercase">Nível de Risco Socioemocional</CardTitle>
            <p className="text-[10px] font-black text-indigo-600/40 uppercase tracking-widest italic">Distribuição por Gravidade</p>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie 
                    data={riskDist} 
                    dataKey="value" 
                    nameKey="name" 
                    cx="50%" 
                    cy="50%" 
                    innerRadius={60}
                    outerRadius={90} 
                    stroke="none"
                    paddingAngle={5}
                  >
                    {riskDist.map((entry, i) => (
                      <Cell key={i} fill={entry.color} className="outline-none hover:opacity-80 transition-opacity cursor-pointer" />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend 
                    verticalAlign="bottom" 
                    align="center"
                    iconType="circle"
                    formatter={(value) => <span className="text-[9px] font-black text-slate-950/60 uppercase tracking-widest">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] p-6 group hover:bg-white transition-all overflow-hidden relative border border-primary/5">
          <CardHeader>
            <CardTitle className="text-lg font-black text-slate-950 tracking-tighter uppercase">Fluxo de Triagens</CardTitle>
            <p className="text-[10px] font-black text-indigo-600/40 uppercase tracking-widest italic">Histórico de 12 Meses</p>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeSeries}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(79, 70, 229, 0.05)" />
                  <XAxis 
                    dataKey="month" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 9, fontWeight: 900, fill: "rgba(79, 70, 229, 0.4)" }} 
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 9, fontWeight: 900, fill: "rgba(79, 70, 229, 0.4)" }}
                  />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="triagens" 
                    stroke="#4f46e5" 
                    strokeWidth={4} 
                    dot={{ r: 4, fill: "#4f46e5", strokeWidth: 2, stroke: "#fff" }} 
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] p-6 group hover:bg-white transition-all overflow-hidden relative border border-primary/5">
          <CardHeader>
            <CardTitle className="text-lg font-black text-slate-950 tracking-tighter uppercase">Sinais de Atenção</CardTitle>
            <p className="text-[10px] font-black text-indigo-600/40 uppercase tracking-widest italic">Manifestações Mais Frequentes</p>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={signFrequency} layout="vertical" margin={{ left: 20 }}>
                  <defs>
                    <linearGradient id="colorSigns" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(79, 70, 229, 0.05)" />
                  <XAxis 
                    type="number" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 9, fontWeight: 900, fill: "rgba(79, 70, 229, 0.4)" }}
                  />
                  <YAxis 
                    type="category" 
                    dataKey="name" 
                    width={100} 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 9, fontWeight: 900, fill: "rgba(79, 70, 229, 0.6)" }}
                  />
                  <Tooltip />
                  <Bar dataKey="count" fill="url(#colorSigns)" radius={[0, 6, 6, 0]} barSize={12} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] p-6 group hover:bg-white transition-all overflow-hidden relative border border-primary/5">
          <CardHeader>
            <CardTitle className="text-lg font-black text-slate-950 tracking-tighter uppercase">Rede de Apoio</CardTitle>
            <p className="text-[10px] font-black text-indigo-600/40 uppercase tracking-widest italic">Status dos Encaminhamentos Externos</p>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusDist}>
                  <defs>
                    <linearGradient id="colorStatus" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.2}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(79, 70, 229, 0.05)" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 9, fontWeight: 900, fill: "rgba(79, 70, 229, 0.4)" }}
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 9, fontWeight: 900, fill: "rgba(79, 70, 229, 0.4)" }}
                  />
                  <Tooltip />
                  <Bar dataKey="value" fill="url(#colorStatus)" radius={[6, 6, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
