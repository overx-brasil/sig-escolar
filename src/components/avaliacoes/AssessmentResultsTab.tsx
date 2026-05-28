import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { BarChart3, TrendingUp, Users, Award, Download } from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";

export function AssessmentResultsTab() {
  const [selectedAssessment, setSelectedAssessment] = useState<string>("all");

  const { data: assessments } = useQuery({
    queryKey: ["assessments_for_filter"],
    queryFn: async () => {
      const { data, error } = await supabase.from("assessments").select("id, title").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: submissions, isLoading } = useQuery({
    queryKey: ["assessment_submissions_all", selectedAssessment],
    queryFn: async () => {
      let query = supabase
        .from("assessment_submissions")
        .select("*, assessments(title, assessment_type, passing_score), students(full_name)")
        .eq("status", "corrigida")
        .order("submitted_at", { ascending: false })
        .limit(200);
      if (selectedAssessment !== "all") {
        query = query.eq("assessment_id", selectedAssessment);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const totalSubmissions = submissions?.length ?? 0;
  const avgScore = totalSubmissions > 0
    ? (submissions ?? []).reduce((sum, s) => sum + (s.max_score ? ((s.score ?? 0) / s.max_score) * 100 : 0), 0) / totalSubmissions
    : 0;

  const getPassingThreshold = (s: any) => {
    const passing = s.assessments?.passing_score ? Number(s.assessments.passing_score) : 60;
    return passing;
  };

  const passCount = (submissions ?? []).filter((s) => {
    const pct = s.max_score ? ((s.score ?? 0) / s.max_score) * 100 : 0;
    return pct >= getPassingThreshold(s);
  }).length;

  // Distribution chart data
  const distributionBuckets = [
    { range: "0-20%", min: 0, max: 20 },
    { range: "21-40%", min: 21, max: 40 },
    { range: "41-60%", min: 41, max: 60 },
    { range: "61-80%", min: 61, max: 80 },
    { range: "81-100%", min: 81, max: 100 },
  ];

  const distributionData = distributionBuckets.map((bucket) => ({
    range: bucket.range,
    count: (submissions ?? []).filter((s) => {
      const pct = s.max_score ? ((s.score ?? 0) / s.max_score) * 100 : 0;
      return pct >= bucket.min && pct <= bucket.max;
    }).length,
  }));

  const handleExportCsv = () => {
    if (!submissions?.length) return;
    const headers = ["Aluno", "Avaliação", "Nota", "Percentual", "Status"];
    const rows = submissions.map((s: any) => {
      const pct = s.max_score ? ((s.score ?? 0) / s.max_score) * 100 : 0;
      return [
        s.students?.full_name ?? "—",
        s.assessments?.title ?? "—",
        `${s.score ?? 0}/${s.max_score ?? 0}`,
        `${pct.toFixed(1)}%`,
        pct >= getPassingThreshold(s) ? "Aprovado" : "Abaixo",
      ];
    });
    exportToCsv("resultados-avaliacoes", headers, rows);
  };

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={selectedAssessment} onValueChange={setSelectedAssessment}>
          <SelectTrigger className="w-72">
            <SelectValue placeholder="Filtrar por avaliação..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as avaliações</SelectItem>
            {(assessments ?? []).map((a: any) => (
              <SelectItem key={a.id} value={a.id}>{a.title}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" className="gap-1 ml-auto" onClick={handleExportCsv} disabled={!submissions?.length}>
          <Download className="h-4 w-4" /> Exportar CSV
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Users className="h-8 w-8 text-primary" />
              <div>
                <p className="text-2xl font-bold">{totalSubmissions}</p>
                <p className="text-sm text-muted-foreground">Submissões corrigidas</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-primary" />
              <div>
                <p className="text-2xl font-bold">{avgScore.toFixed(1)}%</p>
                <p className="text-sm text-muted-foreground">Média geral</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Award className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-2xl font-bold">{totalSubmissions > 0 ? ((passCount / totalSubmissions) * 100).toFixed(0) : 0}%</p>
                <p className="text-sm text-muted-foreground">Taxa de aprovação</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : totalSubmissions === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <BarChart3 className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>Nenhum resultado disponível</p>
            <p className="text-sm mt-1">Os resultados aparecerão após as avaliações serem respondidas e corrigidas</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Distribuição de Notas</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={distributionData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="range" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Alunos" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Resultados Recentes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Aluno</TableHead>
                      <TableHead>Avaliação</TableHead>
                      <TableHead>Nota</TableHead>
                      <TableHead>%</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(submissions ?? []).map((s: any) => {
                      const pct = s.max_score ? ((s.score ?? 0) / s.max_score) * 100 : 0;
                      const passing = getPassingThreshold(s);
                      return (
                        <TableRow key={s.id}>
                          <TableCell className="font-medium">{s.students?.full_name ?? "—"}</TableCell>
                          <TableCell>{s.assessments?.title ?? "—"}</TableCell>
                          <TableCell>{s.score ?? 0}/{s.max_score ?? 0}</TableCell>
                          <TableCell>{pct.toFixed(0)}%</TableCell>
                          <TableCell>
                            <Badge variant={pct >= passing ? "default" : "destructive"}>
                              {pct >= passing ? "Aprovado" : "Abaixo"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
