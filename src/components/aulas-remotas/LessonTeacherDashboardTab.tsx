import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { BookOpen, Users, CheckCircle2, TrendingUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function LessonTeacherDashboardTab() {
  const { data: lessons, isLoading } = useQuery({
    queryKey: ["remote-lessons"],
    queryFn: async () => {
      const { data, error } = await supabase.from("remote_lessons").select("id, title, module_id, is_published, created_at").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: progress } = useQuery({
    queryKey: ["lesson-progress-all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("lesson_progress").select("*, students(full_name)");
      if (error) throw error;
      return data;
    },
  });

  const { data: modules } = useQuery({
    queryKey: ["lesson-modules"],
    queryFn: async () => {
      const { data, error } = await supabase.from("lesson_modules").select("id, title");
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) return <div className="grid grid-cols-1 md:grid-cols-4 gap-4">{[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-28" />)}</div>;

  const totalLessons = lessons?.length || 0;
  const publishedLessons = lessons?.filter(l => l.is_published).length || 0;
  const uniqueStudents = new Set(progress?.map(p => p.student_id)).size;
  const completedCount = progress?.filter(p => p.status === "completed").length || 0;
  const completionRate = progress && progress.length > 0 ? Math.round((completedCount / progress.length) * 100) : 0;

  // Engagement by day of week
  const dayNames = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const engagementByDay = dayNames.map((name, i) => {
    const count = progress?.filter(p => {
      const d = new Date(p.last_accessed_at || p.created_at || "");
      return d.getDay() === i;
    }).length || 0;
    return { day: name, acessos: count };
  });

  // Student table: aggregate per student
  const studentMap = new Map<string, { name: string; completed: number; inProgress: number; totalSeconds: number; lastAccess: string }>();
  progress?.forEach(p => {
    const name = (p as any).students?.full_name || "—";
    const existing = studentMap.get(p.student_id) || { name, completed: 0, inProgress: 0, totalSeconds: 0, lastAccess: "" };
    if (p.status === "completed") existing.completed++;
    else if (p.status === "in_progress") existing.inProgress++;
    existing.totalSeconds += p.watched_seconds || 0;
    if (!existing.lastAccess || (p.last_accessed_at && p.last_accessed_at > existing.lastAccess)) {
      existing.lastAccess = p.last_accessed_at || "";
    }
    studentMap.set(p.student_id, existing);
  });

  return (
    <div className="space-y-6">
      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6 text-center">
          <BookOpen className="h-8 w-8 mx-auto mb-2 text-primary" />
          <p className="text-2xl font-bold">{publishedLessons}/{totalLessons}</p>
          <p className="text-xs text-muted-foreground">Aulas Publicadas</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <Users className="h-8 w-8 mx-auto mb-2 text-primary" />
          <p className="text-2xl font-bold">{uniqueStudents}</p>
          <p className="text-xs text-muted-foreground">Alunos Ativos</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-success" />
          <p className="text-2xl font-bold">{completedCount}</p>
          <p className="text-xs text-muted-foreground">Conclusões</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <TrendingUp className="h-8 w-8 mx-auto mb-2 text-[hsl(var(--warning))]" />
          <p className="text-2xl font-bold">{completionRate}%</p>
          <p className="text-xs text-muted-foreground">Taxa de Conclusão</p>
        </CardContent></Card>
      </div>

      {/* Engagement Chart */}
      <Card>
        <CardHeader><CardTitle className="text-base">Engajamento por Dia da Semana</CardTitle></CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={engagementByDay}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="acessos" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Student Progress Table */}
      <Card>
        <CardHeader><CardTitle className="text-base">Progresso por Aluno</CardTitle></CardHeader>
        <CardContent>
          {studentMap.size === 0 ? (
            <p className="text-center text-muted-foreground py-6">Nenhum dado de progresso ainda</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Aluno</TableHead>
                    <TableHead>Concluídas</TableHead>
                    <TableHead>Em Andamento</TableHead>
                    <TableHead>Tempo Total</TableHead>
                    <TableHead>Progresso</TableHead>
                    <TableHead>Último Acesso</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array.from(studentMap.entries()).map(([id, s]) => {
                    const _total = s.completed + s.inProgress;
                    const pct = totalLessons > 0 ? Math.round((s.completed / totalLessons) * 100) : 0;
                    return (
                      <TableRow key={id}>
                        <TableCell className="font-medium">{s.name}</TableCell>
                        <TableCell><Badge className="bg-success text-success-foreground">{s.completed}</Badge></TableCell>
                        <TableCell><Badge variant="outline">{s.inProgress}</Badge></TableCell>
                        <TableCell>{Math.round(s.totalSeconds / 60)} min</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 min-w-[120px]">
                            <Progress value={pct} className="h-2 flex-1" />
                            <span className="text-xs">{pct}%</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">{s.lastAccess ? new Date(s.lastAccess).toLocaleDateString("pt-BR") : "—"}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
