import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckSquare, Loader2, FileDown, FileText, Lock, UserCheck, Sparkles, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";
import { useTeacherGamification } from "@/hooks/useTeacherGamification";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

type AttendanceStatus = "Presente" | "Falta" | "Falta Justificada";

interface Props {
  students: any[] | undefined;
  loadingStudents: boolean;
  records: Record<string, { status: AttendanceStatus; justification: string }>;
  setRecords: React.Dispatch<React.SetStateAction<Record<string, { status: AttendanceStatus; justification: string }>>>;
  isLocked: boolean;
  currentPeriod: string;
  canManage: boolean;
  saving: boolean;
  onSave: () => void;
  onMarkAllPresent: () => void;
  getStudentFrequency: (id: string) => number | null;
  date: string;
  classes: any[] | undefined;
  classId: string;
}

export default function AttendanceEntryTab({
  students, loadingStudents, records, setRecords, isLocked, currentPeriod,
  canManage, saving, onSave, onMarkAllPresent, getStudentFrequency, date, classes, classId,
}: Props) {
  const { addPoints, xpProgress, gamification } = useTeacherGamification();
  const [showCelebration, setShowCelebration] = useState(false);
  const totalStudents = students?.length || 0;
  const markedCount = Object.values(records).filter(r => r.status).length;
  const counts = {
    naoMarcado: totalStudents - markedCount,
    presente: Object.values(records).filter(r => r.status === "Presente").length,
    falta: Object.values(records).filter(r => r.status === "Falta").length,
    justificada: Object.values(records).filter(r => r.status === "Falta Justificada").length,
  };

  const notMarkedConfig = { label: "⏳ Não marcado", className: "bg-muted text-muted-foreground border border-border" };
  const statusConfig: Record<AttendanceStatus, { label: string; className: string }> = {
    Presente: { label: "✅ Presente", className: "bg-success text-success-foreground" },
    Falta: { label: "❌ Falta", className: "bg-destructive text-destructive-foreground" },
    "Falta Justificada": { label: "⚠️ Justificada", className: "bg-warning text-warning-foreground" },
  };

  const toggleStatus = (studentId: string) => {
    if (isLocked) return;
    setRecords(prev => {
      const current = prev[studentId]?.status;
      const cycle: AttendanceStatus[] = ["Presente", "Falta", "Falta Justificada"];
      const currentIdx = current ? cycle.indexOf(current) : -1;
      const next = cycle[(currentIdx + 1) % cycle.length];
      return { ...prev, [studentId]: { ...prev[studentId], status: next, justification: next === "Falta Justificada" ? prev[studentId]?.justification || "" : "" } };
    });
  };

  return (
    <div className="space-y-3">
      {isLocked && (
        <div className="flex items-center gap-2 p-3 rounded-md bg-warning/10 border border-warning">
          <Lock className="h-4 w-4 text-warning" />
          <span className="text-sm font-medium">Período {currentPeriod} encerrado — frequência bloqueada</span>
          <Badge variant="secondary">Somente leitura</Badge>
        </div>
      )}

      {students?.length ? (
        <>
          <div className="flex items-center justify-between flex-wrap gap-4 bg-white/40 backdrop-blur-md p-4 rounded-3xl border border-primary/5">
            <div className="flex gap-6">
              <div className="flex flex-col">
                 <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Pendentes</span>
                 <span className="text-xl font-black text-slate-400">{counts.naoMarcado}</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[10px] font-black uppercase text-emerald-600 tracking-widest">Presentes</span>
                 <span className="text-xl font-black text-emerald-600">{counts.presente}</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[10px] font-black uppercase text-rose-600 tracking-widest">Faltas</span>
                 <span className="text-xl font-black text-rose-600">{counts.falta}</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[10px] font-black uppercase text-amber-600 tracking-widest">Justificadas</span>
                 <span className="text-xl font-black text-amber-600">{counts.justificada}</span>
              </div>
            </div>
            <div className="flex gap-2">
              {canManage && !isLocked && (
                <Button variant="outline" size="sm" onClick={onMarkAllPresent} className="rounded-xl border-primary/10 text-primary font-black uppercase text-[10px] tracking-widest h-10 gap-2">
                  <UserCheck className="h-4 w-4" /> Marcar Todos
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => {
                exportToCsv(`frequencia_${date}.csv`,
                  ["Aluno", "Status", "Justificativa"],
                  students.map((s: any) => [s.full_name, records[s.id]?.status || "Não marcado", records[s.id]?.justification || ""])
                );
              }} className="rounded-xl border-slate-200 text-slate-600 font-black uppercase text-[10px] tracking-widest h-10 gap-2">
                <FileDown className="h-4 w-4" /> CSV
              </Button>
              <Button variant="outline" size="sm" onClick={() => {
                const selectedClass = classes?.find(c => c.id === classId);
                exportToPdf({
                  title: "Relatório de Frequência",
                  subtitle: `Turma: ${selectedClass?.name} — ${(selectedClass as any)?.schools?.name} | Data: ${date}`,
                  filename: `frequencia_${date}.pdf`,
                  headers: ["Nº", "Aluno", "Status", "Justificativa"],
                  rows: students.map((s: any, i: number) => [i + 1, s.full_name, records[s.id]?.status || "Não marcado", records[s.id]?.justification || ""]),
                  summary: [
                    { label: "Presentes", value: counts.presente },
                    { label: "Faltas", value: counts.falta },
                    { label: "Justificadas", value: counts.justificada },
                    { label: "Total", value: students.length },
                  ],
                });
              }} className="rounded-xl border-slate-200 text-slate-600 font-black uppercase text-[10px] tracking-widest h-10 gap-2">
                <FileText className="h-4 w-4" /> PDF
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-tour="attendance-list">
            {students.map((s: any) => {
              const status = records[s.id]?.status;
              const config = status ? statusConfig[status] : notMarkedConfig;
              const freq = getStudentFrequency(s.id);
              return (
                <Card key={s.id} className={cn(
                  "border-none shadow-soft rounded-3xl transition-all duration-300 group/card",
                  status === "Presente" ? "bg-emerald-500/5 hover:bg-emerald-500/10" : 
                  status === "Falta" ? "bg-rose-500/5 hover:bg-rose-500/10" : 
                  status === "Falta Justificada" ? "bg-amber-500/5 hover:bg-amber-500/10" : 
                  "bg-white hover:shadow-premium"
                )}>
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-white border border-primary/5 shadow-sm flex items-center justify-center font-black text-slate-400 group-hover/card:scale-110 transition-transform">
                          {s.full_name?.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900 uppercase tracking-tight leading-none mb-1">{s.full_name}</p>
                          <div className="flex items-center gap-2">
                             {freq !== null && freq < 75 && (
                               <Badge className="bg-rose-500 text-white border-none rounded-full px-2 text-[8px] font-black uppercase tracking-widest h-4">
                                  ⚠ {freq}%
                               </Badge>
                             )}
                             <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Matrícula: {s.id.slice(0, 5)}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div 
                         className={cn(
                           "w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-90",
                           status ? "bg-white shadow-sm border border-primary/5" : "bg-slate-50 text-slate-300"
                         )}
                         onClick={() => toggleStatus(s.id)}
                      >
                         <CheckSquare className={cn("h-5 w-5", status ? "text-primary" : "opacity-20")} />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge
                        className={cn(
                          "cursor-pointer select-none flex-1 justify-center h-12 rounded-2xl font-black text-[10px] uppercase tracking-widest border-none shadow-sm transition-all active:scale-95", 
                          config.className, 
                          isLocked && "opacity-60 cursor-not-allowed"
                        )}
                        onClick={() => toggleStatus(s.id)}
                      >
                        {config.label}
                      </Badge>
                    </div>

                    {status === "Falta Justificada" && (
                      <Input
                        placeholder="Motivo da ausência..."
                        value={records[s.id]?.justification || ""}
                        disabled={isLocked}
                        onChange={e => setRecords(prev => ({ ...prev, [s.id]: { ...prev[s.id], justification: e.target.value } }))}
                        className="w-full h-10 rounded-xl bg-white/50 border-amber-500/20 text-[10px] font-bold uppercase"
                      />
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {canManage && (
            <div className="relative">
              <AnimatePresence>
                {showCelebration && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.5, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: -40 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-x-0 flex justify-center pointer-events-none z-50"
                  >
                    <div className="bg-primary text-white px-6 py-3 rounded-full shadow-2xl flex items-center gap-2 font-black uppercase tracking-tighter italic">
                       <Sparkles className="h-5 w-5 animate-pulse" /> +15 XP: Frequência Completa!
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <Button 
                onClick={async () => {
                  await onSave();
                  if (markedCount === totalStudents && totalStudents > 0) {
                    addPoints({ points: 15, action: "attendance_complete" });
                    setShowCelebration(true);
                    toast.success("Excelente! Você ganhou +15 XP pela pontualidade.");
                    setTimeout(() => setShowCelebration(false), 3000);
                  }
                }} 
                disabled={saving || isLocked} 
                className="w-full h-14 text-lg gap-2 bg-success hover:bg-success/90 rounded-2xl shadow-soft hover:shadow-premium transition-all" 
                data-tour="btn-save-attendance"
              >
                {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckSquare className="h-5 w-5" />}
                {isLocked ? "Período Encerrado" : "Salvar Frequência"}
              </Button>
              
              <div className="mt-4 p-4 rounded-2xl bg-primary/5 border border-primary/10 flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    <TrendingUp className="h-5 w-5 text-primary" />
                    <div>
                       <p className="text-[10px] font-black uppercase text-muted-foreground">Seu Progresso de Nível</p>
                       <p className="text-sm font-bold">Nível {gamification?.level || 1}</p>
                    </div>
                 </div>
                 <div className="flex-1 max-w-[120px] ml-4">
                    <div className="h-2 bg-primary/10 rounded-full overflow-hidden">
                       <motion.div 
                         initial={{ width: 0 }}
                         animate={{ width: `${xpProgress}%` }}
                         className="h-full bg-primary"
                       />
                    </div>
                 </div>
              </div>
            </div>
          )}
        </>
      ) : !loadingStudents ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">Nenhum aluno enturmado nesta turma</CardContent></Card>
      ) : (
        <Skeleton className="h-64" />
      )}
    </div>
  );
}
