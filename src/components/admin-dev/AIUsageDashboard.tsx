import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { BotMessageSquare, Zap, Clock, TrendingUp } from "lucide-react";

export function AIUsageDashboard() {
  const { data: usageLogs } = useQuery({
    queryKey: ["admin-ai-usage"],
    queryFn: async () => {
      const { data } = await supabase
        .from("ai_agent_usage_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      return data || [];
    },
  });

  const today = new Date().toISOString().split("T")[0];
  const todayLogs = usageLogs?.filter((l) => l.created_at?.startsWith(today)) || [];
  const totalTokens = usageLogs?.reduce((s, l) => s + (l.tokens_input || 0) + (l.tokens_output || 0), 0) || 0;
  const avgResponseTime = usageLogs?.length
    ? Math.round(usageLogs.reduce((s, l) => s + (l.response_time_ms || 0), 0) / usageLogs.length)
    : 0;

  // Usage by role
  const byRole: Record<string, number> = {};
  usageLogs?.forEach((l) => {
    byRole[l.user_role || "unknown"] = (byRole[l.user_role || "unknown"] || 0) + 1;
  });
  const roleChartData = Object.entries(byRole)
    .map(([role, count]) => ({ role, count }))
    .sort((a, b) => b.count - a.count);

  // Top users
  const byUser: Record<string, { count: number; role: string }> = {};
  usageLogs?.forEach((l) => {
    const uid = l.user_id || "unknown";
    if (!byUser[uid]) byUser[uid] = { count: 0, role: l.user_role || "" };
    byUser[uid].count++;
  });
  const topUsers = Object.entries(byUser)
    .map(([id, v]) => ({ id: id.slice(0, 8), ...v }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Estimated cost (Gemini Flash ~ $0.075/1M input, $0.30/1M output)
  const totalInput = usageLogs?.reduce((s, l) => s + (l.tokens_input || 0), 0) || 0;
  const totalOutput = usageLogs?.reduce((s, l) => s + (l.tokens_output || 0), 0) || 0;
  const estimatedCost = ((totalInput * 0.075 + totalOutput * 0.30) / 1_000_000).toFixed(4);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Consultas Hoje</CardTitle>
            <BotMessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todayLogs.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Consultas</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{usageLogs?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tokens Consumidos</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTokens.toLocaleString("pt-BR")}</div>
            <p className="text-xs text-muted-foreground">Custo estimado: US$ {estimatedCost}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tempo Médio</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgResponseTime}ms</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Consultas por Perfil</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={roleChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="role" fontSize={10} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top 10 Usuários</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Perfil</TableHead>
                  <TableHead className="text-right">Consultas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topUsers.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-mono text-xs">{u.id}…</TableCell>
                    <TableCell><Badge variant="outline">{u.role}</Badge></TableCell>
                    <TableCell className="text-right">{u.count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
