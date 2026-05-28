import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { isMasterRole } from "@/lib/roleHelpers";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Shirt, Users, Package, AlertTriangle, DollarSign, ArrowLeftRight, TrendingUp, CheckCircle } from "lucide-react";

const COLORS = ["hsl(207, 60%, 27%)", "hsl(142, 60%, 40%)", "hsl(40, 70%, 48%)", "hsl(350, 70%, 50%)", "hsl(270, 50%, 50%)", "hsl(180, 50%, 40%)"];

export function UniformDashboard() {
  const { profile } = useAuth();
  const [schoolFilter, setSchoolFilter] = useState<string>(profile?.school_id || "all");

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-list"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      return data || [];
    },
  });

  const { data: distributions = [] } = useQuery({
    queryKey: ["uniform-dash-distributions", schoolFilter],
    queryFn: async () => {
      let q = supabase.from("uniform_distributions").select("student_id, item_id, size, quantity, distribution_date, uniform_items(name, category)").eq("academic_year", new Date().getFullYear());
      if (schoolFilter && schoolFilter !== "all") q = q.eq("school_id", schoolFilter);
      const { data } = await q;
      return (data || []) as any[];
    },
  });

  const { data: stock = [] } = useQuery({
    queryKey: ["uniform-dash-stock", schoolFilter],
    queryFn: async () => {
      let q = supabase.from("uniform_stock").select("quantity, min_stock, unit_cost, size, uniform_items(name, category)");
      if (schoolFilter && schoolFilter !== "all") q = q.eq("school_id", schoolFilter);
      const { data } = await q;
      return (data || []) as any[];
    },
  });

  const { data: exchanges = [] } = useQuery({
    queryKey: ["uniform-dash-exchanges", schoolFilter],
    queryFn: async () => {
      let q = supabase.from("uniform_exchanges").select("exchange_type, status, exchange_date");
      if (schoolFilter && schoolFilter !== "all") q = q.eq("school_id", schoolFilter);
      const { data } = await q;
      return (data || []) as any[];
    },
  });

  const { data: totalStudents = 0 } = useQuery({
    queryKey: ["uniform-dash-students", schoolFilter],
    queryFn: async () => {
      let q = supabase.from("students").select("id", { count: "exact", head: true }).eq("is_active", true);
      if (schoolFilter && schoolFilter !== "all") q = q.eq("school_id", schoolFilter);
      const { count } = await q;
      return count || 0;
    },
  });

  // KPIs
  const uniqueStudents = new Set(distributions.map((d: any) => d.student_id)).size;
  const coveragePct = totalStudents > 0 ? ((uniqueStudents / totalStudents) * 100).toFixed(1) : "0";
  const totalItems = distributions.reduce((a: number, d: any) => a + (d.quantity || 1), 0);
  const totalStockQty = stock.reduce((a: number, s: any) => a + s.quantity, 0);
  const totalStockValue = stock.reduce((a: number, s: any) => a + (s.quantity * (Number(s.unit_cost) || 0)), 0);
  const lowStockCount = stock.filter((s: any) => s.quantity <= s.min_stock).length;
  const totalExchanges = exchanges.length;
  const pendingExchanges = exchanges.filter((e: any) => e.status === "pendente").length;

  // Charts data
  const categoryCount: Record<string, number> = {};
  distributions.forEach((d: any) => {
    const cat = d.uniform_items?.category || "Outro";
    categoryCount[cat] = (categoryCount[cat] || 0) + (d.quantity || 1);
  });
  const categoryData = Object.entries(categoryCount).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

  // Monthly trend
  const monthlyData: Record<string, number> = {};
  distributions.forEach((d: any) => {
    if (d.distribution_date) {
      const month = d.distribution_date.substring(0, 7);
      monthlyData[month] = (monthlyData[month] || 0) + (d.quantity || 1);
    }
  });
  const trendData = Object.entries(monthlyData).sort().map(([month, qty]) => ({
    mes: month.split("-")[1] + "/" + month.split("-")[0].substring(2),
    entregas: qty,
  }));

  // Size distribution
  const sizeCount: Record<string, number> = {};
  distributions.forEach((d: any) => {
    if (d.size) sizeCount[d.size] = (sizeCount[d.size] || 0) + (d.quantity || 1);
  });
  const sizeData = Object.entries(sizeCount).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 10);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <h2 className="text-lg font-semibold">Painel de Fardamento</h2>
        <Select value={schoolFilter} onValueChange={setSchoolFilter}>
          <SelectTrigger className="h-12 w-56"><SelectValue placeholder="Todas" /></SelectTrigger>
          <SelectContent>
            {isMasterRole(profile?.role) && <SelectItem value="all">Todas as escolas</SelectItem>}
            {schools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <TrendingUp className="h-7 w-7 text-primary shrink-0" />
            <div>
              <p className="text-2xl font-bold">{coveragePct}%</p>
              <p className="text-xs text-muted-foreground">Cobertura</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <Shirt className="h-7 w-7 text-primary shrink-0" />
            <div>
              <p className="text-2xl font-bold">{totalItems}</p>
              <p className="text-xs text-muted-foreground">Itens Entregues</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <Package className="h-7 w-7 text-primary shrink-0" />
            <div>
              <p className="text-2xl font-bold">{totalStockQty}</p>
              <p className="text-xs text-muted-foreground">Estoque Total</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <DollarSign className="h-7 w-7 text-primary shrink-0" />
            <div>
              <p className="text-2xl font-bold">R$ {(totalStockValue / 1000).toFixed(1)}k</p>
              <p className="text-xs text-muted-foreground">Valor Estoque</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <Users className="h-6 w-6 text-green-600 shrink-0" />
            <div>
              <p className="text-xl font-bold">{uniqueStudents}</p>
              <p className="text-xs text-muted-foreground">Alunos Atendidos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-amber-500 shrink-0" />
            <div>
              <p className="text-xl font-bold">{lowStockCount}</p>
              <p className="text-xs text-muted-foreground">Estoque Baixo</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <ArrowLeftRight className="h-6 w-6 text-blue-500 shrink-0" />
            <div>
              <p className="text-xl font-bold">{totalExchanges}</p>
              <p className="text-xs text-muted-foreground">Trocas/Dev.</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <CheckCircle className="h-6 w-6 text-destructive shrink-0" />
            <div>
              <p className="text-xl font-bold">{pendingExchanges}</p>
              <p className="text-xs text-muted-foreground">Pendentes</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        {trendData.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-base">Entregas por Mês</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="mes" fontSize={11} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="entregas" fill="hsl(207, 60%, 27%)" radius={[4, 4, 0, 0]} name="Entregas" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {categoryData.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-base">Distribuição por Categoria</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}>
                    {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {sizeData.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Tamanhos Mais Entregues</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={sizeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="hsl(142, 60%, 40%)" radius={[4, 4, 0, 0]} name="Quantidade" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
