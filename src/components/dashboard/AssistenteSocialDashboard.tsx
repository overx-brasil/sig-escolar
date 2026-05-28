import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MetricCard } from "./MetricCard";
import { Search, Users, MapPin, ArrowRightLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AssistenteSocialDashboard() {
  const { profile } = useAuth();

  const { data: cases } = useQuery({
    queryKey: ["assistente-social-cases", profile?.school_id],
    queryFn: async () => {
      const query = supabase
        .from("busca_ativa_cases")
        .select("id, status, consecutive_absences, created_at");
      if (profile?.school_id) query.eq("school_id", profile.school_id);
      const { data } = await query;
      return data || [];
    },
    enabled: !!profile,
  });

  const { data: actions } = useQuery({
    queryKey: ["assistente-social-actions", profile?.school_id],
    queryFn: async () => {
      const caseIds = cases?.map((c) => c.id) || [];
      if (caseIds.length === 0) return [];
      const { data } = await supabase
        .from("busca_ativa_actions")
        .select("id, action_type, action_date, case_id")
        .in("case_id", caseIds);
      return data || [];
    },
    enabled: !!cases && cases.length > 0,
  });

  const activeCases = cases?.filter((c) => c.status === "aberto" || c.status === "em_andamento").length ?? 0;
  const resolvedCases = cases?.filter((c) => c.status === "resolvido").length ?? 0;
  const totalCases = cases?.length ?? 0;
  const visits = actions?.filter((a) => a.action_type === "visita_domiciliar").length ?? 0;

  const statusDistribution = {
    aberto: cases?.filter((c) => c.status === "aberto").length ?? 0,
    em_andamento: cases?.filter((c) => c.status === "em_andamento").length ?? 0,
    resolvido: cases?.filter((c) => c.status === "resolvido").length ?? 0,
    encerrado: cases?.filter((c) => c.status === "encerrado").length ?? 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Painel do Assistente Social</h1>
        <p className="text-muted-foreground text-sm">
          Acompanhamento de busca ativa e encaminhamentos intersetoriais
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Casos Ativos"
          value={activeCases}
          iconComponent={Search}
          borderColor="border-l-warning"
          gradient="bg-gradient-to-br from-amber-500 to-amber-600"
        />
        <MetricCard
          title="Visitas Realizadas"
          value={visits}
          iconComponent={MapPin}
          borderColor="border-l-primary"
          gradient="bg-gradient-to-br from-emerald-600 to-emerald-700"
        />
        <MetricCard
          title="Casos Resolvidos"
          value={resolvedCases}
          iconComponent={ArrowRightLeft}
          borderColor="border-l-success"
          gradient="bg-gradient-to-br from-green-500 to-green-600"
        />
        <MetricCard
          title="Total de Alunos"
          value={totalCases}
          iconComponent={Users}
          borderColor="border-l-accent"
          gradient="bg-gradient-to-br from-blue-500 to-blue-600"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Situação dos Casos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Abertos", value: statusDistribution.aberto, color: "bg-destructive text-destructive-foreground" },
              { label: "Em Andamento", value: statusDistribution.em_andamento, color: "bg-warning text-warning-foreground" },
              { label: "Resolvidos", value: statusDistribution.resolvido, color: "bg-success text-white" },
              { label: "Encerrados", value: statusDistribution.encerrado, color: "bg-muted text-muted-foreground" },
            ].map((item) => (
              <div
                key={item.label}
                className={`rounded-lg p-4 text-center ${item.color}`}
              >
                <p className="text-2xl font-bold">{item.value}</p>
                <p className="text-sm font-medium opacity-90">{item.label}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
