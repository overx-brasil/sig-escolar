import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { MetricCard, FinanceProgressCard } from "./MetricCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ClipboardList, Bus, Wallet, TrendingUp, Landmark, BarChart3 } from "lucide-react";

const QUICK_LINKS = [
  { label: "Matrículas", icon: ClipboardList, href: "/matriculas" },
  { label: "Transporte", icon: Bus, href: "/transporte" },
  { label: "Financeiro", icon: Wallet, href: "/financeiro" },
  { label: "Painel FUNDEB", icon: TrendingUp, href: "/fundeb" },
  { label: "Recursos Federais", icon: Landmark, href: "/recursos-federais" },
  { label: "Relatórios", icon: BarChart3, href: "/relatorios" },
];

export default function ConselheiroFundebDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const { data: enrollmentCount } = useQuery({
    queryKey: ["fundeb-enrollments"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("enrollments")
        .select("id", { count: "exact", head: true })
        .eq("status", "active");
      if (error) throw error;
      return count || 0;
    },
  });

  const { data: transportStats } = useQuery({
    queryKey: ["fundeb-transport"],
    queryFn: async () => {
      const [vehicles, routes] = await Promise.all([
        supabase.from("transport_vehicles").select("id", { count: "exact", head: true }),
        supabase.from("transport_routes").select("id", { count: "exact", head: true }),
      ]);
      return {
        vehicles: vehicles.count || 0,
        routes: routes.count || 0,
      };
    },
  });

  const { data: budgetPrograms } = useQuery({
    queryKey: ["fundeb-budget"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("budget_programs")
        .select("name, total_budget, executed_amount, category")
        .eq("academic_year", new Date().getFullYear());
      if (error) throw error;
      return data || [];
    },
  });

  const totalBudget = budgetPrograms?.reduce((s, p) => s + (p.total_budget || 0), 0) || 0;
  const totalExecuted = budgetPrograms?.reduce((s, p) => s + (p.executed_amount || 0), 0) || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Olá, {profile?.full_name?.split(" ")[0] || "Conselheiro FUNDEB"}! 👋
        </h1>
        <p className="text-muted-foreground">
          Painel de acompanhamento do Conselho do FUNDEB
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard
          title="Matrículas Ativas"
          value={enrollmentCount ?? "—"}
          icon="🎓"
          borderColor="border-l-primary"
        />
        <MetricCard
          title="Veículos"
          value={transportStats?.vehicles ?? "—"}
          icon="🚌"
          borderColor="border-l-accent"
        />
        <MetricCard
          title="Rotas"
          value={transportStats?.routes ?? "—"}
          icon="🗺️"
          borderColor="border-l-secondary"
        />
        <MetricCard
          title="Orçamento Total"
          value={totalBudget ? `R$ ${(totalBudget / 1000).toFixed(0)}k` : "—"}
          icon="💰"
          borderColor="border-l-success"
        />
      </div>

      {budgetPrograms && budgetPrograms.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Execução Orçamentária</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FinanceProgressCard
              label="Orçamento Geral"
              current={totalExecuted}
              total={totalBudget}
            />
            {budgetPrograms.slice(0, 4).map((p) => (
              <FinanceProgressCard
                key={p.name}
                label={p.name}
                current={p.executed_amount || 0}
                total={p.total_budget || 0}
              />
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {QUICK_LINKS.map((link) => (
          <Card
            key={link.href}
            className="cursor-pointer hover:border-primary/50 transition-colors"
            onClick={() => navigate(link.href)}
          >
            <CardContent className="p-6 flex flex-col items-center gap-3 text-center">
              <link.icon className="h-8 w-8 text-primary" />
              <span className="font-medium">{link.label}</span>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
