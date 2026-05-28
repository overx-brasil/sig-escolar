import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSchoolSelector } from "@/hooks/useSchoolSelector";
import { useAuth } from "@/contexts/AuthContext";
import { isMasterRole } from "@/lib/roleHelpers";
import { useTeacherGamification } from "@/hooks/useTeacherGamification";
import { SchoolSelector } from "@/components/professor/SchoolSelector";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { Save, Loader2, Pencil, X, Lock } from "lucide-react";
import { useSignedPhotoUrls } from "@/hooks/useSignedPhotoUrl";
import { PageTransition } from "@/components/ui/page-transition";

export default function ProfessorBoletim() {
  const { isMaster, schools, selectedSchoolId, setSelectedSchoolId, effectiveSchoolId } = useSchoolSelector();
  const { profile } = useAuth();
  const { addPoints } = useTeacherGamification();
  const queryClient = useQueryClient();

  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [editingPeriod, setEditingPeriod] = useState<string>("");
  const [editGrades, setEditGrades] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const isTeacherOrMaster = profile?.role === "professor" || isMasterRole(profile?.role);

  const { data: classes } = useQuery({
    queryKey: ["professor-classes-boletim", effectiveSchoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("classes")
        .select("id, name, grade, shift, education_level")
        .eq("school_id", effectiveSchoolId!)
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data;
    },
    enabled: !!effectiveSchoolId,
  });

  const { data: subjects } = useQuery({
    queryKey: ["professor-subjects-boletim"],
    queryFn: async () => {
      const { data, error } = await supabase.from("subjects").select("id, name").eq("is_active", true).order("name");
      if (error) throw error;
      const seen = new Set<string>();
      return (data || []).filter((s) => {
        if (seen.has(s.name)) return false;
        seen.add(s.name);
        return true;
      });
    },
  });

  // Period locks query
  const { data: periodLocks } = useQuery({
    queryKey: ["period-locks-boletim", selectedClassId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("period_locks")
        .select("evaluation_period, is_locked")
        .eq("class_id", selectedClassId)
        .eq("is_locked", true);
      if (error) throw error;
      return new Set((data || []).map(l => l.evaluation_period));
    },
    enabled: !!selectedClassId,
  });

  // Evaluation config for the selected class
  const selectedClass = classes?.find((c) => c.id === selectedClassId);
  const { data: evalConfig } = useQuery({
    queryKey: ["eval-config-boletim", selectedClass?.education_level, effectiveSchoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("evaluation_configs")
        .select("passing_grade, recovery_replaces, has_recovery")
        .eq("education_level", selectedClass!.education_level)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!selectedClass?.education_level,
  });

  // Exempted subjects per enrollment
  const { data: exemptions } = useQuery({
    queryKey: ["exemptions-boletim", selectedClassId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enrollments")
        .select("student_id, exempted_subjects")
        .eq("class_id", selectedClassId)
        .eq("status", "Matriculado");
      if (error) throw error;
      const map = new Map<string, string[]>();
      (data || []).forEach(e => {
        if (e.exempted_subjects?.length) map.set(e.student_id, e.exempted_subjects);
      });
      return map;
    },
    enabled: !!selectedClassId,
  });

  const { data: students, isLoading } = useQuery({
    queryKey: ["professor-boletim-students", selectedClassId],
    queryFn: async () => {
      const { data: enrollments, error } = await supabase
        .from("enrollments")
        .select("student_id, students(id, full_name, photo_url)")
        .eq("class_id", selectedClassId)
        .eq("status", "Matriculado")
        .order("sort_order");
      if (error) throw error;
      const studentList = enrollments?.map((e: any) => e.students).filter(Boolean) || [];
      const { data: grades } = await supabase
        .from("grades")
        .select("student_id, evaluation_period, grade_value, grade_concept, subject_id, final_grade, final_status")
        .eq("class_id", selectedClassId);
      const gradesMap = new Map<string, any[]>();
      grades?.forEach((g) => {
        const arr = gradesMap.get(g.student_id) || [];
        arr.push(g);
        gradesMap.set(g.student_id, arr);
      });
      return studentList.map((s: any) => ({ ...s, grades: gradesMap.get(s.id) || [] }));
    },
    enabled: !!selectedClassId,
  });

  const signedPhotos = useSignedPhotoUrls(students?.map((s: any) => s.photo_url) || []);

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  const PERIODS = ["1º Bimestre", "2º Bimestre", "3º Bimestre", "4º Bimestre"];

  const isPeriodLocked = (period: string) => periodLocks?.has(period) ?? false;

  const isSubjectExempt = (studentId: string, subjectId: string) => {
    const exList = exemptions?.get(studentId);
    return exList?.includes(subjectId) ?? false;
  };

  const startEditing = (period: string) => {
    if (!selectedSubjectId) {
      toast.error("Selecione uma disciplina para editar notas.");
      return;
    }
    if (isPeriodLocked(period)) {
      toast.error("Este período está bloqueado. Contate a coordenação.");
      return;
    }
    setEditingPeriod(period);
    const initial: Record<string, string> = {};
    students?.forEach((s: any) => {
      if (isSubjectExempt(s.id, selectedSubjectId)) return;
      const grade = s.grades.find(
        (g: any) => g.evaluation_period === period && g.subject_id === selectedSubjectId
      );
      initial[s.id] = grade?.grade_value?.toString() || "";
    });
    setEditGrades(initial);
  };

  const cancelEditing = () => {
    setEditingPeriod("");
    setEditGrades({});
  };

  const handleSave = async () => {
    if (!selectedClassId || !selectedSubjectId || !editingPeriod) return;
    if (isPeriodLocked(editingPeriod)) {
      toast.error("Este período está bloqueado.");
      return;
    }
    setSaving(true);
    const passingGrade = evalConfig?.passing_grade ?? 6;

    try {
      for (const [studentId, value] of Object.entries(editGrades)) {
        if (isSubjectExempt(studentId, selectedSubjectId)) continue;
        const val = value ? parseFloat(value) : null;
        if (value && isNaN(val!)) continue;

        // Calculate final_grade and final_status
        let finalGrade = val;
        let finalStatus: string | null = null;
        if (val !== null) {
          finalStatus = val >= passingGrade ? "Aprovado" : "Recuperação";
          finalGrade = val;
        }

        const { data: existing } = await supabase
          .from("grades")
          .select("id")
          .eq("student_id", studentId)
          .eq("class_id", selectedClassId)
          .eq("subject_id", selectedSubjectId)
          .eq("evaluation_period", editingPeriod)
          .maybeSingle();

        if (existing) {
          await supabase.from("grades").update({
            grade_value: val,
            final_grade: finalGrade,
            final_status: finalStatus,
            teacher_id: profile?.id,
          }).eq("id", existing.id);
        } else if (val !== null) {
          await supabase.from("grades").insert({
            student_id: studentId,
            class_id: selectedClassId,
            subject_id: selectedSubjectId,
            evaluation_period: editingPeriod,
            grade_value: val,
            final_grade: finalGrade,
            final_status: finalStatus,
            teacher_id: profile?.id,
          });
        }
      }

      toast.success("Notas salvas com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["professor-boletim-students"] });

      if (isTeacherOrMaster) {
        addPoints({ points: 20, action: "notas" });
      }

      cancelEditing();
    } catch {
      toast.error("Erro ao salvar notas.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageTransition>
    <div className="px-4 py-4 space-y-4">
      <h1 className="text-xl font-bold">Boletim</h1>

      {isMaster && (
        <SchoolSelector schools={schools} value={selectedSchoolId} onChange={(id) => { setSelectedSchoolId(id); setSelectedClassId(""); }} />
      )}

      <Select value={selectedClassId} onValueChange={(v) => { setSelectedClassId(v); cancelEditing(); }}>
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

      {selectedClassId && (
        <Select value={selectedSubjectId} onValueChange={(v) => { setSelectedSubjectId(v); cancelEditing(); }}>
          <SelectTrigger>
            <SelectValue placeholder="Filtrar por disciplina (para editar)" />
          </SelectTrigger>
          <SelectContent>
            {subjects?.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
      ) : students && students.length > 0 ? (
        <div className="space-y-3">
          {students.map((student: any) => {
            const exempt = selectedSubjectId ? isSubjectExempt(student.id, selectedSubjectId) : false;
            return (
              <Card key={student.id} className={exempt ? "opacity-50" : ""}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <Avatar className="h-10 w-10">
                      {signedPhotos[student.photo_url] && <AvatarImage src={signedPhotos[student.photo_url]} />}
                      <AvatarFallback className="text-xs font-bold bg-primary/10 text-primary">{getInitials(student.full_name)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="font-semibold text-sm">{student.full_name}</p>
                      {exempt && <Badge variant="outline" className="text-[10px]">Isento</Badge>}
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {PERIODS.map((period) => {
                      const isEditing = editingPeriod === period;
                      const locked = isPeriodLocked(period);
                      const grade = student.grades.find((g: any) =>
                        g.evaluation_period === period &&
                        (selectedSubjectId ? g.subject_id === selectedSubjectId : true)
                      );

                      return (
                        <div key={period} className="text-center">
                          <div className="flex items-center justify-center gap-0.5 mb-1">
                            <p className="text-[10px] text-muted-foreground">{period.replace(" Bimestre", "º Bi")}</p>
                            {locked ? (
                              <Lock className="h-2.5 w-2.5 text-muted-foreground" />
                            ) : !isEditing && selectedSubjectId && isTeacherOrMaster && !exempt && (
                              <button onClick={() => startEditing(period)} className="text-muted-foreground hover:text-primary">
                                <Pencil className="h-2.5 w-2.5" />
                              </button>
                            )}
                          </div>
                          {isEditing && !exempt ? (
                            <Input
                              type="number"
                              step="0.1"
                              min="0"
                              max="10"
                              className="h-7 text-xs text-center w-full"
                              value={editGrades[student.id] || ""}
                              onChange={(e) => setEditGrades(prev => ({ ...prev, [student.id]: e.target.value }))}
                            />
                          ) : (
                            <Badge variant={grade ? "default" : "outline"} className="text-xs">
                              {grade?.grade_value?.toFixed(1) || grade?.grade_concept || "—"}
                            </Badge>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {editingPeriod && (
            <div className="flex gap-2 sticky bottom-4">
              <Button onClick={handleSave} disabled={saving} className="flex-1">
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />}
                Salvar Notas
              </Button>
              <Button variant="outline" onClick={cancelEditing} disabled={saving}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      ) : selectedClassId ? (
        <p className="text-center text-muted-foreground py-8">Nenhum aluno nesta turma.</p>
      ) : (
        <p className="text-center text-muted-foreground py-8">{isMaster && !effectiveSchoolId ? "Selecione uma escola primeiro." : "Selecione uma turma."}</p>
      )}
    </div>
    </PageTransition>
  );
}
