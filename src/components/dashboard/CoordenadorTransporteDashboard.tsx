import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Bus, Route, Users, MessageSquare, Bell } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const QUICK_LINKS = [
  { label: "Transporte", icon: Bus, href: "/transporte" },
  { label: "Comunicados", icon: MessageSquare, href: "/comunicados" },
  { label: "Notificações", icon: Bell, href: "/notificacoes" },
];

export default function CoordenadorTransporteDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const { data: metrics, isLoading } = useQuery({
    queryKey: ["coord-transporte-metrics-global"],
    queryFn: async () => {
      const [vehiclesRes, routesRes, studentsRes] = await Promise.all([
        supabase.from("transport_vehicles").select("id, plate, capacity"),
        supabase.from("transport_routes").select("id, name").eq("is_active", true),
        supabase.from("transport_students").select("id, route_id"),
      ]);

      const vehicles = vehiclesRes.data ?? [];
      const routes = routesRes.data ?? [];
      const students = studentsRes.data ?? [];

      // Students per route (top 5)
      const routeMap = new Map<string, number>();
      for (const s of students) {
        if (s.route_id) routeMap.set(s.route_id, (routeMap.get(s.route_id) || 0) + 1);
      }
      const studentsByRoute = routes
        .map(r => ({ name: r.name, alunos: routeMap.get(r.id) || 0 }))
        .sort((a, b) => b.alunos - a.alunos)
        .slice(0, 5);

      // Average occupancy
      const totalCapacity = vehicles.reduce((s, v) => s + (v.capacity || 0), 0);
      const avgOccupancy = totalCapacity > 0 ? Math.round((students.length / totalCapacity) * 100) : 0;

      return {
        vehicles: vehicles.length,
        routes: routes.length,
        students: students.length,
        studentsByRoute,
        avgOccupancy,
      };
    },
  });

  const firstName = profile?.full_name?.split(" ")[0] || "Coordenador(a)";

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Olá, {firstName}! 🚌</h1>
        <p className="text-muted-foreground">Painel de Transporte Escolar — Dados consolidados de todas as escolas</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard title="Veículos Cadastrados" value={metrics?.vehicles ?? 0} icon={<Bus className="h-6 w-6 text-primary" />} borderColor="border-l-primary" />
        <MetricCard title="Rotas Ativas" value={metrics?.routes ?? 0} icon={<Route className="h-6 w-6 text-accent" />} borderColor="border-l-accent" />
        <MetricCard title="Alunos Transportados" value={metrics?.students ?? 0} icon={<Users className="h-6 w-6 text-success" />} borderColor="border-l-success" />
        <MetricCard
          title="Ocupação Média"
          value={`${metrics?.avgOccupancy ?? 0}%`}
          icon={<Bus className="h-6 w-6 text-warning" />}
          borderColor="border-l-warning"
          valueColor={metrics?.avgOccupancy && metrics.avgOccupancy > 100 ? "text-destructive" : undefined}
        />
      </div>

      {metrics?.studentsByRoute && metrics.studentsByRoute.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-lg">Alunos por Rota (Top 5)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={metrics.studentsByRoute} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="alunos" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <div>
        <h2 className="text-lg font-semibold mb-3">Acesso Rápido</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {QUICK_LINKS.map(link => (
            <Card key={link.href} className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => navigate(link.href)}>
              <CardContent className="p-6 flex flex-col items-center gap-3 text-center">
                <link.icon className="h-8 w-8 text-primary" />
                <span className="font-medium">{link.label}</span>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
