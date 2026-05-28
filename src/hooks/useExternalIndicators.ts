import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface EducationIndicator {
  id: string;
  source: string;
  indicator_name: string;
  indicator_code: string | null;
  state_code: string | null;
  municipality_code: string | null;
  municipality_name: string | null;
  period: string;
  value: number | null;
  unit: string | null;
  metadata: any;
  fetched_at: string | null;
}

export interface IdebGoal {
  id: string;
  year: number;
  education_level: string;
  entity_type: string;
  entity_name: string;
  inep_code: string | null;
  projected_goal: number | null;
  actual_result: number | null;
  previous_result: number | null;
  source: string | null;
}

export function useExternalIndicators(stateCode = "23") {
  const queryClient = useQueryClient();

  const { data: indicators, isLoading: loadingIndicators } = useQuery({
    queryKey: ["external-indicators", stateCode],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("education_indicators")
        .select("*")
        .eq("state_code", stateCode)
        .order("period", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data || []) as EducationIndicator[];
    },
  });

  const { data: idebGoals, isLoading: loadingIdeb } = useQuery({
    queryKey: ["ideb-goals", stateCode],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ideb_goals")
        .select("*")
        .eq("inep_code", stateCode)
        .order("year", { ascending: true })
        .limit(200);
      if (error) throw error;
      return (data || []) as IdebGoal[];
    },
  });

  const syncAllMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("inep-indicators", {
        body: { action: "sync_all" },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      const details = data?.details;
      const parts: string[] = [];
      if (details?.ibge > 0) parts.push(`${details.ibge} IBGE`);
      if (details?.ideb > 0) parts.push(`${details.ideb} IDEB`);
      const summary = parts.length > 0 ? parts.join(" + ") : "0";
      toast.success(`Dados atualizados! ${summary} registros sincronizados.`);
      if (details?.errors?.length > 0) {
        toast.warning(`Avisos: ${details.errors.join("; ")}`);
      }
      queryClient.invalidateQueries({ queryKey: ["external-indicators"] });
      queryClient.invalidateQueries({ queryKey: ["ideb-goals"] });
    },
    onError: (err) => {
      toast.error("Erro ao sincronizar dados: " + (err as Error).message);
    },
  });

  // Group indicators by type
  const analfabetismo = (indicators || []).filter((i) =>
    i.indicator_name?.includes("Analfabetismo")
  );
  const instrucao = (indicators || []).filter((i) =>
    i.indicator_name?.includes("Instrução")
  );
  const anosEstudo = (indicators || []).filter((i) =>
    i.indicator_name?.includes("Anos Médios")
  );

  // IDEB by education level
  const idebAnosIniciais = (idebGoals || []).filter(
    (g) => g.education_level === "Anos Iniciais"
  );
  const idebAnosFinais = (idebGoals || []).filter(
    (g) => g.education_level === "Anos Finais"
  );

  // Latest values
  const latestAnalfabetismo = analfabetismo.length > 0 ? analfabetismo[0] : null;
  const latestInstrucao = instrucao.length > 0 ? instrucao[0] : null;
  const latestAnosEstudo = anosEstudo.length > 0 ? anosEstudo[0] : null;

  const lastFetchedAt = indicators?.length
    ? indicators.reduce((latest, i) => {
        if (!i.fetched_at) return latest;
        return !latest || i.fetched_at > latest ? i.fetched_at : latest;
      }, "" as string)
    : null;

  return {
    indicators: indicators || [],
    idebGoals: idebGoals || [],
    analfabetismo,
    instrucao,
    anosEstudo,
    idebAnosIniciais,
    idebAnosFinais,
    latestAnalfabetismo,
    latestInstrucao,
    latestAnosEstudo,
    lastFetchedAt,
    isLoading: loadingIndicators || loadingIdeb,
    syncAll: syncAllMutation.mutate,
    isSyncingAll: syncAllMutation.isPending,
  };
}
