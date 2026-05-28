import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CheckCircle2, XCircle, Clock, RefreshCw, Wifi, WifiOff, AlertTriangle } from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from "recharts";

const EDGE_FUNCTIONS = [
  { name: "ai-agent-chat", label: "Assistente IA (Edu)", category: "IA" },
  { name: "check-dropout-risk", label: "Risco de Evasão", category: "Análise" },
  { name: "check-overdue-books", label: "Livros Atrasados", category: "Biblioteca" },
  { name: "check-school-alerts", label: "Alertas Escolares", category: "Monitoramento" },
  { name: "create-managed-user", label: "Criar Usuário", category: "Auth" },
  { name: "generate-ai-report", label: "Relatório IA", category: "IA" },
  { name: "get-parent-student-data", label: "Dados Pai/Aluno", category: "Consulta" },
  { name: "mec-test-connection", label: "Conexão MEC", category: "Integração" },
  { name: "predict-dropout-risk", label: "Predição Evasão", category: "IA" },
  { name: "seed-demo-data", label: "Dados Demo", category: "Setup" },
  { name: "seed-teachers", label: "Seed Professores", category: "Setup" },
  { name: "seed-users", label: "Seed Usuários", category: "Setup" },
  { name: "gov-siconfi-fiscal", label: "SICONFI Fiscal", category: "Gov Arsenal" },
  { name: "gov-pncp-licitacoes", label: "PNCP Licitações", category: "Gov Arsenal" },
  { name: "gov-supplier-check", label: "Compliance Fornecedor", category: "Gov Arsenal" },
  { name: "gov-environmental-monitor", label: "Monitor Ambiental", category: "Gov Arsenal" },
  { name: "gov-datajud-check", label: "Consulta DataJud", category: "Gov Arsenal" },
  { name: "gov-bacen-indices", label: "Índices BACEN", category: "Gov Arsenal" },
  { name: "gov-ibge-municipio", label: "Perfil IBGE", category: "Gov Arsenal" },
  { name: "gov-querido-diario", label: "Diários Oficiais", category: "Gov Arsenal" },
];

export { EDGE_FUNCTIONS };

