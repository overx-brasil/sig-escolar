import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MetricCard } from "./MetricCard";
import { Brain, AlertTriangle, Users, HeartPulse } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PsicologoDashboard() {
  const { profile } = useAuth();

  const { data: screenings } = useQuery({
    queryKey: ["psicologo-screenings", profile?.school_id],
    queryFn: async () => {
      const query = supabase
        .from("mental_health_screenings")
        .select("id, risk_level, referral_needed, created_at");
      if (profile?.school_id) query.eq("school_id", profile.school_id);
      const { data } = await query;
      return data || [];
    },
    enabled: !!profile,
  });

  const { data: referrals } = useQuery({
    queryKey: ["psicologo-referrals", profile?.school_id],
    queryFn: async () => {
      const query = supabase
        .from("mental_health_referrals")
        .select("id, status, referral_type");
      if (profile?.school_id) query.eq("school_id", profile.school_id);
      const { data } = await query;
      return data || [];
    },
    enabled: !!profile,
  });

  const pendingReferral = screenings?.filter((s) => s.referral_needed === true).length ?? 0;
  const activeReferrals = referrals?.filter((r) => r.status === "em_andamento" || r.status === "pendente").length ?? 0;
  const totalScreenings = screenings?.length ?? 0;

  const riskDistribution = {
    critico: screenings?.filter((s) => s.risk_level === "critico").length ?? 0,
    alto: screenings?.filter((s) => s.risk_level === "alto").length ?? 0,
    moderado: screenings?.filter((s) => s.risk_level === "moderado").length ?? 0,
    baixo: screenings?.filter((s) => s.risk_level === "baixo").length ?? 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Painel do Psicólogo</h1>
        <p className="text-muted-foreground text-sm">
          Visão geral de triagens e encaminhamentos de saúde mental
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Triagens p/ Encaminhar"
          value={pendingReferral}
          iconComponent={AlertTriangle}
          borderColor="border-l-warning"
          gradient="bg-gradient-to-br from-amber-500 to-amber-600"
        />
        <MetricCard
          title="Encaminhamentos Ativos"
          value={activeReferrals}
          iconComponent={HeartPulse}
          borderColor="border-l-primary"
          gradient="bg-gradient-to-br from-violet-500 to-violet-600"
        />
        <MetricCard
          title="Total de Triagens"
          value={totalScreenings}
          iconComponent={Brain}
          borderColor="border-l-accent"
          gradient="bg-gradient-to-br from-blue-500 to-blue-600"
        />
        <MetricCard
          title="Alunos Acompanhados"
          value={activeReferrals + pendingReferral}
          iconComponent={Users}
          borderColor="border-l-success"
          gradient="bg-gradient-to-br from-emerald-500 to-emerald-600"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Triagens por Nível de Risco</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Crítico", value: riskDistribution.critico, color: "bg-destructive text-destructive-foreground" },
              { label: "Alto", value: riskDistribution.alto, color: "bg-orange-500 text-white" },
              { label: "Moderado", value: riskDistribution.moderado, color: "bg-warning text-warning-foreground" },
              { label: "Baixo", value: riskDistribution.baixo, color: "bg-success text-white" },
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
