import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, CheckCircle2, Clock, Trophy } from "lucide-react";

export default function LessonProgressTab() {
  const { data: modules, isLoading: loadingModules } = useQuery({
    queryKey: ["lesson-modules"],
    queryFn: async () => {
      const { data, error } = await supabase.from("lesson_modules").select("*, classes(name), subjects(name)").order("display_order");
      if (error) throw error;
      return data;
    },
  });

  const { data: lessons } = useQuery({
    queryKey: ["remote-lessons"],
    queryFn: async () => {
      const { data, error } = await supabase.from("remote_lessons").select("id, title, module_id, duration_minutes").order("display_order");
      if (error) throw error;
      return data;
    },
  });

  const { data: progress } = useQuery({
    queryKey: ["lesson-progress-all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("lesson_progress").select("*");
      if (error) throw error;
      return data;
    },
  });

  if (loadingModules) return <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{[1, 2].map(i => <Skeleton key={i} className="h-40 rounded-xl" />)}</div>;

  const totalLessons = lessons?.length || 0;
  const completedLessons = progress?.filter(p => p.status === "completed").length || 0;
  const totalWatchedMin = Math.round((progress?.reduce((sum, p) => sum + (p.watched_seconds || 0), 0) || 0) / 60);
  const overallPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6 text-center">
            <BookOpen className="h-8 w-8 mx-auto mb-2 text-primary" />
            <p className="text-2xl font-bold">{totalLessons}</p>
            <p className="text-xs text-muted-foreground">Total de Aulas</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-success" />
            <p className="text-2xl font-bold">{completedLessons}</p>
            <p className="text-xs text-muted-foreground">Concluídas</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <Clock className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-2xl font-bold">{totalWatchedMin} min</p>
            <p className="text-xs text-muted-foreground">Tempo de Estudo</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <Trophy className="h-8 w-8 mx-auto mb-2 text-[hsl(var(--warning))]" />
            <p className="text-2xl font-bold">{overallPercent}%</p>
            <p className="text-xs text-muted-foreground">Progresso Geral</p>
          </CardContent>
        </Card>
      </div>

      {/* Progress by Module */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Progresso por Módulo</h2>
        {modules?.map(mod => {
          const modLessons = lessons?.filter(l => l.module_id === mod.id) || [];
          const modCompleted = modLessons.filter(l => progress?.some(p => p.lesson_id === l.id && p.status === "completed")).length;
          const modPercent = modLessons.length > 0 ? Math.round((modCompleted / modLessons.length) * 100) : 0;
          const isFinished = modPercent === 100;

          return (
            <Card key={mod.id} className={isFinished ? "border-success/50" : ""}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{mod.title}</CardTitle>
                  {isFinished && <Badge className="bg-success text-success-foreground gap-1"><CheckCircle2 className="h-3 w-3" /> Completo</Badge>}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>{modCompleted} de {modLessons.length} aulas</span>
                  <span className="font-medium">{modPercent}%</span>
                </div>
                <Progress value={modPercent} className="h-2" />
                <div className="grid grid-cols-1 gap-1">
                  {modLessons.map(l => {
                    const lProgress = progress?.find(p => p.lesson_id === l.id);
                    return (
                      <div key={l.id} className="flex items-center gap-2 text-sm py-1">
                        <CheckCircle2 className={`h-4 w-4 ${lProgress?.status === "completed" ? "text-success" : "text-muted-foreground/30"}`} />
                        <span className={lProgress?.status === "completed" ? "line-through text-muted-foreground" : ""}>{l.title}</span>
                        {l.duration_minutes && <span className="text-xs text-muted-foreground ml-auto">{l.duration_minutes} min</span>}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })}
        {(!modules || modules.length === 0) && (
          <p className="text-center text-muted-foreground py-8">Nenhum módulo disponível</p>
        )}
      </div>
    </div>
  );
}
