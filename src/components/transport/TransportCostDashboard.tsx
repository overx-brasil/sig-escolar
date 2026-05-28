import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line } from "recharts";
import { Fuel, DollarSign, Route, TrendingUp } from "lucide-react";

interface TransportCostDashboardProps {
  trips: any[];
  routes: any[];
  vehicles: any[];
  transportStudents: any[];
}

const _COLORS = ["#1B4F72", "#E74C3C", "#27AE60", "#F39C12", "#8E44AD"];

export function TransportCostDashboard({ trips, routes, vehicles, transportStudents }: TransportCostDashboardProps) {
  const totalKm = trips.reduce((s: number, t: any) => s + (Number(t.km_total) || 0), 0);
  const totalFuelCost = trips.reduce((s: number, t: any) => s + (Number(t.fuel_cost) || 0), 0);
  const totalMaintCost = trips.reduce((s: number, t: any) => s + (Number(t.maintenance_cost) || 0), 0);
  const totalCost = totalFuelCost + totalMaintCost;
  const costPerKm = totalKm > 0 ? totalCost / totalKm : 0;
  const costPerStudent = transportStudents.length > 0 ? totalCost / transportStudents.length : 0;

  // Cost by route
  const costByRoute = useMemo(() => {
    const map: Record<string, { name: string; fuel: number; maint: number; km: number; trips: number }> = {};
    trips.forEach((t: any) => {
      const routeName = t.transport_routes?.name || "Sem rota";
      if (!map[routeName]) map[routeName] = { name: routeName, fuel: 0, maint: 0, km: 0, trips: 0 };
      map[routeName].fuel += Number(t.fuel_cost) || 0;
      map[routeName].maint += Number(t.maintenance_cost) || 0;
      map[routeName].km += Number(t.km_total) || 0;
      map[routeName].trips++;
    });
    return Object.values(map).sort((a, b) => (b.fuel + b.maint) - (a.fuel + a.maint));
  }, [trips]);

  // Monthly evolution
  const monthlyData = useMemo(() => {
    const map: Record<string, { month: string; fuel: number; maint: number; km: number }> = {};
    trips.forEach((t: any) => {
      const m = t.trip_date?.substring(0, 7);
      if (!m) return;
      const label = new Date(m + "-01").toLocaleDateString("pt-BR", { month: "short", year: "2-digit" });
      if (!map[m]) map[m] = { month: label, fuel: 0, maint: 0, km: 0 };
      map[m].fuel += Number(t.fuel_cost) || 0;
      map[m].maint += Number(t.maintenance_cost) || 0;
      map[m].km += Number(t.km_total) || 0;
    });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v);
  }, [trips]);

  // Cost distribution (pie)
  const costDistribution = [
    { name: "Combustível", value: totalFuelCost },
    { name: "Manutenção", value: totalMaintCost },
  ].filter(d => d.value > 0);

  const fmt = (v: number) => `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 grid-cols-2 md:grid-cols-5">
        <MetricCard title="Km Total" value={`${totalKm.toFixed(0)} km`} icon={<Route className="h-6 w-6" />} />
        <MetricCard title="Combustível" value={fmt(totalFuelCost)} icon={<Fuel className="h-6 w-6" />} borderColor="border-l-amber-500" />
        <MetricCard title="Manutenção" value={fmt(totalMaintCost)} icon={<DollarSign className="h-6 w-6" />} borderColor="border-l-destructive" />
        <MetricCard title="Custo/Km" value={fmt(costPerKm)} icon={<TrendingUp className="h-6 w-6" />} />
        <MetricCard title="Custo/Aluno" value={fmt(costPerStudent)} icon={<DollarSign className="h-6 w-6" />} borderColor="border-l-primary" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Cost by Route */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Custo por Rota</CardTitle></CardHeader>
          <CardContent>
            {costByRoute.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={costByRoute} layout="vertical" margin={{ left: 80 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tickFormatter={v => `R$${v}`} />
                  <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => fmt(v)} />
                  <Bar dataKey="fuel" name="Combustível" fill="#F39C12" stackId="a" />
                  <Bar dataKey="maint" name="Manutenção" fill="#E74C3C" stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-8">Sem dados</p>
            )}
          </CardContent>
        </Card>

        {/* Cost distribution pie */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Distribuição de Custos</CardTitle></CardHeader>
          <CardContent>
            {costDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={costDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {costDistribution.map((_, i) => <Cell key={i} fill={["#F39C12", "#E74C3C"][i]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => fmt(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-8">Sem dados</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Monthly evolution */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Evolução Mensal de Custos</CardTitle></CardHeader>
        <CardContent>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={v => `R$${v}`} />
                <Tooltip formatter={(v: number) => fmt(v)} />
                <Legend />
                <Line type="monotone" dataKey="fuel" name="Combustível" stroke="#F39C12" strokeWidth={2} />
                <Line type="monotone" dataKey="maint" name="Manutenção" stroke="#E74C3C" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-center text-muted-foreground py-8">Sem dados de viagens</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
