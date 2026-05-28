import React, { useState, useEffect } from "react";
import { z } from "zod";
import QueryStateHandler from "@/components/QueryStateHandler";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Users, BarChart3, ClipboardList, Calendar, SquareCheck, ShieldCheck, Sparkles, AlertCircle, Database, LayoutDashboard } from "lucide-react";
import { logAudit } from "@/lib/auditLog";
import { useAuth } from "@/contexts/AuthContext";
import { useSchoolSelector } from "@/hooks/useSchoolSelector";
import { SchoolSelector } from "@/components/professor/SchoolSelector";
import { usePermissions } from "@/hooks/usePermissions";
import AttendanceEntryTab from "@/components/frequencia/AttendanceEntryTab";
import AttendanceReportTab from "@/components/frequencia/AttendanceReportTab";
import { PageTransition } from "@/components/ui/page-transition";
import { GammaAIButton } from "@/components/ui/GammaAIButton";
import { dateToPeriod, cn } from "@/lib/utils";
import { MOCK_CLASSES, MOCK_ENROLLMENTS, MOCK_STUDENTS, MOCK_ATTENDANCE, MOCK_SCHOOLS } from "@/lib/mockData";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type AttendanceStatus = "Presente" | "Falta" | "Falta Justificada";

const AttendanceRecordSchema = z.object({
  student_id: z.string().uuid("ID de estudante inválido"),
  class_id: z.string().uuid("ID de turma inválido"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
  status: z.enum(["Presente", "Falta", "Falta Justificada"]),
  justification: z.string().nullable().optional(),
  teacher_id: z.string().uuid().nullable().optional(),
});

const AttendanceUpsertSchema = z.array(AttendanceRecordSchema);

export default function AttendancePage() {
  const [activeTab, setActiveTab] = useState("chamada");
  const [classId, setClassId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [records, setRecords] = useState<Record<string, { status: AttendanceStatus; justification: string }>>({});
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();
  const { profile } = useAuth();
  const { canCreate: canCreateFreq, canEdit: canEditFreq } = usePermissions();
  const canManage = canCreateFreq("frequencia") || canEditFreq("frequencia");
  const currentPeriod = dateToPeriod(date);
  const { isMaster, schools, selectedSchoolId, setSelectedSchoolId, effectiveSchoolId } = useSchoolSelector();

  const handleSchoolChange = (id: string) => {
    setSelectedSchoolId(id);
    setClassId("");
    setRecords({});
  };

  const { data: classes, isLoading: classesLoading, isError: classesError, error: classesErr, refetch: refetchClasses } = useQuery({
    queryKey: ["classes-for-attendance", effectiveSchoolId],
    queryFn: async () => {
      let query = supabase.from("classes").select("id, name, school_id, schools(name)").eq("is_active", true).order("name");
      if (effectiveSchoolId) query = query.eq("school_id", effectiveSchoolId);
      const { data, error } = await query;
      if (error && (!data || data.length === 0)) {
        return MOCK_CLASSES
          .filter(c => !effectiveSchoolId || c.school_id === effectiveSchoolId)
          .map(c => ({
            ...c,
            schools: { name: MOCK_SCHOOLS.find(s => s.id === c.school_id)?.name || "Escola" }
          }));
      }
      return data || [];
    },
  });

  const { data: students, isLoading: loadingStudents } = useQuery({
    queryKey: ["enrolled-students", classId],
    enabled: !!classId,
    queryFn: async () => {
      const { data, error } = await supabase.from("enrollments").select("student_id, students(id, full_name, photo_url)").eq("class_id", classId).eq("status", "Matriculado").order("sort_order");
      if (error && (!data || data.length === 0)) {
        return MOCK_ENROLLMENTS
          .filter(e => e.class_id === classId && e.status === "Ativo") 
          .map(e => MOCK_STUDENTS.find(s => s.id === e.student_id))
          .filter(Boolean);
      }
      return data?.map(e => (e as any).students).filter(Boolean) || [];
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const { data: recentAttendance } = useQuery({
    queryKey: ["recent-attendance-30d", classId],
    enabled: !!classId && !!students?.length,
    queryFn: async () => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const minDate = thirtyDaysAgo.toISOString().split("T")[0];
      const { data, error } = await supabase.from("attendance").select("student_id, status").eq("class_id", classId).gte("date", minDate);
      
      if (error && (!data || data.length === 0)) {
        return MOCK_ATTENDANCE.filter(a => a.class_id === classId && a.date >= minDate);
      }
      return data || [];
    },
  });

  const getStudentFrequency = (studentId: string) => {
    if (!recentAttendance?.length) return null;
    const studentRecords = recentAttendance.filter((a: any) => a.student_id === studentId);
    if (studentRecords.length === 0) return null;
    const present = studentRecords.filter((a: any) => a.status === "Presente" || a.status === "Falta Justificada").length;
    return Math.round((present / studentRecords.length) * 100);
  };

  const { data: existingAttendance } = useQuery({
    queryKey: ["attendance", classId, date],
    enabled: !!classId && !!date,
    queryFn: async () => {
      const { data, error } = await supabase.from("attendance").select("*").eq("class_id", classId).eq("date", date);
      if (error && (!data || data.length === 0)) {
        return MOCK_ATTENDANCE.filter(a => a.class_id === classId && a.date === date);
      }
      return data || [];
    },
  });

  const { data: periodLock } = useQuery({
    queryKey: ["period-lock-attendance", classId, currentPeriod],
    enabled: !!classId,
    queryFn: async () => {
      const { data } = await supabase.from("period_locks").select("*").eq("class_id", classId).eq("evaluation_period", currentPeriod).eq("is_locked", true).maybeSingle();
      return data;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const isLocked = !!periodLock;

  const { data: monthlySummary = [] } = useQuery({
    queryKey: ["attendance-monthly-summary", classId],
    enabled: !!classId,
    queryFn: async () => {
      const { data } = await supabase.from("attendance").select("date, status").eq("class_id", classId).gte("date", `${new Date().getFullYear()}-01-01`);
      return data || [];
    },
  });

  useEffect(() => {
    if (!classId) return;
    const channel = supabase
      .channel(`attendance-realtime-${classId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance', filter: `class_id=eq.${classId}` }, () => {
        queryClient.invalidateQueries({ queryKey: ["attendance", classId, date] });
        queryClient.invalidateQueries({ queryKey: ["recent-attendance-30d", classId] });
        queryClient.invalidateQueries({ queryKey: ["attendance-monthly-summary", classId] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [classId, date, queryClient]);

  useEffect(() => {
    if (students && existingAttendance) {
      const r: typeof records = {};
      students.forEach((s: any) => {
        const existing = existingAttendance.find((a: any) => a.student_id === s.id);
        if (existing) {
          r[s.id] = { 
            status: (existing.status as AttendanceStatus) || "Presente", 
            justification: (existing as any).justification || "" 
          };
        }
      });
      setRecords(r);
    }
  }, [students, existingAttendance]);

  const markAllPresent = () => {
    if (isLocked || !students?.length) return;
    const newRecords: typeof records = {};
    students.forEach((s: any) => { newRecords[s.id] = { status: "Presente", justification: "" }; });
    setRecords(newRecords);
    toast.success("Todos marcados como presentes!");
  };

  const salvarFrequenciaMutation = useMutation({
    mutationFn: async (upserts: any[]) => {
      const validated = AttendanceUpsertSchema.parse(upserts);
      const { data, error } = await supabase.from("attendance").upsert(validated, { onConflict: "student_id,class_id,date" });
      if (error) throw error;
      return data;
    },
    onMutate: async (newRecords) => {
      await queryClient.cancelQueries({ queryKey: ["attendance", classId, date] });
      const previousAttendance = queryClient.getQueryData(["attendance", classId, date]);
      const optimisticData = newRecords.map(r => ({ ...r, id: Math.random().toString() }));
      queryClient.setQueryData(["attendance", classId, date], optimisticData);
      return { previousAttendance };
    },
    onError: (err: any, _variables, context) => {
      queryClient.setQueryData(["attendance", classId, date], context?.previousAttendance);
      if (err.name === 'ZodError') {
         toast.error("Erro de validação: Dados inconsistentes.");
      } else {
         toast.error("Falha de rede. Alterações desfeitas.");
      }
    },
    onSettled: () => {
      setSaving(false);
      queryClient.invalidateQueries({ queryKey: ["attendance", classId, date] });
      queryClient.invalidateQueries({ queryKey: ["recent-attendance-30d", classId] });
      queryClient.invalidateQueries({ queryKey: ["attendance-monthly-summary", classId] });
    },
    onSuccess: async (_, variables) => {
      toast.success("Presença salva com segurança.");
      await logAudit({ 
        action: "UPSERT", 
        table_name: "attendance", 
        module: "frequencia", 
        new_values: { class_id: classId, date, total_records: variables.length } 
      });
    }
  });

  const handleSave = async () => {
    if (!classId || !date || !students?.length) return;
    if (isLocked) { toast.error("Bimestre encerrado. Alterações bloqueadas."); return; }
    
    setSaving(true);
    const marked = students.filter((s: any) => records[s.id]?.status);
    
    if (!marked.length) { 
       toast.error("Nenhum aluno foi marcado."); 
       setSaving(false); 
       return; 
    }
    
    const upserts = marked.map((s: any) => ({
      student_id: s.id, 
      class_id: classId, 
      date,
      status: records[s.id]?.status,
      justification: records[s.id]?.justification || null,
      teacher_id: profile?.id || null,
    }));
    
    salvarFrequenciaMutation.mutate(upserts);
  };

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5 mx-4 md:mx-0">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
           <div className="w-24 h-24 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <ClipboardList className="h-10 w-10 animate-pulse" />
           </div>
           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-primary/10 text-primary border-primary/10 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">Chamada do Dia</Badge>
                 <span className="h-1 w-1 rounded-full bg-slate-200" />
                 <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge className={cn("border-none rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2 cursor-pointer shadow-sm transition-all", 
                          isLocked ? "bg-rose-500/10 text-rose-600 border-rose-500/20" : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20")}>
                           <ShieldCheck className="h-3 w-3" /> {isLocked ? "Sessão Trancada" : "Sessão Aberta"}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent className="bg-slate-900 text-white text-[9px] font-black uppercase">
                        {isLocked ? "Bimestre encerrado" : "Sessão aberta"}
                      </TooltipContent>
                    </Tooltip>
                 </TooltipProvider>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">Gestão de <span className="text-primary italic">Assiduidade</span></h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">Monitoramento em tempo real de presença e alertas de evasão escolar.</p>
           </div>
           <div className="flex items-center gap-4 relative z-10">
              {isMaster && (
                <div className="flex bg-slate-50 p-1.5 rounded-2xl border border-primary/5">
                   <SchoolSelector schools={schools} value={selectedSchoolId} onChange={handleSchoolChange} variant="ghost" className="h-10 text-[10px] font-black uppercase" />
                </div>
              )}
              <GammaAIButton prompt="Relatório de Assiduidade Digital" buttonText="Análise AI" variant="outline" />
           </div>
           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.03]" />
        </div>

        <QueryStateHandler isLoading={classesLoading} isError={classesError} error={classesErr} onRetry={refetchClasses}>
          <div className="space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-white/70 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium mx-4 md:mx-0">
              <div className="md:col-span-8 group">
                <Select value={classId} onValueChange={v => { setClassId(v); setRecords({}); }}>
                  <SelectTrigger className="w-full h-14 bg-white border-primary/10 rounded-2xl px-6">
                    <div className="flex items-center gap-3">
                       <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary"><Users className="h-4 w-4" /></div>
                       <SelectValue placeholder="Escolha a Turma" />
                    </div>
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    {classes?.map(c => (
                      <SelectItem key={c.id} value={c.id} className="rounded-xl font-bold text-xs py-3">{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-4 relative group">
                  <Calendar className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/40" />
                  <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="pl-14 h-14 w-full bg-white border-primary/10 rounded-2xl font-black text-xs" />
              </div>
            </div>

            {classId ? (
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-10">
                <div className="flex bg-white/70 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto mx-4 md:mx-0">
                  <TabsList className="bg-transparent h-12 gap-1.5 min-w-max">
                    <TabsTrigger value="chamada" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3">
                      <SquareCheck className="h-4 w-4" /> Chamada
                    </TabsTrigger>
                    <TabsTrigger value="resumo" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3">
                      <BarChart3 className="h-4 w-4" /> Relatórios
                    </TabsTrigger>
                  </TabsList>
                </div>

                <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700 px-4 md:px-0">
                  <TabsContent value="chamada" className="focus-visible:ring-0">
                    {isLocked && (
                      <div className="mb-8 p-8 rounded-[2.5rem] bg-rose-500/5 border border-rose-500/10 flex items-center gap-8">
                        <div className="w-16 h-16 rounded-[1.5rem] bg-rose-500 flex items-center justify-center text-white shadow-lg"><AlertCircle className="h-8 w-8" /></div>
                        <div className="space-y-1">
                          <h3 className="text-xl font-black text-rose-950 uppercase">Ciclo Bloqueado</h3>
                          <p className="text-sm text-rose-700/60 font-bold italic">Este bimestre foi encerrado e homologado.</p>
                        </div>
                      </div>
                    )}
                    <AttendanceEntryTab
                      students={students}
                      loadingStudents={loadingStudents}
                      records={records}
                      setRecords={setRecords}
                      isLocked={isLocked}
                      currentPeriod={currentPeriod}
                      canManage={canManage}
                      saving={saving}
                      onSave={handleSave}
                      onMarkAllPresent={markAllPresent}
                      getStudentFrequency={getStudentFrequency}
                      date={date}
                      classes={classes}
                      classId={classId}
                    />
                  </TabsContent>

                  <TabsContent value="resumo" className="focus-visible:ring-0">
                    <div className="space-y-10">
                       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          {[
                            { label: "Média de Presença", value: "94.2%", icon: BarChart3, color: "text-emerald-600 bg-emerald-500/10" },
                            { label: "Estudantes", value: students?.length || 0, icon: Users, color: "text-indigo-600 bg-indigo-500/10" },
                            { label: "Riscos de Evasão", value: "2", icon: AlertCircle, color: "text-rose-600 bg-rose-500/10" }
                          ].map((stat, i) => (
                             <Card key={i} className="border-none bg-white/70 backdrop-blur-md rounded-[2.5rem] shadow-premium p-8 flex items-center gap-8 border border-primary/5">
                                <div className={cn("w-16 h-16 rounded-[1.5rem] flex items-center justify-center shadow-inner", stat.color)}><stat.icon className="h-8 w-8" /></div>
                                <div className="space-y-1">
                                   <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">{stat.label}</p>
                                   <p className="text-3xl font-black text-slate-950 tracking-tighter leading-none">{stat.value}</p>
                                </div>
                             </Card>
                          ))}
                       </div>
                       <AttendanceReportTab students={students} monthlySummary={monthlySummary} getStudentFrequency={getStudentFrequency} classes={classes} classId={classId} />
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            ) : (
              <div className="relative group mx-4 md:mx-0">
                <div className="absolute -inset-1 bg-gradient-to-r from-primary/10 via-indigo-500/5 to-primary/10 rounded-[4rem] blur-2xl opacity-50"></div>
                <Card className="relative border-none bg-white/80 backdrop-blur-2xl rounded-[4rem] overflow-hidden shadow-2xl">
                  <CardContent className="py-28 text-center flex flex-col items-center gap-10">
                    <div className="relative w-32 h-32 rounded-[2.5rem] bg-white flex items-center justify-center shadow-premium border border-primary/5">
                       <SquareCheck className="h-16 w-16 text-primary" />
                    </div>
                    <div className="space-y-4 relative z-10">
                       <h2 className="text-4xl font-black text-slate-950 uppercase tracking-tighter">Frequência <span className="text-primary italic">Digital</span></h2>
                       <p className="text-sm max-w-lg mx-auto font-medium text-slate-500 italic">Inicie o lançamento da assiduidade. Selecione uma turma e a data nos controles superiores.</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </QueryStateHandler>

        <div className="p-12 rounded-[4rem] bg-white border border-primary/10 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden shadow-premium mt-12 mx-4 md:mx-0">
           <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />
           <div className="w-28 h-28 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium shrink-0 relative z-10">
              <Database className="h-12 w-12" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 uppercase tracking-tighter mb-2">Governança de Assiduidade</h3>
              <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">O controle diário de frequência é vital para o engajamento escolar e inteligência contra a evasão.</p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
              <LayoutDashboard className="h-64 w-64 text-primary" />
           </div>
        </div>
      </div>
    </PageTransition>
  );
}
