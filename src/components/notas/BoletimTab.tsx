import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableHeader } from "@/components/ui/table";
import { toast } from "sonner";
import { FileText, Search, Download, GraduationCap, TrendingUp, Filter, ChevronRight, Activity } from "lucide-react";
import { exportToPdf } from "@/lib/exportPdf";
import QueryStateHandler from "@/components/QueryStateHandler";
import { cn } from "@/lib/utils";

const PERIODS = ["1º Bimestre", "2º Bimestre", "3º Bimestre", "4º Bimestre"];

const BoletimTab = () => {
  const [classId, setClassId] = useState("");
  const [search, setSearch] = useState("");

  const { data: classes = [] } = useQuery({
    queryKey: ["classes-boletim"],
    queryFn: async () => {
      const { data } = await supabase.from("classes").select("id, name, school_id, education_level, schools(name)").eq("is_active", true).order("name");
      return data || [];
    },
  });

  const { data: evalConfig } = useQuery({
    queryKey: ["eval-config-boletim", classes.find(c => c.id === classId)?.education_level],
    enabled: !!classId,
    queryFn: async () => {
      const cls = classes.find(c => c.id === classId);
      if (!cls) return null;
      const { data } = await supabase.from("evaluation_configs").select("*").eq("education_level", cls.education_level).eq("is_active", true).maybeSingle();
      return data;
    },
  });

  const { data: students = [], isLoading: studentsLoading } = useQuery({
    queryKey: ["students-boletim", classId],
    enabled: !!classId,
    queryFn: async () => {
      const { data } = await supabase
        .from("enrollments")
        .select("student_id, students(id, full_name)")
        .eq("class_id", classId)
        .eq("status", "Matriculado");
      return data?.map((e: any) => e.students).filter(Boolean).sort((a: any, b: any) => a.full_name.localeCompare(b.full_name)) || [];
    },
  });

  const { data: grades = [], isLoading: gradesLoading } = useQuery({
    queryKey: ["grades-boletim", classId],
    enabled: !!classId,
    queryFn: async () => {
      const { data } = await supabase
        .from("grades")
        .select("student_id, subject_id, evaluation_period, grade_value, recovery_grade, final_grade, subjects(name)")
        .eq("class_id", classId);
      return (data || []) as any[];
    },
  });

  const { data: subjects = [] } = useQuery({
    queryKey: ["subjects-boletim"],
    queryFn: async () => {
      const { data } = await supabase.from("subjects").select("id, name").eq("is_active", true).order("name");
      return data || [];
    },
  });

  const { data: attendance = [] } = useQuery({
    queryKey: ["attendance-boletim", classId],
    enabled: !!classId,
    queryFn: async () => {
      const { data } = await supabase.from("attendance").select("student_id, status").eq("class_id", classId);
      return (data || []) as any[];
    },
  });

  const passingGrade = evalConfig?.passing_grade ?? 7;

  const classSubjects = useMemo(() => {
    const ids = new Set(grades.map((g: any) => g.subject_id));
    return subjects.filter(s => ids.has(s.id));
  }, [grades, subjects]);

  const reportCards = useMemo(() => {
    return students.map((student: any) => {
      const studentGrades = grades.filter((g: any) => g.student_id === student.id);
      const studentAtt = attendance.filter((a: any) => a.student_id === student.id);
      const totalAtt = studentAtt.length;
      const present = studentAtt.filter((a: any) => a.status === "Presente").length;
      const freqPct = totalAtt > 0 ? Math.round((present / totalAtt) * 100) : 0;

      const subjectResults = classSubjects.map(subj => {
        const subjGrades = studentGrades.filter((g: any) => g.subject_id === subj.id);
        const periodGrades: Record<string, { value: number | null; recovery: number | null }> = {};
        PERIODS.forEach(p => {
          const g = subjGrades.find((sg: any) => sg.evaluation_period === p);
          periodGrades[p] = { value: g?.grade_value ?? null, recovery: g?.recovery_grade ?? null };
        });

        const values = PERIODS.map(p => periodGrades[p].value).filter((v): v is number => v !== null);
        const avg = values.length > 0 ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null;
        const status = avg !== null ? (avg >= passingGrade ? "Aprovado" : avg >= passingGrade - 2 ? "Recuperação" : "Reprovado") : "—";

        return { subject: subj.name, subjectId: subj.id, periodGrades, avg, status };
      });

      const allAvgs = subjectResults.filter(r => r.avg !== null).map(r => r.avg!);
      const generalAvg = allAvgs.length > 0 ? Math.round((allAvgs.reduce((a, b) => a + b, 0) / allAvgs.length) * 10) / 10 : null;
      const finalStatus = generalAvg !== null ? (generalAvg >= passingGrade && freqPct >= (evalConfig?.min_frequency_pct ?? 75) ? "Aprovado" : "Reprovado") : "Em Curso";

      return { student, subjectResults, generalAvg, freqPct, finalStatus };
    });
  }, [students, grades, attendance, classSubjects, passingGrade, evalConfig]);

  const filtered = useMemo(() => {
    if (!search) return reportCards;
    return reportCards.filter(r => r.student.full_name?.toLowerCase().includes(search.toLowerCase()));
  }, [reportCards, search]);

  const handleExportBoletim = (card: typeof reportCards[0]) => {
    const cls = classes.find(c => c.id === classId);
    const rows = card.subjectResults.map(r => [
      r.subject,
      ...PERIODS.map(p => r.periodGrades[p]?.value?.toFixed(1) || "—"),
      r.avg?.toFixed(1) || "—",
      r.status,
    ]);
    rows.push(["", "", "", "", "", `Freq: ${card.freqPct}%`, card.finalStatus]);

    exportToPdf({
      title: `Boletim Escolar — ${card.student.full_name}`,
      subtitle: `Turma: ${cls?.name || ""} — ${(cls as any)?.schools?.name || ""} — 2026`,
      headers: ["Disciplina", "1º Bim", "2º Bim", "3º Bim", "4º Bim", "Média", "Situação"],
      rows,
      filename: `boletim-${card.student.full_name?.replace(/\s+/g, "-").toLowerCase()}.pdf`,
      summary: [
        { label: "Média Geral", value: card.generalAvg?.toFixed(1) || "—" },
        { label: "Frequência", value: `${card.freqPct}%` },
        { label: "Situação Final", value: card.finalStatus },
      ],
    });
    toast.success(`Boletim de ${card.student.full_name} exportado`);
  };

  const handleExportAll = () => {
    const cls = classes.find(c => c.id === classId);
    const allRows = filtered.flatMap(card => {
      const rows = card.subjectResults.map(r => [
        card.student.full_name,
        r.subject,
        ...PERIODS.map(p => r.periodGrades[p]?.value?.toFixed(1) || "—"),
        r.avg?.toFixed(1) || "—",
        r.status,
      ]);
      return rows;
    });

    exportToPdf({
      title: `Boletins — Turma ${cls?.name || ""}`,
      subtitle: `${(cls as any)?.schools?.name || ""} — 2026`,
      headers: ["Aluno", "Disciplina", "1º Bim", "2º Bim", "3º Bim", "4º Bim", "Média", "Situação"],
      rows: allRows,
      filename: `boletins-turma-${cls?.name?.replace(/\s+/g, "-").toLowerCase()}.pdf`,
    });
    toast.success("Boletins da turma exportados");
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Glass Command Station (Filters) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white/50 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium">
        <div className="flex flex-1 flex-col sm:flex-row gap-4">
          <Select value={classId} onValueChange={setClassId}>
            <SelectTrigger className="h-14 bg-white/60 border-primary/5 rounded-2xl font-black text-xs uppercase tracking-widest px-6 shadow-sm hover:border-primary/20 transition-all flex-1 min-w-[300px]">
              <div className="flex items-center gap-3">
                <Filter className="h-4 w-4 text-primary/60" />
                <SelectValue placeholder="Selecione a jurisdição escolar" />
              </div>
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-primary/10 shadow-premium p-1">
              {classes.map((c: any) => <SelectItem key={c.id} value={c.id} className="rounded-xl font-bold text-[10px] py-3 uppercase tracking-widest">{c.name} — {c.schools?.name}</SelectItem>)}
            </SelectContent>
          </Select>
          {classId && (
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/60" />
              <Input 
                 placeholder="Identificar Aluno" 
                 value={search} 
                 onChange={e => setSearch(e.target.value)} 
                 className="h-14 bg-white/60 border-primary/5 rounded-2xl font-black text-xs uppercase tracking-widest pl-14 shadow-sm hover:border-primary/20 transition-all" 
              />
            </div>
          )}
        </div>
        {classId && filtered.length > 0 && (
          <Button 
            variant="outline" 
            onClick={handleExportAll} 
            className="h-14 px-8 border-primary/10 bg-white/40 backdrop-blur-md hover:bg-primary hover:text-white text-primary rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-premium active:scale-95 transition-all gap-2"
          >
            <Download className="h-4 w-4" /> Exportar Portfólio em Lote
          </Button>
        )}
      </div>

      <QueryStateHandler isLoading={studentsLoading || gradesLoading} isError={false} isEmpty={!classId} emptyMessage="Destaque uma unidade de ensino acima para processar os boletins.">
        {filtered.length === 0 && classId ? (
          <div className="py-24 text-center space-y-6 bg-white/40 backdrop-blur-md rounded-[3rem] border border-dashed border-primary/10 animate-in fade-in zoom-in-95 duration-700">
             <div className="w-24 h-24 rounded-full bg-primary/5 mx-auto flex items-center justify-center text-primary/20 animate-pulse">
                <Search className="h-12 w-12" />
             </div>
             <div className="space-y-2">
                <h3 className="text-lg font-black text-foreground uppercase tracking-widest">Nenhum Registro Identificado</h3>
                <p className="text-xs text-muted-foreground font-black uppercase tracking-[0.2em] opacity-40">Verifique os parâmetros de busca ou se há alunos ativos nesta turma.</p>
             </div>
          </div>
        ) : (
          <div className="grid gap-6">
            {filtered.map(card => (
              <Card key={card.student.id} className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden group hover:bg-white transition-all duration-500">
                <CardHeader className="p-8 pb-4">
                  <div className="flex items-center justify-between flex-wrap gap-6">
                    <div className="flex items-center gap-5">
                       <div className="w-16 h-16 rounded-[1.5rem] bg-primary/5 flex items-center justify-center text-primary group-hover:rotate-6 transition-transform shadow-inner">
                          <GraduationCap className="h-8 w-8" />
                       </div>
                       <div className="flex flex-col">
                          <CardTitle className="text-xl font-black text-foreground tracking-tighter uppercase leading-none group-hover:text-primary transition-colors">
                             {card.student.full_name}
                          </CardTitle>
                          <div className="flex items-center gap-3 mt-2">
                             <Badge variant="outline" className="border-primary/10 text-primary/60 rounded-full h-6 px-3 text-[9px] font-black uppercase tracking-widest bg-white/50">Freq: {card.freqPct}%</Badge>
                             <div className="w-1.5 h-1.5 rounded-full bg-primary/20" />
                             <Badge variant="outline" className="border-indigo-500/10 text-indigo-600 rounded-full h-6 px-3 text-[9px] font-black uppercase tracking-widest bg-indigo-500/5 flex items-center gap-1.5">
                                <TrendingUp className="h-3 w-3" /> Média Geral: {card.generalAvg?.toFixed(1) || "—"}
                             </Badge>
                          </div>
                       </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <Badge className={cn(
                        "rounded-full px-5 h-8 text-[10px] font-black uppercase tracking-[0.15em] border-none shadow-sm",
                        card.finalStatus === "Aprovado" ? "bg-emerald-500/10 text-emerald-600 shadow-emerald-500/5" : 
                        card.finalStatus === "Em Curso" ? "bg-primary/10 text-primary shadow-primary/5" : "bg-rose-500/10 text-rose-600 shadow-rose-500/5"
                      )}>
                        {card.finalStatus}
                      </Badge>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleExportBoletim(card)} 
                        className="w-12 h-12 rounded-2xl bg-white border border-primary/5 text-primary hover:bg-primary hover:text-white transition-all shadow-sm active:scale-95"
                      >
                        <FileText className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto scrollbar-hide">
                  <Table className="border-collapse w-full">
                    <TableHeader>
                      <tr className="bg-primary/[0.02] border-y border-primary/5">
                        <th className="text-left p-6 pl-8 font-black text-[9px] uppercase tracking-widest text-primary/40">Componente Curricular</th>
                        {PERIODS.map(p => <th key={p} className="text-center p-6 font-black text-[9px] uppercase tracking-widest text-primary/40 w-24">{p.replace(" Bimestre", "º")}</th>)}
                        <th className="text-center p-6 font-black text-[9px] uppercase tracking-widest text-primary/40 w-24">Média</th>
                        <th className="text-right p-6 pr-8 font-black text-[9px] uppercase tracking-widest text-primary/40 w-32">Status</th>
                      </tr>
                    </TableHeader>
                    <TableBody>
                      {card.subjectResults.map(r => (
                        <tr key={r.subjectId} className="border-b border-primary/5 hover:bg-primary/[0.01] transition-colors group/row">
                          <td className="p-6 pl-8">
                             <div className="flex items-center gap-3">
                                <Activity className="h-3.5 w-3.5 text-primary/20 group-hover/row:text-primary/60 transition-colors" />
                                <span className="font-black text-foreground text-[11px] uppercase group-hover/row:text-primary transition-colors">{r.subject}</span>
                             </div>
                          </td>
                          {PERIODS.map(p => {
                            const v = r.periodGrades[p]?.value;
                            return (
                              <td key={p} className="text-center p-6">
                                <span className={cn(
                                   "font-black text-xs",
                                   v !== null && v !== undefined ? (v >= passingGrade ? "text-emerald-600" : v >= passingGrade - 2 ? "text-amber-600" : "text-rose-600") : "text-muted-foreground/20"
                                )}>
                                  {v?.toFixed(1) || "—"}
                                </span>
                              </td>
                            );
                          })}
                          <td className="text-center p-6">
                            <div className="flex flex-col items-center">
                               <span className={cn(
                                 "text-sm font-black tracking-tighter", 
                                 r.avg !== null ? (r.avg >= passingGrade ? "text-emerald-600 font-black" : r.avg >= passingGrade - 2 ? "text-amber-600" : "text-rose-600") : "text-muted-foreground/20"
                               )}>
                                 {r.avg?.toFixed(1) || "—"}
                               </span>
                               {r.avg !== null && <div className={cn("w-4 h-0.5 mt-1 rounded-full", r.avg >= passingGrade ? "bg-emerald-500" : r.avg >= passingGrade - 2 ? "bg-amber-500" : "bg-rose-500")} />}
                            </div>
                          </td>
                          <td className="p-6 pr-8 text-right">
                            <Badge className={cn(
                               "rounded-full h-6 px-3 text-[8px] font-black uppercase tracking-widest border-none",
                               r.status === "Aprovado" ? "bg-emerald-500/10 text-emerald-600" : 
                               r.status === "Reprovado" ? "bg-rose-500/10 text-rose-600" : "bg-primary/5 text-primary/60"
                            )}>
                              {r.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
                <div className="p-4 bg-primary/[0.02] border-t border-primary/5 flex justify-end">
                   <button onClick={() => handleExportBoletim(card)} className="flex items-center gap-2 text-[9px] font-black uppercase tracking-wider text-primary/60 hover:text-primary transition-all">
                      Abrir Portfólio Digital <ChevronRight className="h-3 w-3" />
                   </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </QueryStateHandler>
    </div>
  );
};

export default BoletimTab;
