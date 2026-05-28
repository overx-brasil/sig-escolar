import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line,
} from "recharts";
import { TrendingUp, ThumbsUp, Minus, ThumbsDown, MessageSquare, Eye, Percent, Download, Users } from "lucide-react";
import { useState } from "react";
import { exportToCsv } from "@/lib/exportCsv";

export function NpsResultsDashboard() {
  const [selectedSurvey, setSelectedSurvey] = useState<string>("all");

  const { data: surveys } = useQuery({
    queryKey: ["nps_surveys_for_dashboard"],
    queryFn: async () => {
      const { data, error } = await supabase.from("nps_surveys").select("id, title").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: responses, isLoading } = useQuery({
    queryKey: ["nps_responses_dashboard", selectedSurvey],
    queryFn: async () => {
      let query = supabase.from("nps_responses").select("*, nps_surveys(title, target_audience)").order("submitted_at", { ascending: false });
      if (selectedSurvey !== "all") {
        query = query.eq("survey_id", selectedSurvey);
      }
      const { data, error } = await query.limit(500);
      if (error) throw error;
      return data;
    },
  });

  const { data: accessLogs } = useQuery({
    queryKey: ["nps_access_log_dashboard", selectedSurvey],
    queryFn: async () => {
      let query = supabase.from("nps_access_log").select("id, survey_id, accessed_at");
      if (selectedSurvey !== "all") {
        query = query.eq("survey_id", selectedSurvey);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const totalAccesses = accessLogs?.length ?? 0;
  const scored = (responses ?? []).filter((r: any) => r.nps_score != null);
  const promoters = scored.filter((r: any) => r.nps_score >= 9);
  const passives = scored.filter((r: any) => r.nps_score >= 7 && r.nps_score <= 8);
  const detractors = scored.filter((r: any) => r.nps_score <= 6);
  const totalResponses = scored.length;
  const responseRate = totalAccesses > 0 ? Math.round((totalResponses / totalAccesses) * 100) : 0;

  const npsScore = scored.length > 0
    ? Math.round(((promoters.length - detractors.length) / scored.length) * 100)
    : 0;

  const distribution = Array.from({ length: 11 }, (_, i) => ({
    score: i.toString(),
    count: scored.filter((r: any) => r.nps_score === i).length,
  }));

  const pieData = [
    { name: "Promotores", value: promoters.length, color: "hsl(var(--primary))" },
    { name: "Neutros", value: passives.length, color: "hsl(var(--muted-foreground))" },
    { name: "Detratores", value: detractors.length, color: "hsl(var(--destructive))" },
  ].filter((d) => d.value > 0);

  // Temporal evolution: responses per day
  const dailyMap = new Map<string, number>();
  scored.forEach((r: any) => {
    const day = new Date(r.submitted_at).toLocaleDateString("pt-BR");
    dailyMap.set(day, (dailyMap.get(day) ?? 0) + 1);
  });
  const dailyData = Array.from(dailyMap.entries())
    .map(([date, count]) => ({ date, count }))
    .reverse();

  const comments = (responses ?? []).filter((r: any) => r.comment?.trim()).slice(0, 20);

  const getNpsColor = (score: number) => {
    if (score >= 50) return "text-green-600";
    if (score >= 0) return "text-yellow-600";
    return "text-red-600";
  };

  const audienceLabels: Record<string, string> = {
    alunos: "Aluno", professores: "Professor", pais: "Pai/Responsável", comunidade: "Comunidade",
  };

  const handleExportCsv = () => {
    const headers = ["Nome", "Tipo", "Score NPS", "Comentário", "Data"];
    const rows = (responses ?? []).map((r: any) => [
      r.respondent_name || "Anônimo",
      audienceLabels[r.respondent_type] || r.respondent_type,
      r.nps_score,
      r.comment || "",
      new Date(r.submitted_at).toLocaleDateString("pt-BR"),
    ]);
    exportToCsv("nps-respostas.csv", headers, rows);
  };

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={selectedSurvey} onValueChange={setSelectedSurvey}>
          <SelectTrigger className="w-72">
            <SelectValue placeholder="Filtrar por pesquisa..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as pesquisas</SelectItem>
            {(surveys ?? []).map((s: any) => (
              <SelectItem key={s.id} value={s.id}>{s.title}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {totalResponses > 0 && (
          <Button variant="outline" size="sm" className="gap-2 ml-auto" onClick={handleExportCsv}>
            <Download className="h-4 w-4" /> Exportar CSV
          </Button>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : scored.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <TrendingUp className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>Nenhuma resposta NPS disponível</p>
            <p className="text-sm mt-1">Os resultados aparecerão quando as pesquisas forem respondidas</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Top metrics row */}
          <div className="grid gap-4 sm:grid-cols-3 md:grid-cols-6">
            <Card>
              <CardContent className="pt-6 text-center">
                <p className={`text-4xl font-bold ${getNpsColor(npsScore)}`}>{npsScore}</p>
                <p className="text-sm text-muted-foreground mt-1">Score NPS</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Eye className="h-7 w-7 text-blue-500" />
                  <div>
                    <p className="text-2xl font-bold">{totalAccesses}</p>
                    <p className="text-sm text-muted-foreground">Acessos</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Percent className="h-7 w-7 text-indigo-500" />
                  <div>
                    <p className="text-2xl font-bold">{responseRate}%</p>
                    <p className="text-sm text-muted-foreground">Taxa de Resposta</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <ThumbsUp className="h-7 w-7 text-green-500" />
                  <div>
                    <p className="text-2xl font-bold">{promoters.length}</p>
                    <p className="text-sm text-muted-foreground">Promotores</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Minus className="h-7 w-7 text-yellow-500" />
                  <div>
                    <p className="text-2xl font-bold">{passives.length}</p>
                    <p className="text-sm text-muted-foreground">Neutros</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <ThumbsDown className="h-7 w-7 text-red-500" />
                  <div>
                    <p className="text-2xl font-bold">{detractors.length}</p>
                    <p className="text-sm text-muted-foreground">Detratores</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Charts row */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Distribuição de Notas</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={distribution}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="score" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Respostas" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Composição</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-center">
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                        {pieData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-muted-foreground">Sem dados</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Temporal evolution */}
          {dailyData.length > 1 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" /> Evolução Temporal de Respostas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" name="Respostas" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Respondent table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="h-5 w-5" /> Detalhamento de Respondentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Comentário</TableHead>
                      <TableHead>Data</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(responses ?? []).slice(0, 50).map((r: any) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">{r.respondent_name || "Anônimo"}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{audienceLabels[r.respondent_type] || r.respondent_type}</Badge>
                        </TableCell>
                        <TableCell>
                          {r.nps_score != null && (
                            <Badge variant={r.nps_score >= 9 ? "default" : r.nps_score >= 7 ? "secondary" : "destructive"}>
                              {r.nps_score}/10
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="max-w-xs truncate">{r.comment || "—"}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(r.submitted_at).toLocaleDateString("pt-BR")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Comments */}
          {comments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" /> Comentários Recentes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {comments.map((r: any) => (
                    <div key={r.id} className="border rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        {r.nps_score != null && (
                          <Badge variant={r.nps_score >= 9 ? "default" : r.nps_score >= 7 ? "secondary" : "destructive"}>
                            {r.nps_score}/10
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {r.respondent_name || r.respondent_type} • {new Date(r.submitted_at).toLocaleDateString("pt-BR")}
                        </span>
                      </div>
                      <p className="text-sm">{r.comment}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
