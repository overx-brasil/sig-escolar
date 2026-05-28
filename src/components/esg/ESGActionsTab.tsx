import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Lightbulb, Check, X, Play, CheckCircle, Sparkles, ChevronDown, Star } from "lucide-react";
import { toast } from "sonner";
import { isMasterRole } from "@/lib/roleHelpers";

export default function ESGActionsTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const isMaster = isMasterRole(profile?.role || "");
  const [generating, setGenerating] = useState(false);

  const { data: actions } = useQuery({
    queryKey: ["esg-ai-actions", profile?.school_id],
    queryFn: async () => {
      let query = supabase.from("esg_ai_actions").select("*").order("created_at", { ascending: false });
      if (profile?.school_id && !isMaster) {
        query = query.eq("school_id", profile.school_id);
      }
      const { data } = await query;
      return data ?? [];
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const updates: any = { status };
      if (status === "aceita") {
        updates.accepted_by = profile?.id;
        updates.accepted_at = new Date().toISOString();
      }
      if (status === "concluida") {
        updates.completed_at = new Date().toISOString();
      }
      const { error } = await supabase.from("esg_ai_actions").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["esg-ai-actions"] });
      toast.success("Ação atualizada");
    },
  });

  const handleGenerateSuggestions = async () => {
    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-agent-chat", {
        body: {
          message: "Analise os dados ESG da rede escolar e sugira 5 ações concretas para reduzir a pegada de carbono. Para cada ação, informe: título, descrição, impacto estimado em kgCO₂/mês, economia estimada em R$/mês, dificuldade (facil/medio/dificil), prioridade (alta/media/baixa), e seu raciocínio. Responda APENAS em JSON com array de objetos.",
          userId: profile?.id,
          userRole: profile?.role,
          schoolId: profile?.school_id,
        },
      });

      if (error) throw error;

      // Try to parse JSON from response
      const responseText = data?.response || data?.message || "";
      const jsonMatch = responseText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const suggestions = JSON.parse(jsonMatch[0]);
        for (const s of suggestions) {
          await supabase.from("esg_ai_actions").insert({
            school_id: profile?.school_id || null,
            action_type: "reducao",
            priority: s.prioridade || s.priority || "media",
            title: s.titulo || s.title || "Ação sugerida",
            description: s.descricao || s.description || "",
            estimated_co2_impact: s.impacto_co2 || s.co2_impact || 0,
            estimated_co2_impact_kg: s.impacto_co2 || s.co2_impact || 0,
            estimated_cost_savings: s.economia || s.cost_savings || 0,
            estimated_cost_savings_brl: s.economia || s.cost_savings || 0,
            implementation_difficulty: s.dificuldade || s.difficulty || "medio",
            ai_reasoning: s.raciocinio || s.reasoning || "",
            status: "sugerida",
          });
        }
        toast.success(`${suggestions.length} sugestões geradas pela IA!`);
      } else {
        toast.info("A IA respondeu mas não foi possível extrair sugestões estruturadas.");
      }

      queryClient.invalidateQueries({ queryKey: ["esg-ai-actions"] });
    } catch (err: any) {
      toast.error("Erro ao gerar sugestões: " + err.message);
    } finally {
      setGenerating(false);
    }
  };

  const priorityColors: Record<string, string> = {
    alta: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    media: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    baixa: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  };

  const difficultyStars: Record<string, number> = { facil: 1, medio: 2, dificil: 3 };

  const statusButtons = (action: any) => {
    const s = action.status;
    if (s === "sugerida") return (
      <div className="flex gap-2 flex-wrap">
        <Button size="sm" variant="outline" onClick={() => updateStatus.mutate({ id: action.id, status: "aceita" })}><Check className="h-3 w-3 mr-1" /> Aceitar</Button>
        <Button size="sm" variant="ghost" onClick={() => updateStatus.mutate({ id: action.id, status: "descartada" })}><X className="h-3 w-3 mr-1" /> Descartar</Button>
      </div>
    );
    if (s === "aceita") return (
      <div className="flex gap-2 flex-wrap">
        <Button size="sm" variant="outline" onClick={() => updateStatus.mutate({ id: action.id, status: "em_andamento" })}><Play className="h-3 w-3 mr-1" /> Iniciar</Button>
        <Button size="sm" variant="ghost" onClick={() => updateStatus.mutate({ id: action.id, status: "descartada" })}><X className="h-3 w-3 mr-1" /> Descartar</Button>
      </div>
    );
    if (s === "em_andamento") return (
      <Button size="sm" variant="outline" onClick={() => updateStatus.mutate({ id: action.id, status: "concluida" })}><CheckCircle className="h-3 w-3 mr-1" /> Concluir</Button>
    );
    return <Badge variant="outline" className="text-xs">{s}</Badge>;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-yellow-500" />
            Ações Sugeridas pela IA
          </CardTitle>
          <Button size="sm" onClick={handleGenerateSuggestions} disabled={generating}>
            <Sparkles className="h-4 w-4 mr-1" />
            {generating ? "Gerando..." : "Gerar Novas Sugestões"}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {(actions ?? []).length > 0 ? (
          <div className="space-y-3">
            {(actions ?? []).map((action: any) => (
              <div key={action.id} className="p-4 rounded-lg border space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <Badge className={priorityColors[action.priority] || ""}>{action.priority}</Badge>
                      {action.implementation_difficulty && (
                        <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                          {Array.from({ length: difficultyStars[action.implementation_difficulty] || 1 }).map((_, i) => (
                            <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
                          ))}
                        </span>
                      )}
                    </div>
                    <h4 className="font-medium text-sm">{action.title}</h4>
                    <p className="text-xs text-muted-foreground mt-1">{action.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  {(action.estimated_co2_impact_kg || action.estimated_co2_impact) && (
                    <span>🌿 {Number(action.estimated_co2_impact_kg || action.estimated_co2_impact).toFixed(1)} kgCO₂/mês</span>
                  )}
                  {(action.estimated_cost_savings_brl || action.estimated_cost_savings) && (
                    <span>💰 R$ {Number(action.estimated_cost_savings_brl || action.estimated_cost_savings).toFixed(0)}/mês</span>
                  )}
                </div>
                {action.ai_reasoning && (
                  <Collapsible>
                    <CollapsibleTrigger className="text-xs text-primary flex items-center gap-1 hover:underline">
                      <ChevronDown className="h-3 w-3" /> Raciocínio da IA
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <p className="text-xs text-muted-foreground mt-1 p-2 bg-muted/50 rounded">{action.ai_reasoning}</p>
                    </CollapsibleContent>
                  </Collapsible>
                )}
                {statusButtons(action)}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-6">
            Nenhuma ação sugerida ainda. Clique em "Gerar Novas Sugestões" para que a IA analise seus dados.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
