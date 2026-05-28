import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Copy, Trash2, Users, MessageSquare, Eye, Percent } from "lucide-react";
import { toast } from "sonner";
import { NpsSurveyFormDialog } from "./NpsSurveyFormDialog";

export function NpsSurveysTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);

  const { data: surveys, isLoading } = useQuery({
    queryKey: ["nps_surveys"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("nps_surveys")
        .select("*, nps_responses(count)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Fetch access logs grouped by survey
  const { data: accessCounts } = useQuery({
    queryKey: ["nps_access_counts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("nps_access_log").select("survey_id");
      if (error) throw error;
      const counts: Record<string, number> = {};
      (data ?? []).forEach((row: any) => {
        counts[row.survey_id] = (counts[row.survey_id] ?? 0) + 1;
      });
      return counts;
    },
  });

  // Fetch individual NPS scores per survey
  const { data: surveyScores } = useQuery({
    queryKey: ["nps_survey_scores"],
    queryFn: async () => {
      const { data, error } = await supabase.from("nps_responses").select("survey_id, nps_score");
      if (error) throw error;
      const grouped: Record<string, number[]> = {};
      (data ?? []).forEach((r: any) => {
        if (r.nps_score != null) {
          if (!grouped[r.survey_id]) grouped[r.survey_id] = [];
          grouped[r.survey_id].push(r.nps_score);
        }
      });
      const scores: Record<string, number> = {};
      for (const [sid, arr] of Object.entries(grouped)) {
        const promoters = arr.filter((s) => s >= 9).length;
        const detractors = arr.filter((s) => s <= 6).length;
        scores[sid] = Math.round(((promoters - detractors) / arr.length) * 100);
      }
      return scores;
    },
  });

  const toggleActive = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { error } = await supabase.from("nps_surveys").update({ is_active: active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nps_surveys"] });
      toast.success("Status atualizado!");
    },
  });

  const deleteSurvey = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("nps_surveys").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nps_surveys"] });
      toast.success("Pesquisa excluída!");
    },
  });

  const copyPublicLink = (token: string) => {
    const url = `${window.location.origin}/nps/${token}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copiado para a área de transferência!");
  };

  const audienceLabels: Record<string, string> = {
    alunos: "Alunos",
    professores: "Professores",
    pais: "Pais",
    comunidade: "Comunidade",
  };

  const getNpsColor = (score: number) => {
    if (score >= 50) return "text-green-600 bg-green-50 border-green-200";
    if (score >= 0) return "text-yellow-600 bg-yellow-50 border-yellow-200";
    return "text-red-600 bg-red-50 border-red-200";
  };

  return (
    <div className="space-y-4 mt-4">
      <div className="flex justify-end">
        <Button className="gap-2" onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4" /> Nova Pesquisa NPS
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-lg" />)}</div>
      ) : (surveys ?? []).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <MessageSquare className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>Nenhuma pesquisa NPS criada</p>
            <p className="text-sm mt-1">Crie pesquisas de satisfação para alunos, pais e comunidade</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(surveys ?? []).map((s: any) => {
            const responseCount = s.nps_responses?.[0]?.count ?? 0;
            const accesses = accessCounts?.[s.id] ?? 0;
            const conversionRate = accesses > 0 ? Math.round((responseCount / accesses) * 100) : 0;
            const nps = surveyScores?.[s.id];

            return (
              <Card key={s.id}>
                <CardContent className="py-4 px-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{s.title}</p>
                      {s.description && <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{s.description}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      {nps !== undefined && (
                        <span className={`text-sm font-bold px-2 py-0.5 rounded border ${getNpsColor(nps)}`}>
                          NPS {nps}
                        </span>
                      )}
                      <Badge variant={s.is_active ? "default" : "secondary"}>
                        {s.is_active ? "Ativa" : "Inativa"}
                      </Badge>
                    </div>
                  </div>

                  {/* Mini-metrics */}
                  <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground flex-wrap">
                    <Badge variant="outline">{s.survey_type === "external" ? "Externo" : "Interno"}</Badge>
                    <Badge variant="outline">{audienceLabels[s.target_audience] || s.target_audience}</Badge>
                    <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{responseCount} respostas</span>
                    {s.survey_type === "external" && (
                      <>
                        <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{accesses} acessos</span>
                        <span className="flex items-center gap-1"><Percent className="h-3.5 w-3.5" />{conversionRate}% conversão</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-3 flex-wrap">
                    {s.survey_type === "external" && s.public_token && (
                      <Button variant="outline" size="sm" className="gap-1" onClick={() => copyPublicLink(s.public_token)}>
                        <Copy className="h-3.5 w-3.5" /> Copiar Link
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleActive.mutate({ id: s.id, active: !s.is_active })}
                    >
                      {s.is_active ? "Desativar" : "Ativar"}
                    </Button>
                    <Button variant="ghost" size="icon" className="ml-auto text-destructive" onClick={() => deleteSurvey.mutate(s.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <NpsSurveyFormDialog open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
