import { useAuth } from "@/contexts/AuthContext";
import { useSchoolSelector } from "@/hooks/useSchoolSelector";
import { SchoolSelector } from "@/components/professor/SchoolSelector";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { UtensilsCrossed, AlertTriangle, Package, ClipboardList, Bell, MessageSquare, Leaf } from "lucide-react";
import { startOfWeek, endOfWeek, format } from "date-fns";

export default function NutricionistaDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { isMaster, schools, selectedSchoolId, setSelectedSchoolId, effectiveSchoolId } = useSchoolSelector();

  const today = new Date();
  const weekStart = format(startOfWeek(today, { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(today, { weekStartsOn: 1 }), "yyyy-MM-dd");

  const { data: menuCount = 0, isLoading: loadingMenu } = useQuery({
    queryKey: ["nutri-menu-count", effectiveSchoolId, weekStart],
    enabled: !!effectiveSchoolId,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("meal_menu_items")
        .select("*", { count: "exact", head: true })
        .eq("school_id", effectiveSchoolId!)
        .gte("week_start_date", weekStart)
        .lte("week_start_date", weekEnd);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const { data: lowStockItems = [], isLoading: loadingStock } = useQuery({
    queryKey: ["nutri-low-stock", effectiveSchoolId],
    enabled: !!effectiveSchoolId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("meal_inventory")
        .select("item_name, quantity, min_quantity, unit, category")
        .eq("school_id", effectiveSchoolId!)
        .order("quantity", { ascending: true });
      if (error) throw error;
      return (data ?? []).filter((i) => i.quantity < i.min_quantity);
    },
  });

  const { data: totalStock = 0, isLoading: loadingTotal } = useQuery({
    queryKey: ["nutri-total-stock", effectiveSchoolId],
    enabled: !!effectiveSchoolId,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("meal_inventory")
        .select("*", { count: "exact", head: true })
        .eq("school_id", effectiveSchoolId!);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const { data: weekCO2 = 0, isLoading: loadingCO2 } = useQuery({
    queryKey: ["nutri-week-co2", effectiveSchoolId, weekStart],
    enabled: !!effectiveSchoolId,
    queryFn: async () => {
      // Get menu items for this week that have recipes linked (by name match)
      const { data: recipes, error } = await (supabase as any)
        .from("meal_recipes")
        .select("total_co2_kg")
        .eq("school_id", effectiveSchoolId!)
        .eq("is_active", true);
      if (error) throw error;
      if (!recipes || recipes.length === 0) return 0;
      return recipes.reduce((sum: number, r: any) => sum + Number(r.total_co2_kg || 0), 0);
    },
  });

  const loading = loadingMenu || loadingStock || loadingTotal || loadingCO2;
  const firstName = profile?.full_name?.split(" ")[0] || "Nutricionista";

  const shortcuts = [
    { label: "Cardápio & Fichas", icon: ClipboardList, href: "/cardapio" },
    { label: "Estoque & Operação", icon: UtensilsCrossed, href: "/merenda" },
    { label: "Comunicados", icon: MessageSquare, href: "/comunicados" },
    { label: "Notificações", icon: Bell, href: "/notificacoes" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Olá, {firstName}! 🍎</h1>
        <p className="text-muted-foreground">Painel da Nutricionista — acompanhe cardápios, estoque e alertas.</p>
      </div>

      {isMaster && schools && (
        <SchoolSelector schools={schools} value={selectedSchoolId} onChange={setSelectedSchoolId} />
      )}

      {!effectiveSchoolId && (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            Selecione uma escola para visualizar os dados.
          </CardContent>
        </Card>
      )}

      {effectiveSchoolId && loading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
      )}

      {effectiveSchoolId && !loading && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Cardápios da Semana"
              value={menuCount}
              icon={<ClipboardList className="h-6 w-6 text-primary" />}
              borderColor="border-l-primary"
            />
            <MetricCard
              title="Itens em Estoque Baixo"
              value={lowStockItems.length}
              icon={<AlertTriangle className="h-6 w-6 text-destructive" />}
              borderColor="border-l-destructive"
              valueColor={lowStockItems.length > 0 ? "text-destructive" : undefined}
            />
            <MetricCard
              title="Total de Itens no Estoque"
              value={totalStock}
              icon={<Package className="h-6 w-6 text-primary" />}
              borderColor="border-l-accent"
            />
            <MetricCard
              title="Pegada CO₂ (Receitas)"
              value={`${Number(weekCO2).toFixed(1)} kg`}
              icon={<Leaf className="h-6 w-6 text-green-600" />}
              borderColor="border-l-green-600"
            />
          </div>

          {lowStockItems.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                  Alertas de Estoque Baixo
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {lowStockItems.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 rounded-md bg-destructive/10 text-sm">
                    <span className="font-medium">{item.item_name}</span>
                    <span className="text-destructive font-semibold">
                      {item.quantity} {item.unit} (mín: {item.min_quantity})
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {shortcuts.map((s) => (
              <Card
                key={s.href}
                className="cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => navigate(s.href)}
              >
                <CardContent className="p-6 flex flex-col items-center gap-3 text-center">
                  <s.icon className="h-8 w-8 text-primary" />
                  <span className="font-medium text-sm">{s.label}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
