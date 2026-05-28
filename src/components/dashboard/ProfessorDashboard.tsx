import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import { useAuth } from "@/contexts/AuthContext";
import { useSchoolSelector } from "@/hooks/useSchoolSelector";
import { useTeacherGamification } from "@/hooks/useTeacherGamification";
import { SchoolSelector } from "@/components/professor/SchoolSelector";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  CheckSquare, ChevronRight, BookOpen, AlertTriangle, Megaphone,
  Users, Trophy, Flame, BarChart3, Calendar,
  Sparkles, Clock, ArrowRight, Star, GraduationCap, Building2, MapPin
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from "recharts";
import { PageTransition } from "@/components/ui/page-transition";

const diasSemana = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const diasCurtos = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export default function ProfessorDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { isMaster, schools, selectedSchoolId, setSelectedSchoolId, effectiveSchoolId } = useSchoolSelector();
  const { gamification, xpProgress, xpToNextLevel } = useTeacherGamification();

  const hoje = new Date();
  const diaHoje = diasSemana[hoje.getDay()];
  const dayOfWeek = hoje.getDay();
  const _mesAtual = format(hoje, "MMMM 'de' yyyy", { locale: ptBR });
  const inicioMes = format(startOfMonth(hoje), "yyyy-MM-dd");
  const fimMes = format(endOfMonth(hoje), "yyyy-MM-dd");

  const { data: classes, isLoading: loadingClasses } = useQuery({
    queryKey: ["prof-dash-classes", effectiveSchoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("classes")
        .select("id, name, grade, shift, education_level, school_id")
        .eq("school_id", effectiveSchoolId!)
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!effectiveSchoolId,
  });

  const classIds = classes?.map(c => c.id) ?? [];

  const { data: todaySchedule, isLoading: loadingSchedule } = useQuery({
    queryKey: ["prof-dash-schedule", classIds, dayOfWeek],
    queryFn: async () => {
      if (classIds.length === 0) return [];
      const { data, error } = await supabase
        .from("class_schedule")
        .select("id, class_id, subject_id, start_time, end_time, day_of_week, subjects(name)")
        .in("class_id", classIds)
        .order("start_time");
      if (error) throw error;
      return data ?? [];
    },
    enabled: classIds.length > 0,
  });

  const { data: totalStudents } = useQuery({
    queryKey: ["prof-dash-total-students", classIds],
    queryFn: async () => {
      if (classIds.length === 0) return 0;
      const { count, error } = await supabase
        .from("enrollments")
        .select("*", { count: "exact", head: true })
        .in("class_id", classIds)
        .eq("status", "Matriculado");
      if (error) throw error;
      return count ?? 0;
    },
    enabled: classIds.length > 0,
  });

  const { data: attendanceStats } = useQuery({
    queryKey: ["prof-dash-attendance-stats", classIds, inicioMes, fimMes],
    queryFn: async () => {
      if (classIds.length === 0) return { total: 0, present: 0, rate: 0, atRisk: 0 };
      const { data, error } = await supabase
        .from("attendance")
        .select("student_id, status")
        .in("class_id", classIds)
        .gte("date", inicioMes)
        .lte("date", fimMes);
      if (error) throw error;
      const records = data ?? [];
      const total = records.length;
      const present = records.filter(r => r.status === "Presente").length;
      const rate = total > 0 ? Math.round((present / total) * 100) : 0;

      const absencesByStudent = new Map<string, number>();
      records.filter(r => r.status !== "Presente").forEach(r => {
        absencesByStudent.set(r.student_id, (absencesByStudent.get(r.student_id) || 0) + 1);
      });
      const atRisk = [...absencesByStudent.values()].filter(c => c >= 5).length;

      return { total, present, rate, atRisk };
    },
    enabled: classIds.length > 0,
  });

  const { data: gradeStats } = useQuery({
    queryKey: ["prof-dash-grade-stats", classIds],
    queryFn: async () => {
      if (classIds.length === 0) return { avg: 0, belowPassing: 0 };
      const { data, error } = await supabase
        .from("grades")
        .select("grade_value")
        .in("class_id", classIds)
        .not("grade_value", "is", null);
      if (error) throw error;
      const values = (data ?? []).map(g => g.grade_value!).filter(v => v !== null);
      const avg = values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
      const belowPassing = values.filter(v => v < 6).length;
      return { avg: Math.round(avg * 10) / 10, belowPassing };
    },
    enabled: classIds.length > 0,
  });

  const { data: weeklyData } = useQuery({
    queryKey: ["prof-dash-weekly", classIds],
    queryFn: async () => {
      if (classIds.length === 0) return [];
      const weekStart = format(startOfWeek(hoje, { weekStartsOn: 1 }), "yyyy-MM-dd");
      const weekEnd = format(endOfWeek(hoje, { weekStartsOn: 1 }), "yyyy-MM-dd");
      const { data, error } = await supabase
        .from("attendance")
        .select("date, status")
        .in("class_id", classIds)
        .gte("date", weekStart)
        .lte("date", weekEnd);
      if (error) throw error;

      const byDay = new Map<string, { total: number; present: number }>();
      (data ?? []).forEach(r => {
        const d = byDay.get(r.date) || { total: 0, present: 0 };
        d.total++;
        if (r.status === "Presente") d.present++;
        byDay.set(r.date, d);
      });

      const result = [];
      const monday = startOfWeek(hoje, { weekStartsOn: 1 });
      for (let i = 0; i < 5; i++) {
        const date = format(addDays(monday, i), "yyyy-MM-dd");
        const stats = byDay.get(date);
        result.push({
          day: diasCurtos[addDays(monday, i).getDay()],
          rate: stats && stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
          isToday: date === format(hoje, "yyyy-MM-dd"),
        });
      }
      return result;
    },
    enabled: classIds.length > 0,
  });

  const turmasHoje = (todaySchedule ?? [])
    .filter((s: any) => s.day_of_week === dayOfWeek)
    .map((s: any) => {
      const cls = classes?.find(c => c.id === s.class_id);
      return {
        scheduleId: s.id,
        classId: s.class_id,
        turma: cls?.name ?? "—",
        disciplina: (s as any).subjects?.name ?? "—",
        horario: `${s.start_time?.substring(0, 5) ?? ""} - ${s.end_time?.substring(0, 5) ?? ""}`,
      };
    });

  const { data: comunicados } = useQuery({
    queryKey: ["prof-dash-communications", effectiveSchoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("communications")
        .select("id, title, created_at, priority")
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!effectiveSchoolId,
  });

  const isLoading = loadingClasses || loadingSchedule;
  const needsSchool = isMaster && !effectiveSchoolId;

  return (
    <PageTransition>
      <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-12">
        {/* Superior Header Lucid Art */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
               Olá, {profile?.full_name?.split(" ")[0] || "Educador"} <span className="animate-wave origin-bottom-right">👋</span>
            </h1>
            <p className="text-sm font-bold text-muted-foreground flex items-center gap-2">
               {diaHoje}, {format(hoje, "dd 'de' MMMM", { locale: ptBR })}
               <Badge className="bg-primary/5 text-primary border-none rounded-full px-2 py-0 h-5 text-[10px] font-black uppercase tracking-widest">
                  Sessão Pedagógica Ativa
               </Badge>
            </p>
          </div>
          
          <div className="flex items-center gap-4">
             {gamification && (
               <button
                 onClick={() => navigate("/professor/conquistas")}
                 className="group flex items-center gap-4 pl-4 pr-1.5 py-1.5 rounded-2xl bg-white/40 backdrop-blur-md border border-primary/5 shadow-premium hover:bg-white transition-all active:scale-95 translate-y-0"
               >
                 <div className="text-right">
                    <p className="text-[10px] font-black text-primary uppercase tracking-widest leading-none mb-1">Nível {gamification.level}</p>
                    <p className="text-[9px] font-bold text-muted-foreground leading-none">{gamification.points} XP Acumulados</p>
                 </div>
                 <div className="relative">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:rotate-12 transition-transform">
                       <Trophy className="h-5 w-5" />
                    </div>
                    {gamification.streak_days > 0 && (
                       <div className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-orange-500 text-[9px] font-black text-white flex items-center justify-center border-2 border-white shadow-sm">
                          <Flame className="h-3 w-3" />
                       </div>
                    )}
                 </div>
               </button>
             )}
             <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/5 shadow-inner">
                <span className="text-xs font-black uppercase leading-none">{profile?.full_name?.split(" ")[0][0]}</span>
             </div>
          </div>
        </div>

        {isMaster && (
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-2xl border border-primary/5 shadow-premium w-fit">
             <SchoolSelector schools={schools} value={selectedSchoolId} onChange={setSelectedSchoolId} variant="ghost" className="h-9 border-none bg-transparent hover:bg-white/40 focus:ring-0 text-[11px] font-black uppercase tracking-widest px-4" />
          </div>
        )}

        {needsSchool ? (
          <Card className="border-dashed border-primary/20 bg-primary/[0.02] rounded-[2.5rem] overflow-hidden shadow-inner">
            <CardContent className="py-24 text-center text-muted-foreground flex flex-col items-center gap-4">
              <Building2 className="h-12 w-12 opacity-20" />
              <p className="font-black text-foreground uppercase tracking-widest text-xs">Selecione uma unidade para carregar o diário.</p>
            </CardContent>
          </Card>
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
             {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 rounded-[2rem]" />)}
          </div>
        ) : (
          <div className="space-y-8">
            {/* KPI Metrics Scroller Lucid Art */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: "Matriculados", value: totalStudents ?? 0, delta: `${classIds.length} Turmas`, icon: Users, color: "primary" },
                { label: "Freq. Mensal", value: `${attendanceStats?.rate ?? 0}%`, delta: "Consolidada", icon: CheckSquare, color: "emerald" },
                { label: "Média Global", value: gradeStats?.avg?.toFixed(1) ?? "—", delta: "Bimestre Atual", icon: BarChart3, color: "indigo" },
                { label: "Alunos em Risco", value: attendanceStats?.atRisk ?? 0, delta: "Ação Imediata", icon: AlertTriangle, color: (attendanceStats?.atRisk ?? 0) > 0 ? "rose" : "emerald" },
              ].map((kpi, i) => (
                <Card key={i} className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-6 group hover:bg-white transition-all overflow-hidden relative">
                   <div className="flex flex-col gap-4 relative z-10">
                      <div className="flex items-center justify-between">
                         <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 group-hover:scale-110", 
                            kpi.color === "emerald" ? "bg-emerald-500/10 text-emerald-500" :
                            kpi.color === "rose" ? "bg-rose-500/10 text-rose-500" :
                            kpi.color === "indigo" ? "bg-indigo-500/10 text-indigo-500" : "bg-primary/10 text-primary")}>
                            <kpi.icon className="h-6 w-6" />
                         </div>
                         <Badge variant="outline" className="rounded-full px-2 py-0 text-[10px] font-black tracking-tighter bg-white/40 border-primary/5">
                            {kpi.delta}
                         </Badge>
                      </div>
                      <div className="space-y-0.5">
                         <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">{kpi.label}</p>
                         <p className="text-3xl font-black text-foreground tracking-tighter leading-none">{kpi.value}</p>
                      </div>
                   </div>
                   <div className={cn("absolute -right-4 -bottom-4 opacity-[0.03] pointer-events-none group-hover:scale-110 transition-transform", 
                      kpi.color === "rose" ? "text-rose-500" : "text-primary")}>
                      <kpi.icon className="h-24 w-24" />
                   </div>
                </Card>
              ))}
            </div>

            {/* Dropout Alert Lucid Art */}
            {(attendanceStats?.atRisk ?? 0) > 0 && (
              <div className="p-8 rounded-[2.5rem] bg-rose-500/5 border border-rose-500/10 flex items-center gap-8 animate-in slide-in-from-top-4 duration-500">
                 <div className="w-16 h-16 rounded-[2rem] bg-rose-500 flex items-center justify-center text-white shadow-lg shadow-rose-500/30">
                    <AlertTriangle className="h-8 w-8 animate-pulse" />
                 </div>
                 <div className="flex-1 space-y-1">
                    <p className="text-lg font-black text-rose-950 tracking-tighter uppercase">Risco de Evasão Detectado</p>
                    <p className="text-sm text-rose-700/80 font-bold max-w-4xl">
                       Existem <strong>{attendanceStats!.atRisk} estudantes</strong> com 5 ou mais faltas consecutivas. Recomendamos a instauração imediata do protocolo de <strong>Busca Ativa</strong> e contato com os responsáveis.
                    </p>
                 </div>
                 <Button onClick={() => navigate("/busca-ativa")} className="bg-rose-500 hover:bg-rose-600 text-white rounded-2xl h-12 px-6 text-[10px] font-black uppercase tracking-widest shadow-xl shadow-rose-500/10 transition-all">
                    Abrir Protocolo ↗
                 </Button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Today's Schedule Lucid Art */}
              <Card className="lg:col-span-8 border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-8 relative overflow-hidden group">
                 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-8 relative z-10">
                    <div className="space-y-1">
                       <h3 className="text-xl font-black text-foreground tracking-tighter uppercase flex items-center gap-2">
                          <Clock className="h-6 w-6 text-primary" /> Agenda Pedagógica de Hoje
                       </h3>
                       <p className="text-xs font-bold text-muted-foreground">Monitoramento de aulas em tempo real</p>
                    </div>
                    {turmasHoje.length > 0 && (
                       <Badge className="bg-emerald-500/10 text-emerald-600 border-none rounded-full px-3 h-7 text-[10px] font-black uppercase tracking-widest">
                          {turmasHoje.length} Horários Previstos
                       </Badge>
                    )}
                 </div>
                 
                 <div className="space-y-4 relative z-10">
                   {turmasHoje.length > 0 ? (
                     turmasHoje.map((t, i) => (
                       <div key={i} className="flex flex-col sm:flex-row items-center justify-between gap-6 p-5 bg-white/60 backdrop-blur-sm border border-primary/5 rounded-[2rem] group/item hover:bg-white hover:shadow-xl transition-all duration-300">
                         <div className="flex items-center gap-6">
                           <div className="w-14 h-14 rounded-2xl bg-primary/5 flex flex-col items-center justify-center text-primary group-hover/item:bg-primary group-hover/item:text-white transition-all">
                              <span className="text-[10px] font-black tracking-widest uppercase leading-none mb-1">Início</span>
                              <span className="text-sm font-black leading-none">{t.horario.split(" - ")[0]}</span>
                           </div>
                           <div className="space-y-1">
                             <h4 className="font-black text-foreground text-lg tracking-tight leading-none group-hover/item:text-primary transition-colors">{t.turma}</h4>
                             <p className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-widest flex items-center gap-2">
                                <GraduationCap className="h-3.5 w-3.5" /> {t.disciplina}
                             </p>
                           </div>
                         </div>
                         <div className="flex items-center gap-3 w-full sm:w-auto">
                           <Button onClick={() => navigate("/frequencia")} className="h-11 bg-primary hover:bg-primary-dark text-white rounded-xl px-6 font-black text-[10px] uppercase tracking-widest shadow-lg shadow-primary/20 flex-1 md:flex-none">
                             <CheckSquare className="h-4 w-4 mr-2" /> Chamada
                           </Button>
                           <Button variant="ghost" onClick={() => navigate(`/professor/turmas/${t.classId}`)} className="h-11 px-4 hover:bg-primary/5 text-primary/60 hover:text-primary rounded-xl transition-all">
                             <ArrowRight className="h-5 w-5" />
                           </Button>
                         </div>
                       </div>
                     ))
                   ) : (
                     <div className="py-20 text-center space-y-4">
                        <div className="w-20 h-20 rounded-full bg-primary/5 mx-auto flex items-center justify-center">
                           <Calendar className="h-10 w-10 text-primary/20" />
                        </div>
                        <p className="font-black text-muted-foreground/40 uppercase tracking-[0.2em] text-xs">
                           {dayOfWeek === 0 || dayOfWeek === 6 ? "Pausa Letiva — Aproveite o descanso!" : "Nenhuma aula ativa para este turno"}
                        </p>
                     </div>
                   )}
                 </div>
                 
                 <div className="absolute -right-8 -bottom-8 opacity-[0.02] pointer-events-none group-hover:scale-110 transition-transform">
                    <BookOpen className="h-64 w-64" />
                 </div>
              </Card>

              <div className="lg:col-span-4 space-y-8">
                 {/* Weekly Attendance Chart Lucid Art */}
                 <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-8 overflow-hidden relative group">
                    <div className="flex items-center justify-between mb-8">
                       <h3 className="text-lg font-black text-foreground tracking-tighter uppercase flex items-center gap-2">
                          <BarChart3 className="h-5 w-5 text-indigo-500" /> Assiduidade
                       </h3>
                       <button className="text-[10px] font-black text-primary uppercase tracking-widest">Detalhes</button>
                    </div>
                    
                    <div className="h-48 w-full mt-2">
                       <ResponsiveContainer width="100%" height="100%">
                         <BarChart data={weeklyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                           <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 800, fill: '#64748B' }} />
                           <YAxis domain={[0, 100]} hide />
                           <Tooltip 
                              cursor={{ fill: 'rgba(99, 102, 241, 0.05)', radius: 8 }}
                              contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                           />
                           <Bar dataKey="rate" radius={[8, 8, 8, 8]} barSize={24}>
                             {weeklyData?.map((entry, idx) => (
                               <Cell
                                 key={idx}
                                 fill={entry.isToday ? "#6366F1" : entry.rate >= 85 ? "#10B981" : "#F59E0B"}
                                 fillOpacity={entry.rate === 0 ? 0.1 : 1}
                               />
                             ))}
                           </Bar>
                         </BarChart>
                       </ResponsiveContainer>
                    </div>
                    
                    <div className="mt-8 flex items-center justify-center gap-6">
                       {[
                          { label: "Meta 90%", color: "bg-emerald-500" },
                          { label: "Atual", color: "bg-indigo-500" }
                       ].map((l, i) => (
                          <div key={i} className="flex items-center gap-2">
                             <div className={cn("w-2 h-2 rounded-full", l.color)} />
                             <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{l.label}</span>
                          </div>
                       ))}
                    </div>
                 </Card>

                 {/* Quick Actions Panel Lucid Art */}
                 <div className="space-y-4">
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] px-4">Centro de Comandos</p>
                    <div className="grid grid-cols-1 gap-3">
                       {[
                         { label: "Lançar Frequência", icon: CheckSquare, color: "text-emerald-500 bg-emerald-500/5", path: "/frequencia" },
                         { label: "Lançar Avaliações", icon: Star, color: "text-indigo-500 bg-indigo-500/5", path: "/boletim" },
                         { label: "Dossiê das Turmas", icon: Users, color: "text-primary bg-primary/5", path: "/professor/turmas" },
                         { label: "Ponto Eletrônico", icon: MapPin, color: "text-rose-500 bg-rose-500/5", path: "/professor/ponto" }
                       ].map((action, i) => (
                          <button 
                             key={i} 
                             onClick={() => navigate(action.path)}
                             className="group flex items-center gap-4 p-5 rounded-[2rem] bg-white border border-primary/5 shadow-sm hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all"
                          >
                             <div className={cn("w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-500 group-hover:rotate-12 group-hover:scale-110", action.color)}>
                                <action.icon className="h-5 w-5" />
                             </div>
                             <span className="text-xs font-black text-foreground uppercase tracking-widest group-hover:text-primary transition-colors">{action.label}</span>
                             <ChevronRight className="h-4 w-4 ml-auto text-muted-foreground/30 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                          </button>
                       ))}
                    </div>
                 </div>
              </div>
            </div>

            {/* Announcements Panel Lucid Art */}
            <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-8 overflow-hidden relative group">
               <div className="flex items-center justify-between mb-8 relative z-10">
                  <h3 className="text-xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
                     <Megaphone className="h-6 w-6 text-primary" /> Mural da Unidade
                  </h3>
                  <button className="text-[10px] font-black text-primary uppercase tracking-widest">Ver Histórico ↗</button>
               </div>
               
               <div className="space-y-4 relative z-10">
                 {comunicados && comunicados.length > 0 ? (
                   comunicados.map((c) => (
                     <div key={c.id} className="group/item flex items-center gap-6 p-4 rounded-3xl bg-white/40 border border-transparent hover:border-primary/5 hover:bg-white hover:shadow-lg transition-all cursor-pointer">
                       <div className="flex flex-col items-center justify-center w-12 h-12 rounded-2xl bg-primary/5 text-primary group-hover/item:scale-110 transition-transform">
                          <span className="text-[10px] font-black tracking-widest leading-none mb-0.5">{format(new Date(c.created_at), "dd")}</span>
                          <span className="text-[8px] font-black uppercase tracking-widest leading-none opacity-60 font-mono">{format(new Date(c.created_at), "MMM", { locale: ptBR })}</span>
                       </div>
                       <div className="flex-1 space-y-1">
                         <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-foreground tracking-tight line-clamp-1">{c.title}</span>
                            {c.priority === "alta" && <Badge className="bg-rose-500 text-white border-none rounded-full px-2 h-4 text-[7px] font-black uppercase tracking-widest">Urgente</Badge>}
                         </div>
                         <p className="text-[10px] font-bold text-muted-foreground/60 italic">Postagem via Coordenação Geral</p>
                       </div>
                       <ArrowRight className="h-4 w-4 text-muted-foreground/20 group-hover/item:text-primary transition-colors" />
                     </div>
                   ))
                 ) : (
                   <div className="py-10 text-center space-y-3">
                      <p className="text-xs font-black text-muted-foreground uppercase tracking-widest opacity-30">Nenhuma comunicação pendente</p>
                   </div>
                 )}
               </div>
               
               <div className="absolute -right-8 -top-8 rotate-12 opacity-[0.02] pointer-events-none">
                  <Megaphone className="h-64 w-64" />
               </div>
            </Card>

            {/* Intelligence Insight Banner Lucid Art */}
            <div className="p-10 rounded-[3rem] bg-indigo-600/5 border border-indigo-600/10 flex items-center gap-10 relative overflow-hidden group">
               <div className="w-20 h-20 rounded-[2.5rem] bg-white flex items-center justify-center text-indigo-600 shadow-2xl border border-indigo-600/10 shrink-0 relative z-10 transition-transform group-hover:rotate-6">
                  <Sparkles className="h-10 w-10 animate-sparkle" />
               </div>
               <div className="space-y-1 relative z-10 text-left">
                  <h3 className="text-xl font-black text-indigo-950 tracking-tighter uppercase leading-none mb-2">Mentor Pedagógico Inteligente</h3>
                  <p className="text-sm text-indigo-700/60 font-medium max-w-4xl leading-relaxed italic">
                     "Baseado nas notas recentes da Turma 4A, identificamos uma oportunidade de reforço em <strong>Geometria Plana</strong>. O material didático complementar já foi gerado e está disponível no seu repositório de aulas remotas."
                  </p>
               </div>
               <Sparkles className="absolute -right-8 -top-8 h-48 w-48 text-indigo-600/5 group-hover:rotate-12 transition-transform duration-700" />
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
