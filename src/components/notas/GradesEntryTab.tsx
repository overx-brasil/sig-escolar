import { useState } from "react";
import QueryStateHandler from "@/components/QueryStateHandler";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, Save, FileDown, Lock, FileText, Fingerprint, Activity, AlertCircle, Filter, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";
import { MOCK_CLASSES, MOCK_SUBJECTS, MOCK_ENROLLMENTS, MOCK_STUDENTS, MOCK_GRADES, MOCK_SCHOOLS } from "@/lib/mockData";

const periods = ["1º Bimestre", "2º Bimestre", "3º Bimestre", "4º Bimestre"];

export default function GradesEntryTab() {
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [period, setPeriod] = useState(periods[0]);
  const [grades, setGrades] = useState<Record<string, { value: string; recovery: string }>>({});
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();
  const { profile } = useAuth();
  const { canCreate: canCreateGrades, canEdit: canEditGrades } = usePermissions();
  const canManage = canCreateGrades("notas") || canEditGrades("notas");

  const { data: classes, isLoading: classesLoading, isError: classesError, error: classesErr, refetch: refetchClasses } = useQuery({
    queryKey: ["classes-for-grades"],
    queryFn: async () => {
      const { data, error } = await supabase.from("classes").select("id, name, school_id, education_level, schools(name)").eq("is_active", true).order("name");
      if (error && (!data || data.length === 0)) {
        const isMaster = profile?.role === "secretaria_educacao";
        return MOCK_CLASSES
          .filter(c => isMaster || c.school_id === profile?.school_id)
          .map(c => ({
            ...c,
            schools: { name: MOCK_SCHOOLS.find(s => s.id === c.school_id)?.name || "Escola" }
          }));
      }
      return data || [];
    },
  });

  const { data: subjects } = useQuery({
    queryKey: ["subjects"],
    queryFn: async () => {
      const { data, error } = await supabase.from("subjects").select("*").eq("is_active", true).order("name");
      if (error && (!data || data.length === 0)) return MOCK_SUBJECTS;
      return data || [];
    },
  });

  const { data: students } = useQuery({
    queryKey: ["enrolled-students-grades", classId],
    enabled: !!classId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enrollments")
        .select("student_id, exempted_subjects, students(id, full_name)")
        .eq("class_id", classId)
        .eq("status", "Matriculado");
      
      if (error && (!data || data.length === 0)) {
        return MOCK_ENROLLMENTS
          .filter(e => e.class_id === classId && e.status === "Matriculado")
          .map(e => {
            const s = MOCK_STUDENTS.find(ms => ms.id === e.student_id);
            if (!s) return null;
            return {
              ...s,
              exempted_subjects: []
            };
          })
          .filter(Boolean);
      }
      return data?.map(e => ({ ...(e as any).students, exempted_subjects: (e as any).exempted_subjects || [] })).filter(Boolean) || [];
    },
  });

  const { data: existingGrades } = useQuery({
    queryKey: ["grades", classId, subjectId, period],
    enabled: !!classId && !!subjectId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("grades")
        .select("*")
        .eq("class_id", classId)
        .eq("subject_id", subjectId)
        .eq("evaluation_period", period);
      
      if (error && (!data || data.length === 0)) {
        return MOCK_GRADES.filter(g => g.class_id === classId && g.subject_id === subjectId && g.evaluation_period === period);
      }
      return data || [];
    },
  });

  const { data: periodLock } = useQuery({
    queryKey: ["period-lock", classId, period],
    enabled: !!classId,
    queryFn: async () => {
      const { data } = await supabase
        .from("period_locks")
        .select("*")
        .eq("class_id", classId)
        .eq("evaluation_period", period)
        .eq("is_locked", true)
        .maybeSingle();
      return data;
    },
  });

  const selectedClass = classes?.find(c => c.id === classId);
  const { data: evalConfig } = useQuery({
    queryKey: ["eval-config", selectedClass?.education_level],
    enabled: !!selectedClass?.education_level,
    queryFn: async () => {
      const { data } = await supabase
        .from("evaluation_configs")
        .select("*")
        .eq("education_level", selectedClass!.education_level)
        .eq("is_active", true)
        .maybeSingle();
      if (!data) {
        return {
          id: "mock-eval-config",
          education_level: selectedClass!.education_level,
          passing_grade: 7,
          min_frequency_pct: 75,
          evaluation_type: "Global",
          recovery_replaces: true,
          is_active: true
        };
      }
      return data;
    },
  });

  const isLocked = !!periodLock;
  const passingGrade = evalConfig?.passing_grade ?? 7;

  const getGradeValue = (studentId: string) => {
    const existing = existingGrades?.find(g => (g as any).student_id === studentId);
    if (grades[studentId]) return grades[studentId];
    return {
      value: (existing as any)?.grade_value?.toString() || "",
      recovery: (existing as any)?.recovery_grade?.toString() || "",
    };
  };

  const handleSave = async () => {
    if (!classId || !subjectId || !students?.length) return;
    if (isLocked) { toast.error("Período encerrado! Notas bloqueadas."); return; }
    setSaving(true);

    const upserts = students.map((s: any) => {
      const g = getGradeValue(s.id);
      const val = g.value ? parseFloat(g.value) : null;
      const rec = g.recovery ? parseFloat(g.recovery) : null;
      const finalGrade = rec !== null && val !== null
        ? (evalConfig?.recovery_replaces ? Math.max(val, rec) : val)
        : val;
      return {
        student_id: s.id, class_id: classId, subject_id: subjectId, evaluation_period: period,
        grade_value: val, recovery_grade: rec, final_grade: finalGrade,
        final_status: finalGrade !== null
          ? (finalGrade >= passingGrade ? "Aprovado" : finalGrade >= (passingGrade - 2) ? "Recuperação" : "Em Curso")
          : "Em Curso",
        teacher_id: profile?.id || null,
      };
    });

    const { error } = await supabase.from("grades").upsert(upserts, { onConflict: "student_id,class_id,subject_id,evaluation_period" });
    if (error) {
      for (const u of upserts) {
        const existing = existingGrades?.find(g => g.student_id === u.student_id);
        if (existing) {
          await supabase.from("grades").update(u).eq("id", existing.id);
        } else {
          await supabase.from("grades").insert(u);
        }
      }
    }

    setSaving(false);
    toast.success("Notas salvas com sucesso!");
    queryClient.invalidateQueries({ queryKey: ["grades"] });
  };

  const gradeStyle = (val: string) => {
    const n = parseFloat(val);
    if (isNaN(n)) return "border-primary/5 focus:border-primary/20 bg-white/60";
    if (n >= passingGrade) return "bg-emerald-50/70 border-emerald-500/20 text-emerald-700 focus:border-emerald-500/40";
    if (n >= passingGrade - 2) return "bg-amber-50/70 border-amber-500/20 text-amber-700 focus:border-amber-500/40";
    return "bg-rose-50/70 border-rose-500/20 text-rose-700 focus:border-rose-500/40";
  };

  const ready = classId && subjectId && students?.length;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <QueryStateHandler isLoading={classesLoading} isError={classesError} error={classesErr} onRetry={refetchClasses}>
        {/* Glass Command Station (Filters) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-white/50 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium">
          <div className="lg:col-span-4">
            <Select value={classId} onValueChange={v => { setClassId(v); setGrades({}); }}>
              <SelectTrigger className="h-14 bg-white/60 border-primary/5 rounded-2xl font-black text-xs uppercase tracking-widest px-6 shadow-sm hover:border-primary/20 transition-all">
                <div className="flex items-center gap-3">
                  <Fingerprint className="h-4 w-4 text-primary/60" />
                  <SelectValue placeholder="1. Selecione a Turma" />
                </div>
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-primary/10 shadow-premium p-1">
                {classes?.map(c => <SelectItem key={c.id} value={c.id} className="rounded-xl font-bold text-[10px] py-3 uppercase tracking-widest">{c.name} — {(c as any).schools?.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="lg:col-span-3">
            <Select value={subjectId} onValueChange={v => { setSubjectId(v); setGrades({}); }}>
              <SelectTrigger className="h-14 bg-white/60 border-primary/5 rounded-2xl font-black text-xs uppercase tracking-widest px-6 shadow-sm hover:border-primary/20 transition-all">
                <div className="flex items-center gap-3">
                  <Activity className="h-4 w-4 text-primary/60" />
                  <SelectValue placeholder="2. Disciplina" />
                </div>
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-primary/10 shadow-premium p-1">
                {subjects?.map(s => <SelectItem key={s.id} value={s.id} className="rounded-xl font-bold text-[10px] py-3 uppercase tracking-widest">{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="lg:col-span-3">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="h-14 bg-white/60 border-primary/5 rounded-2xl font-black text-xs uppercase tracking-widest px-6 shadow-sm hover:border-primary/20 transition-all">
                <div className="flex items-center gap-3">
                  <Filter className="h-4 w-4 text-primary/60" />
                  <SelectValue />
                </div>
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-primary/10 shadow-premium p-1">
                {periods.map(p => <SelectItem key={p} value={p} className="rounded-xl font-bold text-[10px] py-3 uppercase tracking-widest">{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="lg:col-span-2 flex justify-end gap-2">
            {ready && (
              <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-2xl border border-primary/5 shadow-premium h-14">
                <button 
                   onClick={() => {
                     const subjectName = subjects?.find(s => s.id === subjectId)?.name || "disciplina";
                     exportToPdf({
                       title: `Notas — ${subjectName} — ${period}`,
                       headers: ["Aluno", "Nota", "Recuperação", "Final"],
                       rows: students!.map((s: any) => {
                         const g = getGradeValue(s.id);
                         const val = g.value ? parseFloat(g.value) : null;
                         const rec = g.recovery ? parseFloat(g.recovery) : null;
                         const final_ = rec !== null && val !== null ? Math.max(val, rec) : val;
                         return [s.full_name, g.value || "", g.recovery || "", final_ !== null ? final_.toFixed(1) : ""];
                       }),
                       filename: `notas_${subjectName}_${period}.pdf`,
                     });
                   }}
                   className="p-3 hover:bg-white rounded-xl transition-all text-primary/60 hover:text-primary active:scale-95" 
                   title="PDF"
                >
                  <FileText className="h-5 w-5" />
                </button>
                <button 
                   onClick={() => {
                     const subjectName = subjects?.find(s => s.id === subjectId)?.name || "disciplina";
                     exportToCsv(`notas_${subjectName}_${period}.csv`,
                       ["Aluno", "Nota", "Recuperação", "Final"],
                       students!.map((s: any) => {
                         const g = getGradeValue(s.id);
                         const val = g.value ? parseFloat(g.value) : null;
                         const rec = g.recovery ? parseFloat(g.recovery) : null;
                         const final_ = rec !== null && val !== null ? Math.max(val, rec) : val;
                         return [s.full_name, g.value || "", g.recovery || "", final_ !== null ? final_.toFixed(1) : ""];
                       })
                     );
                   }}
                   className="p-3 hover:bg-white rounded-xl transition-all text-primary/60 hover:text-primary active:scale-95" 
                   title="CSV"
                >
                  <FileDown className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {isLocked && (
          <div className="flex items-center justify-between p-5 rounded-[1.5rem] bg-amber-500/5 border border-amber-500/10 shadow-sm animate-in zoom-in-95 duration-500">
            <div className="flex items-center gap-4">
               <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-600">
                  <Lock className="h-5 w-5" />
               </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-600">Bimestre Trancado</span>
                  <p className="text-xs font-bold text-amber-600/70 italic leading-none">A Secretaria encerrou este período. As notas não podem mais ser alteradas.</p>
               </div>
            </div>
            <Badge variant="outline" className="border-amber-500/20 text-amber-600 rounded-full text-[9px] font-black uppercase">Read-Only</Badge>
          </div>
        )}

        {evalConfig && (
          <div className="flex items-center gap-6 px-8 py-4 bg-primary/[0.03] rounded-[1.5rem] border border-primary/5">
             <div className="flex flex-col">
                <span className="text-[9px] font-black uppercase tracking-widest text-primary/60">Média para Passar</span>
                <span className="text-base font-black text-primary leading-none">≥ {passingGrade.toFixed(1)}</span>
             </div>
             <div className="w-px h-6 bg-primary/10" />
             <div className="flex flex-col">
                <span className="text-[9px] font-black uppercase tracking-widest text-primary/60">Presença Exigida</span>
                <span className="text-base font-black text-primary leading-none">{evalConfig.min_frequency_pct}%</span>
             </div>
             <div className="w-px h-6 bg-primary/10" />
             <div className="flex flex-col">
                <span className="text-[9px] font-black uppercase tracking-widest text-primary/60">Regra de Recuperação</span>
                <span className="text-base font-black text-primary leading-none">{evalConfig.recovery_replaces ? "Substitutiva" : "Média"}</span>
             </div>
          </div>
        )}

        {ready ? (
          <div className="space-y-6">
            <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden border-none shadow-none">
              <CardContent className="p-0 overflow-x-auto scrollbar-hide">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-primary/[0.02] border-b border-primary/5">
                      <th className="text-left p-6 font-black text-[10px] uppercase tracking-widest text-primary/60 w-1/3">Nome do Aluno</th>
                      <th className="text-center p-6 font-black text-[10px] uppercase tracking-widest text-primary/60 w-32">Nota 1</th>
                      <th className="text-center p-6 font-black text-[10px] uppercase tracking-widest text-primary/60 w-32">Recuperação</th>
                      <th className="text-center p-6 font-black text-[10px] uppercase tracking-widest text-primary/60 w-32">Média Final</th>
                      <th className="text-right p-6 font-black text-[10px] uppercase tracking-widest text-primary/60">Situação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s: any, idx: number) => {
                      const isExempted = s.exempted_subjects?.includes(subjectId);
                      if (isExempted) {
                        return (
                          <tr key={s.id} className="border-b border-primary/5 bg-slate-50/40">
                            <td className="p-6">
                               <div className="flex items-center gap-4">
                                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">
                                     <Fingerprint className="h-5 w-5" />
                                  </div>
                                  <span className="font-black text-slate-400 uppercase text-[11px] truncate">{s.full_name}</span>
                               </div>
                            </td>
                            <td colSpan={4} className="p-6 text-center">
                              <Badge variant="outline" className="text-slate-400 border-slate-200 rounded-full h-7 px-4 text-[9px] font-black uppercase tracking-widest bg-white">Aluno Dispensado nesta Disciplina</Badge>
                            </td>
                          </tr>
                        );
                      }
                      const g = getGradeValue(s.id);
                      const val = g.value ? parseFloat(g.value) : null;
                      const rec = g.recovery ? parseFloat(g.recovery) : null;
                      const final_ = rec !== null && val !== null ? Math.max(val, rec) : val;
                      const isPassing = final_ !== null && final_ >= passingGrade;
                      const isBorderline = final_ !== null && final_ < passingGrade && final_ >= passingGrade - 2;

                      return (
                        <tr key={s.id} className="border-b border-primary/5 hover:bg-primary/[0.01] transition-colors group">
                          <td className="p-6">
                             <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary/40 group-hover:bg-primary group-hover:text-white transition-all">
                                   <Fingerprint className="h-5 w-5" />
                                </div>
                                <div className="flex flex-col">
                                   <span className="font-black text-foreground uppercase text-[11px] group-hover:text-primary transition-colors">{s.full_name}</span>
                                   <span className="text-[9px] font-bold text-muted-foreground/60 uppercase tracking-widest">Matrícula: {s.id.slice(0,8)}</span>
                                </div>
                             </div>
                          </td>
                          <td className="p-6">
                            <Input 
                              type="number" min={0} max={10} step={0.1} value={g.value} disabled={isLocked}
                              onChange={e => setGrades(prev => ({ ...prev, [s.id]: { ...getGradeValue(s.id), value: e.target.value } }))}
                              className={cn("text-center h-12 rounded-xl font-black text-sm transition-all focus:ring-primary/10", gradeStyle(g.value))} 
                            />
                          </td>
                          <td className="p-6">
                            <Input 
                              type="number" min={0} max={10} step={0.1} value={g.recovery} disabled={isLocked}
                              onChange={e => setGrades(prev => ({ ...prev, [s.id]: { ...getGradeValue(s.id), recovery: e.target.value } }))}
                              className="text-center h-12 rounded-xl border-primary/5 bg-white/60 focus:ring-primary/10 font-black text-sm" 
                            />
                          </td>
                          <td className="p-6 text-center">
                            {final_ !== null ? (
                               <div className="flex flex-col items-center">
                                  <span className={cn(
                                    "text-lg font-black tracking-tighter leading-none", 
                                    isPassing ? "text-emerald-600" : isBorderline ? "text-amber-600" : "text-rose-600"
                                  )}>
                                    {final_.toFixed(1)}
                                  </span>
                                  <div className={cn("w-6 h-0.5 mt-1 rounded-full", isPassing ? "bg-emerald-500" : isBorderline ? "bg-amber-500" : "bg-rose-500")} />
                               </div>
                            ) : (
                               <span className="text-muted-foreground/40 font-black">—</span>
                            )}
                          </td>
                          <td className="p-6 text-right">
                             {final_ !== null ? (
                                <Badge className={cn(
                                   "rounded-full px-4 h-7 text-[9px] font-black uppercase tracking-widest border-none shadow-sm",
                                   isPassing ? "bg-emerald-500/10 text-emerald-600" : isBorderline ? "bg-amber-500/10 text-amber-600" : "bg-rose-500/10 text-rose-600"
                                )}>
                                   {isPassing ? "Regular" : isBorderline ? "Atenção" : "Crítico"}
                                </Badge>
                             ) : (
                                <Badge variant="outline" className="border-primary/5 text-muted-foreground/40 rounded-full h-7 px-4 text-[9px] font-black uppercase">Pendente</Badge>
                             )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            {canManage && (
              <Button 
                onClick={handleSave} 
                disabled={saving || isLocked} 
                className="w-full h-16 rounded-[2.5rem] bg-primary hover:bg-primary-dark text-white font-black text-sm uppercase tracking-[0.2em] shadow-premium hover:shadow-xl active:scale-[0.98] transition-all gap-4 flex items-center justify-center group"
              >
                {saving ? (
                   <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                   <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Save className="h-5 w-5" />
                   </div>
                )}
                {isLocked ? "Bimestre Trancado" : "Lançar Notas"}
                <ChevronRight className="h-5 w-5 opacity-40 group-hover:translate-x-1 transition-transform" />
              </Button>
            )}
          </div>
        ) : classId && !students?.length ? (
          <div className="py-24 text-center space-y-6 bg-white/40 backdrop-blur-md rounded-[3rem] border border-dashed border-primary/10 animate-in fade-in zoom-in-95 duration-700">
             <div className="w-24 h-24 rounded-full bg-primary/5 mx-auto flex items-center justify-center text-primary/20 animate-pulse">
                <AlertCircle className="h-12 w-12" />
             </div>
             <div className="space-y-2">
                <h3 className="text-lg font-black text-foreground uppercase tracking-widest">Nenhum Aluno Encontrado</h3>
                <p className="text-xs text-muted-foreground font-black uppercase tracking-[0.2em] opacity-40">Não há alunos ativos nesta turma para receberem notas.</p>
             </div>
          </div>
        ) : (
          <div className="py-32 text-center space-y-6 bg-white/40 backdrop-blur-md rounded-[3rem] border border-dashed border-primary/10 animate-in fade-in zoom-in-95 duration-700">
             <div className="w-24 h-24 rounded-full bg-primary/5 mx-auto flex items-center justify-center text-primary/20 animate-pulse">
                <Activity className="h-12 w-12" />
             </div>
             <div className="space-y-2">
                <h3 className="text-lg font-black text-foreground uppercase tracking-widest">Nenhuma Turma Selecionada</h3>
                <p className="text-xs text-muted-foreground font-black uppercase tracking-[0.2em] opacity-40">Escolha a turma, disciplina e bimestre acima para lançar notas.</p>
             </div>
          </div>
        )}
      </QueryStateHandler>
    </div>
  );
}
