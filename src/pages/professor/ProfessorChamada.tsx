import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTeacherGamification } from "@/hooks/useTeacherGamification";
import { useSchoolSelector } from "@/hooks/useSchoolSelector";
import { SchoolSelector } from "@/components/professor/SchoolSelector";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Check, X, Calendar, Lock, Users, Loader2, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useSignedPhotoUrls } from "@/hooks/useSignedPhotoUrl";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { PageTransition } from "@/components/ui/page-transition";

export default function ProfessorChamada() {
  const { profile } = useAuth();
  const { addPoints } = useTeacherGamification();
  const queryClient = useQueryClient();
  const { isMaster, schools, selectedSchoolId, setSelectedSchoolId, effectiveSchoolId } = useSchoolSelector();
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const today = format(new Date(), "yyyy-MM-dd");

  const { data: classes } = useQuery({
    queryKey: ["professor-classes", effectiveSchoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("classes")
        .select("id, name, grade, shift")
        .eq("school_id", effectiveSchoolId!)
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data;
    },
    enabled: !!effectiveSchoolId,
  });

  const { data: isLocked } = useQuery({
    queryKey: ["period-locks-chamada", selectedClassId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("period_locks")
        .select("is_locked")
        .eq("class_id", selectedClassId)
        .eq("is_locked", true)
        .limit(1);
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },
    enabled: !!selectedClassId,
  });

  const { data: students, isLoading: loadingStudents } = useQuery({
    queryKey: ["professor-students", selectedClassId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enrollments")
        .select("student_id, students(id, full_name, photo_url)")
        .eq("class_id", selectedClassId)
        .eq("status", "Matriculado")
        .order("sort_order");
      if (error) throw error;
      return data?.map((e: any) => e.students).filter(Boolean) || [];
    },
    enabled: !!selectedClassId,
  });

  const signedPhotos = useSignedPhotoUrls(students?.map((s: any) => s.photo_url) || []);

  const { data: attendance } = useQuery({
    queryKey: ["professor-attendance", selectedClassId, today],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("attendance")
        .select("student_id, status")
        .eq("class_id", selectedClassId)
        .eq("date", today);
      if (error) throw error;
      return new Map(data?.map((a) => [a.student_id, a.status]) || []);
    },
    enabled: !!selectedClassId,
  });

  // Check if class has a Spot world configured
  const { data: spotWorldConfig } = useQuery({
    queryKey: ["spot-world-for-class", selectedClassId, effectiveSchoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("spot_entities")
        .select("spot_world_id")
        .eq("school_id", effectiveSchoolId!)
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!selectedClassId && !!effectiveSchoolId,
  });

  const [spotSyncing, setSpotSyncing] = useState(false);
  const handleSpotSync = async () => {
    if (!spotWorldConfig?.spot_world_id || !selectedClassId) return;
    setSpotSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke("spot-sync-attendance", {
        body: { classId: selectedClassId, worldId: spotWorldConfig.spot_world_id },
      });
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["professor-attendance", selectedClassId, today] });
      toast.success(`Spot: ${data.presentes} presentes, ${data.ausentes} ausentes${data.nao_mapeados > 0 ? `, ${data.nao_mapeados} não mapeados` : ""}`);
    } catch (err: any) {
      toast.error(`Erro ao sincronizar Spot: ${err.message}`);
    } finally {
      setSpotSyncing(false);
    }
  };

  const toggleAttendance = useMutation({
    mutationFn: async ({ studentId, status }: { studentId: string; status: string }) => {
      if (isLocked) throw new Error("Período bloqueado");
      const { error } = await supabase
        .from("attendance")
        .upsert({
          student_id: studentId,
          class_id: selectedClassId,
          date: today,
          status,
          teacher_id: profile?.id,
        }, { onConflict: "student_id,class_id,date" });
      if (error) throw error;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["professor-attendance", selectedClassId, today] });
      if (!isMaster) addPoints({ points: 10, action: "chamada" });
      // Fire-and-forget: notify parents on absence
      if (variables.status === "Falta") {
        supabase.functions.invoke("notify-parent-attendance", {
          body: { student_id: variables.studentId, status: variables.status, date: today, class_id: selectedClassId },
        }).catch((err) => console.error("Notify parent error:", err));
      }
    },
    onError: (err: any) => toast.error(err.message === "Período bloqueado" ? "Período bloqueado. Contate a coordenação." : "Erro ao registrar presença"),
  });

  // Batch mark all present
  const [batchLoading, setBatchLoading] = useState(false);
  const handleMarkAllPresent = async () => {
    if (!students || students.length === 0 || isLocked) return;
    setBatchLoading(true);
    try {
      const upserts = students.map((s: any) => ({
        student_id: s.id,
        class_id: selectedClassId,
        date: today,
        status: "Presente",
        teacher_id: profile?.id,
      }));
      const { error } = await supabase
        .from("attendance")
        .upsert(upserts, { onConflict: "student_id,class_id,date" });
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["professor-attendance", selectedClassId, today] });
      if (!isMaster) addPoints({ points: 10, action: "chamada" });
      toast.success(`Todos os ${students.length} alunos marcados como presentes!`);
    } catch {
      toast.error("Erro ao marcar presença em lote.");
    } finally {
      setBatchLoading(false);
    }
  };

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  const selectedClass = classes?.find((c) => c.id === selectedClassId);
  const registeredCount = attendance?.size || 0;
  const presentCount = students?.filter((s: any) => attendance?.get(s.id) === "Presente").length ?? 0;
  const absentCount = students?.filter((s: any) => attendance?.get(s.id) === "Falta").length ?? 0;

  return (
    <PageTransition>
    <div className="px-4 py-4 space-y-4">
      <div>
        <h1 className="text-xl font-bold">Chamada</h1>
        <p className="text-sm text-muted-foreground flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5" />
          {format(new Date(), "EEEE, dd 'de' MMMM", { locale: ptBR })}
        </p>
      </div>

      {isMaster && (
        <SchoolSelector schools={schools} value={selectedSchoolId} onChange={(id) => { setSelectedSchoolId(id); setSelectedClassId(""); }} />
      )}

      <Select value={selectedClassId} onValueChange={setSelectedClassId}>
        <SelectTrigger>
          <SelectValue placeholder="Selecione a turma" />
        </SelectTrigger>
        <SelectContent>
          {classes?.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.name} — {c.grade} ({c.shift})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {selectedClass && (
        <div className="space-y-3">
          {/* Status bar */}
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="secondary">{selectedClass.shift}</Badge>
            <Badge variant="outline">{selectedClass.grade}</Badge>
            {isLocked && (
              <Badge variant="destructive" className="flex items-center gap-1">
                <Lock className="h-3 w-3" /> Bloqueado
              </Badge>
            )}
            {students && (
              <div className="flex items-center gap-2 ml-auto text-xs">
                <span className="text-emerald-600 font-medium">{presentCount} ✓</span>
                <span className="text-destructive font-medium">{absentCount} ✗</span>
                <span className="text-muted-foreground">{registeredCount}/{students.length}</span>
              </div>
            )}
          </div>

          {/* Batch action */}
          {students && students.length > 0 && !isLocked && (
            <Button
              variant="outline"
              size="sm"
              className="w-full gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
              onClick={handleMarkAllPresent}
              disabled={batchLoading}
            >
              {batchLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4" />}
              Marcar Todos Presentes
            </Button>
          )}

          {/* Spot Virtual sync */}
          {spotWorldConfig?.spot_world_id && !isLocked && (
            <Button
              variant="outline"
              size="sm"
              className="w-full gap-2 border-primary/30 text-primary hover:bg-primary/5"
              onClick={handleSpotSync}
              disabled={spotSyncing}
            >
              {spotSyncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}
              Sincronizar Presença via Spot Virtual
            </Button>
          )}
        </div>
      )}

      {loadingStudents ? (
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
      ) : students && students.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {students.map((student: any) => {
            const status = attendance?.get(student.id);
            const isPresent = status === "Presente";
            const isAbsent = status === "Falta";
            const disabled = isLocked || toggleAttendance.isPending || batchLoading;
            return (
              <Card key={student.id} className={cn("p-3 flex flex-col items-center gap-2 transition-all duration-200", isPresent && "ring-2 ring-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/20", isAbsent && "ring-2 ring-red-400/40 bg-red-50/50 dark:bg-red-950/20", isLocked && "opacity-60")}>
                <Avatar className="h-14 w-14 border-2 border-border">
                  {signedPhotos[student.photo_url] && <AvatarImage src={signedPhotos[student.photo_url]} />}
                  <AvatarFallback className="text-sm font-bold bg-primary/10 text-primary">{getInitials(student.full_name)}</AvatarFallback>
                </Avatar>
                <p className="text-xs font-medium text-center leading-tight line-clamp-2">{student.full_name}</p>
                <div className="flex gap-2 w-full">
                  <button disabled={disabled} onClick={() => toggleAttendance.mutate({ studentId: student.id, status: "Presente" })} className={cn("flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium transition-all active:scale-95 disabled:opacity-50", isPresent ? "bg-emerald-500 text-white shadow-sm" : "bg-muted text-muted-foreground hover:bg-emerald-100 dark:hover:bg-emerald-900/30")}>
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button disabled={disabled} onClick={() => toggleAttendance.mutate({ studentId: student.id, status: "Falta" })} className={cn("flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium transition-all active:scale-95 disabled:opacity-50", isAbsent ? "bg-red-500 text-white shadow-sm" : "bg-muted text-muted-foreground hover:bg-red-100 dark:hover:bg-red-900/30")}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : selectedClassId ? (
        <p className="text-center text-muted-foreground py-8">Nenhum aluno matriculado nesta turma.</p>
      ) : (
        <p className="text-center text-muted-foreground py-8">{isMaster && !effectiveSchoolId ? "Selecione uma escola primeiro." : "Selecione uma turma para iniciar a chamada."}</p>
      )}
    </div>
    </PageTransition>
  );
}
