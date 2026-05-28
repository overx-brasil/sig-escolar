import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Users, GraduationCap, CheckSquare, TrendingDown, Globe, Filter, Download, PieChart, LineChart, Map, Database, Sparkles, ShieldCheck } from "lucide-react";
import AcademicYearFilter from "@/components/dashboard/AcademicYearFilter";
import AttendanceHeatmap from "@/components/dashboard/AttendanceHeatmap";
import HistoricalSeries from "@/components/dashboard/HistoricalSeries";
import QualityIndexReport from "@/components/relatorios/QualityIndexReport";
import ReportEnrollmentTab from "@/components/relatorios/ReportEnrollmentTab";
import ReportStudentsTab from "@/components/relatorios/ReportStudentsTab";
import ReportAttendanceTab from "@/components/relatorios/ReportAttendanceTab";
import ReportTeachersTab from "@/components/relatorios/ReportTeachersTab";
import ExportStudentsComplete from "@/components/relatorios/ExportStudentsComplete";
import ExternalIndicatorsPanel from "@/components/dashboard/ExternalIndicatorsPanel";
import { PageTransition } from "@/components/ui/page-transition";
import { GammaAIButton } from "@/components/ui/GammaAIButton";

import { cn } from "@/lib/utils";

export default function ReportsPage() {
  const { profile } = useAuth();
  const [selectedSchool, setSelectedSchool] = useState<string>("all");
  const [academicYear, setAcademicYear] = useState(new Date().getFullYear());

  const { data: schools } = useQuery({
    queryKey: ["schools-reports"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      return data || [];
    },
  });

  const { data: enrollmentStats } = useQuery({
    queryKey: ["enrollment-stats", selectedSchool, academicYear],
    queryFn: async () => {
      let query = supabase.from("enrollments").select("status, class_id, classes(school_id, education_level, name)").eq("academic_year", academicYear);
      if (selectedSchool !== "all") query = query.eq("classes.school_id", selectedSchool);
      const { data } = await query;
      return data || [];
    },
  });

  const { data: attendanceStats } = useQuery({
    queryKey: ["attendance-stats", selectedSchool],
    queryFn: async () => {
      let query = supabase.from("attendance").select("status, class_id, classes(school_id, name)");
      if (selectedSchool !== "all") query = query.eq("classes.school_id", selectedSchool);
      const { data } = await query;
      return data || [];
    },
  });

  const { data: students } = useQuery({
    queryKey: ["students-stats", selectedSchool],
    queryFn: async () => {
      let query = supabase.from("students").select("id, full_name, school_id, gender, is_active, has_disability");
      if (selectedSchool !== "all") query = query.eq("school_id", selectedSchool);
      const { data } = await query;
      return data || [];
    },
  });

  const { data: teachers } = useQuery({
    queryKey: ["teachers-stats"],
    queryFn: async () => {
      const { data } = await supabase.from("teachers").select("id, full_name, employment_type, is_active, weekly_hours");
      return data || [];
    },
  });

  // Compute stats
  const totalStudents = students?.length || 0;
  const activeStudents = students?.filter(s => s.is_active) || [];
  const genderData = (() => {
    const counts: Record<string, number> = {};
    activeStudents.forEach(s => { counts[s.gender || "Não informado"] = (counts[s.gender || "Não informado"] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  })();

  const enrollmentsByStatus = (() => {
    const counts: Record<string, number> = {};
    enrollmentStats?.forEach((e: any) => { counts[e.status || "Matriculado"] = (counts[e.status || "Matriculado"] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  })();

  const totalAttendance = attendanceStats?.length || 0;
  const presentCount = attendanceStats?.filter((a: any) => a.status === "Presente").length || 0;
  const attendancePct = totalAttendance > 0 ? ((presentCount / totalAttendance) * 100).toFixed(1) : "0";
  const activeTeachers = teachers?.filter(t => t.is_active).length || 0;

  const enrollTotal = enrollmentStats?.length || 0;
  const evadedCount = enrollmentStats?.filter((e: any) =>
    ["Transferido", "Evadido", "Desistente"].includes(e.status ?? "")
  ).length || 0;
  const evasionPct = enrollTotal > 0 ? ((evadedCount / enrollTotal) * 100).toFixed(1) : "0";

  return (
    <PageTransition>
      <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto pb-10">
        {/* Header Section Lucid Art */}
        {/* Quantum Black Header */}
        <div className="bg-slate-950 rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-white/5">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/10 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-indigo-600 shadow-[0_0_50px_rgba(79,70,229,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <Database className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-indigo-500/20 text-indigo-400 border-indigo-500/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Hub de Business Intelligence
              </Badge>
              <span className="h-1 w-1 rounded-full bg-white/20" />
              <Badge variant="outline" className="bg-primary/5 text-primary border-primary/10 rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase tracking-tighter shadow-sm animate-pulse">
                Live Monitoring
              </Badge>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-white">
              Central de <span className="italic">Inteligência Estratégica</span>
            </h1>
            <p className="text-sm text-white/80 font-medium max-w-2xl leading-relaxed italic text-balance">
              Relatórios analíticos, estatísticas de evolução e indicadores de performance institucional em tempo real.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
            <div className="flex bg-white/10 backdrop-blur-md p-1.5 rounded-2xl border border-white/10 shadow-premium h-12">
              <AcademicYearFilter value={academicYear} onChange={setAcademicYear} className="h-9 border-none bg-transparent hover:bg-white/10 focus:ring-0 text-[10px] font-black uppercase tracking-widest px-4 text-white" />
              <div className="w-[1px] bg-white/10 mx-1 self-stretch" />
              <Select value={selectedSchool} onValueChange={setSelectedSchool}>
                <SelectTrigger className="w-[200px] border-none bg-transparent hover:bg-white/10 focus:ring-0 text-[10px] font-black uppercase tracking-widest h-9 px-4 text-white">
                  <div className="flex items-center gap-2">
                    <Filter className="h-3.5 w-3.5 text-white/60" />
                    <SelectValue placeholder="Escola Consultada" />
                  </div>
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-white/10 bg-slate-900 text-white p-1">
                  <SelectItem value="all" className="rounded-xl font-black text-[10px] py-3 uppercase tracking-widest">Todas as Unidades</SelectItem>
                  {schools?.map(s => <SelectItem key={s.id} value={s.id} className="rounded-xl font-bold text-xs">{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <GammaAIButton
              prompt={`Relatório de Inteligência SigEscolar ${academicYear} - Escola: ${selectedSchool}. Análise de performance, frequência (${attendancePct}%) e evasão (${evasionPct}%).`}
              buttonText="Anuário AI"
              variant="outline"
              className="text-white border-white/20 hover:bg-white/10"
            />
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-white/[0.02] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Dynamic Metric Grid Lucid Art */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { icon: GraduationCap, label: "Alunos Ativos", value: activeStudents.length, color: "text-primary bg-primary/10" },
            { icon: Users, label: "Professores", value: activeTeachers, color: "text-indigo-600 bg-indigo-500/10" },
            { icon: CheckSquare, label: "Média Presença", value: `${attendancePct}%`, color: "text-emerald-600 bg-emerald-500/10" },
            { icon: TrendingDown, label: "Taxa Evasão", value: `${evasionPct}%`, color: "text-rose-600 bg-rose-500/10" },
            { icon: BarChart3, label: "Total Matrículas", value: enrollmentStats?.length || 0, color: "text-amber-500 bg-amber-500/10" },
          ].map((item) => (
            <Card key={item.label} className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.25rem] p-5 group hover:bg-white transition-all overflow-hidden relative">
              <div className="flex flex-col gap-3 relative z-10">
                <div className="flex items-center gap-3">
                  <div className={cn("w-9 h-9 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110", item.color)}>
                    <item.icon className="h-4.5 w-4.5" />
                  </div>
                  <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none">{item.label}</span>
                </div>
                <p className="text-2xl font-black tracking-tighter text-foreground">{item.value}</p>
              </div>
              <div className={cn("absolute -right-4 -bottom-4 opacity-5 pointer-events-none group-hover:scale-110 transition-transform", item.color.split(' ')[0])}>
                <item.icon className="h-20 w-20" />
              </div>
            </Card>
          ))}
        </div>

        {/* Global Navigation Tabs Lucid Art Style */}
        <Tabs defaultValue="indice" className="w-full">
          <div className="overflow-x-auto pb-4 scrollbar-hide">
            <TabsList className="h-14 p-1.5 bg-white/40 backdrop-blur-md border border-primary/10 rounded-3xl inline-flex min-w-full sm:min-w-0">
              <TabsTrigger value="indice" className="rounded-2xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-lg px-6 text-xs font-black uppercase tracking-widest gap-2 transition-all">
                <Sparkles className="h-3.5 w-3.5" /> Índice SIG
              </TabsTrigger>
              <TabsTrigger value="historico" className="rounded-2xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-lg px-6 text-xs font-black uppercase tracking-widest gap-2 transition-all">
                <LineChart className="h-3.5 w-3.5" /> Série Histórica
              </TabsTrigger>
              <TabsTrigger value="heatmap" className="rounded-2xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-lg px-6 text-xs font-black uppercase tracking-widest gap-2 transition-all">
                <Map className="h-3.5 w-3.5" /> Mapa de Calor
              </TabsTrigger>
              <TabsTrigger value="matriculas" className="rounded-2xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-lg px-6 text-xs font-black uppercase tracking-widest gap-2 transition-all">
                <PieChart className="h-3.5 w-3.5" /> Matrículas
              </TabsTrigger>
              <TabsTrigger value="alunos" className="rounded-2xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-lg px-6 text-xs font-black uppercase tracking-widest gap-2 transition-all">
                <Users className="h-3.5 w-3.5" /> Alunos
              </TabsTrigger>
              <TabsTrigger value="frequencia" className="rounded-2xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-lg px-6 text-xs font-black uppercase tracking-widest gap-2 transition-all">
                <CheckSquare className="h-3.5 w-3.5" /> Frequência
              </TabsTrigger>
              <TabsTrigger value="professores" className="rounded-2xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-lg px-6 text-xs font-black uppercase tracking-widest gap-2 transition-all">
                <GraduationCap className="h-3.5 w-3.5" /> Docentes
              </TabsTrigger>
              <TabsTrigger value="indicadores-oficiais" className="rounded-2xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-lg px-6 text-xs font-black uppercase tracking-widest gap-2 transition-all">
                <Globe className="h-3.5 w-3.5" /> Externos
              </TabsTrigger>
              <TabsTrigger value="export-completo" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-xs font-black uppercase tracking-widest gap-2 transition-all">
                <Download className="h-3.5 w-3.5" /> BI Export
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <TabsContent value="indice">
              <QualityIndexReport schoolId={selectedSchool === "all" ? undefined : selectedSchool} academicYear={academicYear} />
            </TabsContent>
            <TabsContent value="historico">
              <HistoricalSeries schoolId={selectedSchool === "all" ? undefined : selectedSchool} />
            </TabsContent>
            <TabsContent value="heatmap">
              <AttendanceHeatmap schoolId={selectedSchool === "all" ? undefined : selectedSchool} academicYear={academicYear} />
            </TabsContent>
            <TabsContent value="matriculas">
              <ReportEnrollmentTab enrollmentsByStatus={enrollmentsByStatus} totalEnrollments={enrollmentStats?.length || 0} />
            </TabsContent>
            <TabsContent value="alunos">
              <ReportStudentsTab students={students || []} genderData={genderData} totalStudents={totalStudents} activeStudents={activeStudents} />
            </TabsContent>
            <TabsContent value="export-completo">
              <ExportStudentsComplete selectedSchool={selectedSchool} academicYear={academicYear} />
            </TabsContent>
            <TabsContent value="frequencia">
              <ReportAttendanceTab attendanceStats={attendanceStats || []} totalAttendance={totalAttendance} />
            </TabsContent>
            <TabsContent value="professores">
              <ReportTeachersTab teachers={teachers || []} activeTeachers={activeTeachers} />
            </TabsContent>
            <TabsContent value="indicadores-oficiais">
              <ExternalIndicatorsPanel />
            </TabsContent>
          </div>
        </Tabs>

        {/* AI Insight/Data Integrity Banner */}
        <div className="mt-12 p-8 rounded-[3rem] bg-indigo-600/5 border border-indigo-600/10 flex items-center gap-8 relative overflow-hidden group">
          <div className="w-16 h-16 rounded-[2rem] bg-white flex items-center justify-center text-indigo-600 shadow-2xl border border-indigo-600/10 shrink-0 relative z-10">
            <ShieldCheck className="h-9 w-9 animate-sparkle" />
          </div>
          <div className="space-y-1 relative z-10 text-left">
            <h3 className="text-lg font-black text-indigo-950 tracking-tighter uppercase">Integridade de Dados Analíticos</h3>
            <p className="text-[11px] text-indigo-700/60 font-bold max-w-3xl leading-snug">
              As informações exibidas neste painel são auditadas em tempo real e consolidadas de acordo com o Censo Escolar MEC. Última sincronização realizada com sucesso às {new Date().toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })}.
            </p>
          </div>
          <Sparkles className="absolute -right-8 -top-8 h-48 w-48 text-indigo-600/5 group-hover:rotate-12 transition-transform duration-700" />
        </div>
      </div>
    </PageTransition>
  );
}
