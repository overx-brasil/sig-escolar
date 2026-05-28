import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Database, Activity, HeartPulse, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function SystemMetrics() {
  const [healthLoading, setHealthLoading] = useState(false);

  const { data: healthChecks } = useQuery({
    queryKey: ["admin-health-checks"],
    queryFn: async () => {
      const { data } = await supabase
        .from("api_health_checks")
        .select("*")
        .order("checked_at", { ascending: false })
        .limit(20);
      return data || [];
    },
  });

  const { data: tableCounts } = useQuery({
    queryKey: ["admin-table-counts"],
    queryFn: async () => {
      const tables = [
        "profiles", "students", "schools", "classes", "teachers",
        "attendance", "grades", "communications", "ai_agent_usage_log",
        "ai_credits", "pei_plans", "busca_ativa_cases",
      ];
      const counts: { table: string; count: number }[] = [];
      for (const t of tables) {
        try {
          const { count } = await supabase.from(t as any).select("*", { count: "exact", head: true });
          counts.push({ table: t, count: count || 0 });
        } catch {
          counts.push({ table: t, count: -1 });
        }
      }
      return counts.sort((a, b) => b.count - a.count);
    },
  });

  const { data: healthStatus, refetch: refetchHealth } = useQuery({
    queryKey: ["admin-health-status"],
    queryFn: async () => {
      const res = await supabase.functions.invoke("health-check");
      return res.data;
    },
    staleTime: 60_000,
  });

  const runHealthCheck = async () => {
    setHealthLoading(true);
    try {
      await refetchHealth();
      toast.success("Health check executado com sucesso");
    } catch {
      toast.error("Erro ao executar health check");
    } finally {
      setHealthLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Health Check Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <HeartPulse className="h-5 w-5" /> Status do Sistema
          </CardTitle>
          <Button size="sm" variant="outline" onClick={runHealthCheck} disabled={healthLoading}>
            <RefreshCw className={`h-4 w-4 mr-1 ${healthLoading ? "animate-spin" : ""}`} />
            Verificar
          </Button>
        </CardHeader>
        <CardContent>
          {healthStatus ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Badge variant={healthStatus.status === "healthy" ? "default" : "destructive"} className="text-sm">
                  {healthStatus.status === "healthy" ? "✅ Saudável" : "⚠️ Degradado"}
                </Badge>
                <span className="text-sm text-muted-foreground">v{healthStatus.version}</span>
                <span className="text-xs text-muted-foreground">
                  {healthStatus.timestamp ? new Date(healthStatus.timestamp).toLocaleString("pt-BR") : ""}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {healthStatus.services && Object.entries(healthStatus.services).map(([name, svc]: [string, any]) => (
                  <div key={name} className="flex items-center justify-between p-3 rounded-lg border">
                    <span className="font-medium capitalize">{name === "database" ? "Banco" : name === "auth" ? "Autenticação" : "Storage"}</span>
                    <div className="flex items-center gap-2">
                      <Badge variant={svc.status === "ok" ? "default" : "destructive"} className="text-xs">
                        {svc.status}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{svc.latency_ms}ms</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Clique em "Verificar" para executar o health check.</p>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Database className="h-5 w-5" /> Contagem de Registros
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tabela</TableHead>
                  <TableHead className="text-right">Registros</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableCounts?.map((t) => (
                  <TableRow key={t.table}>
                    <TableCell className="font-mono text-sm">{t.table}</TableCell>
                    <TableCell className="text-right font-bold">
                      {t.count >= 0 ? t.count.toLocaleString("pt-BR") : "erro"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="h-5 w-5" /> Health Checks Recentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Função</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Tempo</TableHead>
                  <TableHead>Data</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {healthChecks?.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell className="font-mono text-sm">{h.function_name}</TableCell>
                    <TableCell>
                      <Badge variant={h.status === "healthy" ? "default" : "destructive"}>
                        {h.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{h.response_time_ms}ms</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {h.checked_at ? new Date(h.checked_at).toLocaleString("pt-BR") : "—"}
                    </TableCell>
                  </TableRow>
                ))}
                {!healthChecks?.length && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">Nenhum health check registrado</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
