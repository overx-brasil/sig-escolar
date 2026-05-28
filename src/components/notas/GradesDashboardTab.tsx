import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { TrendingUp, Users, Award, AlertTriangle, Sparkles, LayoutDashboard, Filter, ChevronRight, Activity, Percent } from "lucide-react";
import QueryStateHandler from "@/components/QueryStateHandler";
import { cn } from "@/lib/utils";

const PIE_COLORS = ["#8b5cf6", "#6366f1", "#f59e0b", "#ef4444"];

const GradesDashboardTab = () => {
  const [filterSchool, setFilterSchool] = useState("all");

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-grades-dash"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      return data || [];
    },
  });

  const gradesQuery = useQuery({
    queryKey: ["grades-dashboard-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("grades")
        .select("student_id, class_id, subject_id, evaluation_period, grade_value, recovery_grade, final_grade, final_status, classes(name, school_id, schools(name)), subjects(name)")
        .order("evaluation_period");
      if (error) throw error;
      return (data || []) as any[];
    },
  });

  const grades = gradesQuery.data || [];

  const filtered = useMemo(() => {
    if (filterSchool === "all") return grades;
    return grades.filter((g: any) => g.classes?.school_id === filterSchool);
  }, [grades, filterSchool]);

  const stats = useMemo(() => {
    if (!filtered.length) return { avg: 0, approved: 0, recovery: 0, failing: 0, total: 0 };
    const withGrade = filtered.filter((g: any) => g.grade_value !== null);
    const avg = withGrade.length ? withGrade.reduce((a: number, g: any) => a + (g.grade_value || 0), 0) / withGrade.length : 0;
    const approved = filtered.filter((g: any) => g.final_status === "Aprovado").length;
    const recovery = filtered.filter((g: any) => g.final_status === "Recuperação").length;
    const failing = filtered.filter((g: any) => g.final_status === "Em Curso" && g.grade_value !== null && g.grade_value < 5).length;
    return { avg: Math.round(avg * 10) / 10, approved, recovery, failing, total: filtered.length };
  }, [filtered]);

  const periodData = useMemo(() => {
    const periods = ["1º Bimestre", "2º Bimestre", "3º Bimestre", "4º Bimestre"];
    return periods.map(p => {
      const periodGrades = filtered.filter((g: any) => g.evaluation_period === p && g.grade_value !== null);
      const avg = periodGrades.length ? periodGrades.reduce((a: number, g: any) => a + g.grade_value, 0) / periodGrades.length : 0;
      return { name: p.replace(" Bimestre", "º Bim"), média: Math.round(avg * 10) / 10, alunos: periodGrades.length };
    });
  }, [filtered]);

  const statusData = useMemo(() => {
    const withStatus = filtered.filter((g: any) => g.grade_value !== null);
    const approved = withStatus.filter((g: any) => (g.final_grade || g.grade_value) >= 7).length;
    const recovery = withStatus.filter((g: any) => { const v = g.final_grade || g.grade_value; return v >= 5 && v < 7; }).length;
    const failing = withStatus.filter((g: any) => (g.final_grade || g.grade_value) < 5).length;
    return [
      { name: "Aprovado (≥7)", value: approved },
      { name: "Recuperação (5-6.9)", value: recovery },
      { name: "Atenção (3-4.9)", value: withStatus.length - approved - recovery - failing },
      { name: "Crítico (<3)", value: failing },
    ].filter(d => d.value > 0);
  }, [filtered]);

  const subjectAvgs = useMemo(() => {
    const map = new Map<string, { name: string; sum: number; count: number }>();
    filtered.forEach((g: any) => {
      if (g.grade_value === null || !g.subjects?.name) return;
      const entry = map.get(g.subjects.name) || { name: g.subjects.name, sum: 0, count: 0 };
      entry.sum += g.grade_value;
      entry.count++;
      map.set(g.subjects.name, entry);
    });
    return Array.from(map.values())
      .map(e => ({ name: e.name, média: Math.round((e.sum / e.count) * 10) / 10 }))
      .sort((a, b) => b.média - a.média);
  }, [filtered]);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-center gap-6 bg-white/50 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium">
        <div className="flex items-center gap-4">
           <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center text-primary shadow-inner">
              <LayoutDashboard className="h-6 w-6" />
           </div>
           <div className="flex flex-col">
              <h3 className="text-sm font-black text-foreground uppercase tracking-widest leading-none">Insight de Performance Acadêmica</h3>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1 opacity-60">Analytics Geral — Ciclo Letivo 2026</p>
           </div>
        </div>
        <Select value={filterSchool} onValueChange={setFilterSchool}>
          <SelectTrigger className="h-14 w-full md:w-[280px] bg-white/60 border-primary/5 rounded-2xl font-black text-xs uppercase tracking-widest px-6 shadow-sm hover:border-primary/20 transition-all">
            <div className="flex items-center gap-3">
               <Filter className="h-4 w-4 text-primary/60" />
               <SelectValue placeholder="Jurisdição Escolar" />
            </div>
          </SelectTrigger>
          <SelectContent className="rounded-2xl border-primary/10 shadow-premium p-1">
            <SelectItem value="all" className="rounded-xl font-bold text-[10px] py-3 uppercase tracking-widest">Todas as Escolas</SelectItem>
            {schools.map((s: any) => <SelectItem key={s.id} value={s.id} className="rounded-xl font-bold text-[10px] py-3 uppercase tracking-widest">{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <QueryStateHandler isLoading={gradesQuery.isLoading} isError={!!gradesQuery.error} isEmpty={filtered.length === 0} emptyMessage="Nenhum registro acadêmico processado para os parâmetros selecionados.">
        {/* KPI Cards Lucid Art */}
        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-none shadow-premium bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-[2.5rem] p-8 text-white relative overflow-hidden group">
             <div className="relative z-10 flex flex-col gap-1">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Média Geral do Sistema</span>
                <div className="flex items-baseline gap-2">
                   <h4 className="text-4xl font-black tracking-tighter leading-none">{stats.avg.toFixed(1)}</h4>
                   <TrendingUp className="h-5 w-5 text-indigo-200 animate-pulse" />
                </div>
                <p className="text-[10px] font-bold uppercase tracking-widest mt-4 bg-white/20 w-fit px-3 py-1 rounded-full">{stats.total} Amostras Processadas</p>
             </div>
             <Award className="absolute -right-6 -bottom-6 h-32 w-32 opacity-10 group-hover:scale-110 transition-transform" />
          </Card>

          <Card className="border-none shadow-premium bg-white rounded-[2.5rem] p-8 relative overflow-hidden group">
             <div className="flex justify-between items-start">
                <div className="flex flex-col gap-1">
                   <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Taxa de Aprovação</span>
                   <h4 className="text-4xl font-black tracking-tighter leading-none text-emerald-600">{stats.approved}</h4>
                   <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-600/60 mt-4 leading-none">Alunos em Conformidade</p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 group-hover:rotate-6 transition-transform">
                   <Percent className="h-6 w-6" />
                </div>
             </div>
             <div className="absolute bottom-0 left-0 h-1 bg-emerald-500 w-full opacity-10" />
          </Card>

          <Card className="border-none shadow-premium bg-white rounded-[2.5rem] p-8 relative overflow-hidden group">
             <div className="flex justify-between items-start">
                <div className="flex flex-col gap-1">
                   <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Suporte Pedagógico</span>
                   <h4 className="text-4xl font-black tracking-tighter leading-none text-amber-600">{stats.recovery}</h4>
                   <p className="text-[9px] font-bold uppercase tracking-widest text-amber-600/60 mt-4 leading-none">Em Recuperação Paralela</p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 group-hover:rotate-6 transition-transform">
                   <Users className="h-6 w-6" />
                </div>
             </div>
             <div className="absolute bottom-0 left-0 h-1 bg-amber-500 w-full opacity-10" />
          </Card>

          <Card className={cn("border-none shadow-premium bg-white rounded-[2.5rem] p-8 relative overflow-hidden group", stats.failing > 0 && "bg-rose-50 border-rose-100 border text-rose-900")}>
             <div className="flex justify-between items-start">
                <div className="flex flex-col gap-1">
                   <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Alunos Críticos</span>
                   <h4 className={cn("text-4xl font-black tracking-tighter leading-none", stats.failing > 0 ? "text-rose-600" : "text-slate-400")}>{stats.failing}</h4>
                   <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/60 mt-4 leading-none">Rendimento Abaixo de 5.0</p>
                </div>
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center group-hover:rotate-6 transition-transform", stats.failing > 0 ? "bg-rose-500/10 text-rose-600" : "bg-slate-100 text-slate-400")}>
                   <AlertTriangle className="h-6 w-6" />
                </div>
             </div>
             {stats.failing > 0 && <div className="absolute bottom-0 left-0 h-1 bg-rose-500 w-full opacity-20 animate-pulse" />}
          </Card>
        </div>

        {/* Charts Lucid Art Styling */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-8">
            <div className="flex items-center gap-3 mb-8">
               <Activity className="h-5 w-5 text-primary/40" />
               <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Volumetria Bimestral</CardTitle>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={periodData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                <XAxis 
                   dataKey="name" 
                   tick={{ fontSize: 10, fontWeight: 900, fill: "rgba(0,0,0,0.3)" }} 
                   axisLine={false} 
                   tickLine={false}
                   dy={10} 
                />
                <YAxis 
                   domain={[0, 10]} 
                   tick={{ fontSize: 10, fontWeight: 900, fill: "rgba(0,0,0,0.3)" }} 
                   axisLine={false} 
                   tickLine={false}
                   dx={-10}
                />
                <Tooltip 
                   cursor={{ fill: 'rgba(0,0,0,0.02)' }} 
                   contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', fontWeight: 900, fontSize: '10px', textTransform: 'uppercase' }} 
                />
                <Bar dataKey="média" fill="url(#barGradient)" radius={[10, 10, 0, 0]} maxBarSize={40} />
                <defs>
                   <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" />
                      <stop offset="100%" stopColor="#6366f1" />
                   </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-8">
            <div className="flex items-center gap-3 mb-8">
               <Percent className="h-5 w-5 text-primary/40" />
               <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Distribuição Qualitativa</CardTitle>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie 
                   data={statusData} 
                   dataKey="value" 
                   nameKey="name" 
                   cx="50%" 
                   cy="50%" 
                   innerRadius={60}
                   outerRadius={100} 
                   paddingAngle={8}
                   stroke="none"
                >
                  {statusData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', fontWeight: 900, fontSize: '10px' }} />
                <Legend 
                   verticalAlign="bottom" 
                   height={36} 
                   formatter={(v) => <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/60">{v}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </div>

        {/* Horizontal Subject Ranking */}
        {subjectAvgs.length > 0 && (
          <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-10">
            <div className="flex items-center justify-between mb-10">
               <div className="flex items-center gap-3">
                  <Award className="h-5 w-5 text-primary/40" />
                  <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Ranking de Rendimento por Disciplina</CardTitle>
               </div>
               <Badge variant="outline" className="text-[9px] font-black uppercase rounded-full px-4 border-primary/10">Base: BNCC Componentes</Badge>
            </div>
            <ResponsiveContainer width="100%" height={Math.max(300, subjectAvgs.length * 50)}>
              <BarChart data={subjectAvgs} layout="vertical" margin={{ left: 40, right: 40 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(0,0,0,0.05)" />
                <XAxis type="number" domain={[0, 10]} hide />
                <YAxis 
                   dataKey="name" 
                   type="category" 
                   width={140} 
                   tick={{ fontSize: 10, fontWeight: 900, fill: "rgba(0,0,0,0.6)" }} 
                   axisLine={false}
                   tickLine={false}
                />
                <Tooltip cursor={{ fill: 'rgba(0,0,0,0.02)' }} contentStyle={{ borderRadius: '1.5rem' }} />
                <Bar dataKey="média" radius={[0, 20, 20, 0]} maxBarSize={20}>
                   {subjectAvgs.map((entry, index) => (
                      <Cell key={index} fill={entry.média >= 7 ? "#8b5cf6" : entry.média >= 5 ? "#f59e0b" : "#ef4444"} />
                   ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        )}

        {/* Footer Insight */}
        <div className="p-8 rounded-[2rem] bg-indigo-600/5 border border-indigo-600/10 flex items-center gap-6 group">
           <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-indigo-600 shadow-premium shrink-0 animate-pulse">
              <Sparkles className="h-6 w-6" />
           </div>
           <div>
              <h5 className="text-[11px] font-black uppercase tracking-widest text-indigo-900 leading-none">Gabinete de Inteligência Pedagógica</h5>
              <p className="text-xs text-indigo-900/60 font-medium mt-2 leading-relaxed">
                 O painel demonstra a saúde acadêmica sistêmica. Disciplinas com médias abaixo de 6.0 devem ser priorizadas em planos de formação continuada para docentes regentes.
              </p>
           </div>
           <ChevronRight className="h-6 w-6 text-indigo-900/20 ml-auto group-hover:translate-x-2 transition-transform" />
        </div>
      </QueryStateHandler>
    </div>
  );
};

export default GradesDashboardTab;
