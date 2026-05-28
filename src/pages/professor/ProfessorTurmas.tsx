import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useSchoolSelector } from "@/hooks/useSchoolSelector";
import { SchoolSelector } from "@/components/professor/SchoolSelector";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Users, ChevronRight, CheckSquare, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { PageTransition } from "@/components/ui/page-transition";

export default function ProfessorTurmas() {
  const navigate = useNavigate();
  const { isMaster, schools, selectedSchoolId, setSelectedSchoolId, effectiveSchoolId } = useSchoolSelector();

  const hoje = new Date();
  const inicioMes = format(startOfMonth(hoje), "yyyy-MM-dd");
  const fimMes = format(endOfMonth(hoje), "yyyy-MM-dd");

  const { data: classes, isLoading } = useQuery({
    queryKey: ["professor-turmas", effectiveSchoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("classes")
        .select("id, name, grade, shift, education_level")
        .eq("school_id", effectiveSchoolId!)
        .eq("is_active", true)
        .order("name");
      if (error) throw error;

      // Fetch counts, attendance %, avg grade for each class
      const enriched = await Promise.all(
        data.map(async (c) => {
          // Student count
          const { count } = await supabase
            .from("enrollments")
            .select("*", { count: "exact", head: true })
            .eq("class_id", c.id)
            .eq("status", "Matriculado");

          // Attendance this month
          const { data: attData } = await supabase
            .from("attendance")
            .select("status")
            .eq("class_id", c.id)
            .gte("date", inicioMes)
            .lte("date", fimMes);
          const attTotal = attData?.length ?? 0;
          const attPresent = attData?.filter(a => a.status === "Presente").length ?? 0;
          const attRate = attTotal > 0 ? Math.round((attPresent / attTotal) * 100) : null;

          // Average grades
          const { data: gradeData } = await supabase
            .from("grades")
            .select("grade_value")
            .eq("class_id", c.id)
            .not("grade_value", "is", null);
          const grades = (gradeData ?? []).map(g => g.grade_value!).filter(v => v !== null);
          const avgGrade = grades.length > 0 ? Math.round((grades.reduce((a, b) => a + b, 0) / grades.length) * 10) / 10 : null;

          return { ...c, studentCount: count || 0, attRate, avgGrade };
        })
      );
      return enriched;
    },
    enabled: !!effectiveSchoolId,
  });

  if (isLoading) {
    return (
      <div className="px-4 py-4 space-y-3">
        <Skeleton className="h-8 w-32" />
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
      </div>
    );
  }

  return (
    <PageTransition>
    <div className="px-4 py-4 space-y-4">
      <h1 className="text-xl font-bold">Minhas Turmas</h1>

      {isMaster && (
        <SchoolSelector schools={schools} value={selectedSchoolId} onChange={setSelectedSchoolId} />
      )}

      {!effectiveSchoolId && isMaster ? (
        <p className="text-center text-muted-foreground py-8">Selecione uma escola para ver as turmas.</p>
      ) : (
        <div className="space-y-3">
          {classes?.map((c) => (
            <Card key={c.id} className="cursor-pointer hover:shadow-md transition-shadow active:scale-[0.98]" onClick={() => navigate(`/professor/turmas/${c.id}`)}>
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{c.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-[10px]">{c.grade}</Badge>
                      <Badge variant="outline" className="text-[10px]">{c.shift}</Badge>
                      <span className="text-xs text-muted-foreground">{c.studentCount} alunos</span>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
                </div>

                {/* Metrics row */}
                <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t">
                  <div className="flex items-center gap-2">
                    <CheckSquare className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-muted-foreground">Frequência</span>
                        <span className={cn(
                          "text-xs font-semibold",
                          c.attRate === null ? "text-muted-foreground" :
                          c.attRate >= 85 ? "text-emerald-600" :
                          c.attRate >= 75 ? "text-amber-600" : "text-destructive"
                        )}>
                          {c.attRate !== null ? `${c.attRate}%` : "—"}
                        </span>
                      </div>
                      {c.attRate !== null && (
                        <Progress value={c.attRate} className={cn("h-1.5 mt-1", c.attRate < 75 && "[&>div]:bg-destructive", c.attRate >= 75 && c.attRate < 85 && "[&>div]:bg-amber-500")} />
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-muted-foreground">Média</span>
                        <span className={cn(
                          "text-xs font-semibold",
                          c.avgGrade === null ? "text-muted-foreground" :
                          c.avgGrade >= 6 ? "text-blue-600" :
                          c.avgGrade >= 5 ? "text-amber-600" : "text-destructive"
                        )}>
                          {c.avgGrade !== null ? c.avgGrade.toFixed(1) : "—"}
                        </span>
                      </div>
                      {c.avgGrade !== null && (
                        <Progress value={c.avgGrade * 10} className={cn("h-1.5 mt-1 [&>div]:bg-blue-500", c.avgGrade < 5 && "[&>div]:bg-destructive", c.avgGrade >= 5 && c.avgGrade < 6 && "[&>div]:bg-amber-500")} />
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {classes?.length === 0 && (
            <p className="text-center text-muted-foreground py-8">Nenhuma turma encontrada.</p>
          )}
        </div>
      )}
    </div>
    </PageTransition>
  );
}