export default function ApiOverviewTab() {
  const { data: syncLogs } = useQuery({
    queryKey: ["mec-sync-logs-overview"],
    queryFn: async () => {
      const { data } = await supabase
        .from("mec_sync_log")
        .select("*")
        .order("started_at", { ascending: false })
        .limit(100);
      return data || [];
    },
  });

  const { data: healthChecks } = useQuery({
    queryKey: ["health-checks-latest"],
    queryFn: async () => {
      const { data } = await supabase
        .from("api_health_checks")
        .select("*")
        .order("checked_at", { ascending: false })
        .limit(50);
      return data || [];
    },
  });

  const { data: pendingStudents } = useQuery({
    queryKey: ["students-pending-sync"],
    queryFn: async () => {
      const { count } = await supabase
        .from("students")
        .select("id", { count: "exact", head: true })
        .neq("mec_sync_status", "atualizado");
      return count || 0;
    },
  });

  const { data: pendingTeachers } = useQuery({
    queryKey: ["teachers-pending-sync"],
    queryFn: async () => {
      const { count } = await supabase
        .from("teachers")
        .select("id", { count: "exact", head: true })
        .neq("mec_sync_status", "atualizado");
      return count || 0;
    },
  });

  const totalSyncs = syncLogs?.length || 0;
  const successSyncs = syncLogs?.filter(s => s.status === "completed").length || 0;
  const successRate = totalSyncs > 0 ? Math.round((successSyncs / totalSyncs) * 100) : 0;
  const lastSync = syncLogs?.[0];

  const latestByFunction = EDGE_FUNCTIONS.map(fn => {
    const latest = healthChecks?.find(h => h.function_name === fn.name);
    return { ...fn, health: latest };
  });

  const healthyCount = latestByFunction.filter(f => f.health?.status === "ok").length;
  const systemHealth = healthyCount >= 10 ? "healthy" : healthyCount >= 6 ? "warning" : "critical";

  const chartData = (() => {
    if (!syncLogs?.length) return [];
    const grouped: Record<string, { date: string; sucesso: number; falha: number }> = {};
    syncLogs.forEach(log => {
      const day = log.started_at ? format(new Date(log.started_at), "dd/MM") : "?";
      if (!grouped[day]) grouped[day] = { date: day, sucesso: 0, falha: 0 };
      if (log.status === "completed") grouped[day].sucesso++;
      else grouped[day].falha++;
    });
    return Object.values(grouped).reverse().slice(-14);
  })();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total de Sincronizações"
          value={totalSyncs}
          iconComponent={RefreshCw}
          gradient="bg-gradient-to-br from-primary to-primary/70"
          borderColor="border-l-primary"
        />
        <MetricCard
          title="Taxa de Sucesso"
          value={`${successRate}%`}
          iconComponent={CheckCircle2}
          gradient="bg-gradient-to-br from-green-600 to-green-500"
          borderColor="border-l-green-500"
          valueColor={successRate >= 80 ? "text-green-600" : "text-destructive"}
        />
        <MetricCard
          title="Registros Pendentes"
          value={(pendingStudents || 0) + (pendingTeachers || 0)}
          iconComponent={Clock}
          gradient="bg-gradient-to-br from-amber-600 to-amber-500"
          borderColor="border-l-amber-500"
        />
        <MetricCard
          title="Saúde do Sistema"
          value={systemHealth === "healthy" ? "Saudável" : systemHealth === "warning" ? "Atenção" : "Crítico"}
          iconComponent={systemHealth === "healthy" ? Wifi : systemHealth === "warning" ? AlertTriangle : WifiOff}
          gradient={systemHealth === "healthy" ? "bg-gradient-to-br from-green-600 to-green-500" : systemHealth === "warning" ? "bg-gradient-to-br from-amber-600 to-amber-500" : "bg-gradient-to-br from-destructive to-destructive/80"}
          borderColor={systemHealth === "healthy" ? "border-l-green-500" : systemHealth === "warning" ? "border-l-amber-500" : "border-l-destructive"}
          valueColor={systemHealth === "healthy" ? "text-green-600" : systemHealth === "warning" ? "text-amber-600" : "text-destructive"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Histórico de Sincronizações</CardTitle>
            <CardDescription>Envios por dia — sucesso vs falha</CardDescription>
          </CardHeader>
          <CardContent>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="sucesso" stroke="hsl(142, 71%, 45%)" strokeWidth={2} name="Sucesso" />
                  <Line type="monotone" dataKey="falha" stroke="hsl(var(--destructive))" strokeWidth={2} name="Falha" />
                  <Legend />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-12">Nenhum dado de sincronização encontrado</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Status das Funções</CardTitle>
            <CardDescription>{healthyCount}/{EDGE_FUNCTIONS.length} operacionais</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {latestByFunction.map(fn => (
              <div key={fn.name} className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-0">
                <div className="flex items-center gap-2">
                  {fn.health?.status === "ok" ? (
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                  ) : fn.health?.status === "error" ? (
                    <XCircle className="h-4 w-4 text-destructive" />
                  ) : (
                    <Clock className="h-4 w-4 text-muted-foreground" />
                  )}
                  <span className="text-sm truncate max-w-[160px]">{fn.label}</span>
                </div>
                <Badge variant={fn.health?.status === "ok" ? "default" : fn.health?.status === "error" ? "destructive" : "secondary"} className="text-xs">
                  {fn.health?.status === "ok" ? "OK" : fn.health?.status === "error" ? "Erro" : "—"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {lastSync && (
        <Card>
          <CardContent className="py-4">
            <p className="text-sm text-muted-foreground">
              Última sincronização: <strong>{format(new Date(lastSync.started_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}</strong>
              {" — "}
              <Badge variant={lastSync.status === "completed" ? "default" : "destructive"}>
                {lastSync.status === "completed" ? "Sucesso" : lastSync.status}
              </Badge>
              {" — "}
              {lastSync.success_count || 0} registros enviados, {lastSync.error_count || 0} erros
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
