import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { MetricCard, AlertItem } from "./MetricCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ClipboardList, UtensilsCrossed, Bell, BellRing } from "lucide-react";

const QUICK_LINKS = [
  { label: "Cardápio & Fichas", icon: ClipboardList, href: "/cardapio" },
  { label: "Estoque & Operação", icon: UtensilsCrossed, href: "/merenda" },
  { label: "Comunicados", icon: Bell, href: "/comunicados" },
  { label: "Notificações", icon: BellRing, href: "/notificacoes" },
];

export default function PresidenteCAEDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const { data: inventoryStats } = useQuery({
    queryKey: ["cae-inventory-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("meal_inventory")
        .select("id, item_name, quantity, min_quantity, expiration_date");
      if (error) throw error;

      const lowStock = (data || []).filter(
        (i) => i.quantity <= i.min_quantity
      );
      const today = new Date().toISOString().split("T")[0];
      const weekFromNow = new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];
      const expiringSoon = (data || []).filter(
        (i) => i.expiration_date && i.expiration_date <= weekFromNow && i.expiration_date >= today
      );

      return {
        totalItems: data?.length || 0,
        lowStockCount: lowStock.length,
        expiringSoonCount: expiringSoon.length,
        lowStockItems: lowStock.slice(0, 3),
        expiringItems: expiringSoon.slice(0, 3),
      };
    },
  });

  const { data: servingsCount } = useQuery({
    queryKey: ["cae-servings-month"],
    queryFn: async () => {
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      const { count, error } = await supabase
        .from("meal_servings")
        .select("id", { count: "exact", head: true })
        .gte("served_date", startOfMonth.toISOString().split("T")[0]);
      if (error) throw error;
      return count || 0;
    },
  });

  const alerts: { message: string; severity: "critical" | "warning" }[] = [];
  if (inventoryStats?.lowStockCount) {
    alerts.push({
      message: `${inventoryStats.lowStockCount} item(ns) com estoque abaixo do mínimo`,
      severity: "critical",
    });
  }
  if (inventoryStats?.expiringSoonCount) {
    alerts.push({
      message: `${inventoryStats.expiringSoonCount} item(ns) com validade próxima (7 dias)`,
      severity: "warning",
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Olá, {profile?.full_name?.split(" ")[0] || "Presidente CAE"}! 👋
        </h1>
        <p className="text-muted-foreground">
          Painel do Conselho de Alimentação Escolar
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard
          title="Itens em Estoque"
          value={inventoryStats?.totalItems ?? "—"}
          icon="📦"
          borderColor="border-l-primary"
        />
        <MetricCard
          title="Estoque Baixo"
          value={inventoryStats?.lowStockCount ?? "—"}
          icon="⚠️"
          borderColor="border-l-destructive"
          valueColor={inventoryStats?.lowStockCount ? "text-destructive" : undefined}
        />
        <MetricCard
          title="Refeições no Mês"
          value={servingsCount ?? "—"}
          icon="🍽️"
          borderColor="border-l-accent"
        />
      </div>

      {alerts.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Alertas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {alerts.map((a, i) => (
              <AlertItem key={i} message={a.message} severity={a.severity} />
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
