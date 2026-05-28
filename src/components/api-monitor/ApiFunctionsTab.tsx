import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  CheckCircle2, XCircle, Clock, RefreshCw, Zap,
  TrendingUp, TrendingDown, Loader2, Trash2
} from "lucide-react";
import { EDGE_FUNCTIONS } from "./ApiOverviewTab";

export default function ApiFunctionsTab() {
  const queryClient = useQueryClient();
  const [testingFn, setTestingFn] = useState<string | null>(null);

  const { data: healthChecks } = useQuery({
    queryKey: ["health-checks-all"],
    queryFn: async () => {
      const { data } = await supabase
        .from("api_health_checks")
        .select("*")
        .order("checked_at", { ascending: false })
        .limit(200);
      return data || [];
    },
  });

  const testMutation = useMutation({
    mutationFn: async (fnName: string) => {
      setTestingFn(fnName);
      const start = performance.now();
      try {
        const testBodies: Record<string, any> = {
          "mec-test-connection": { api_base_url: "https://httpbin.org/get" },
          "ai-agent-chat": { question: "ping", questionType: "health_check" },
          "generate-ai-report": { report_type: "health_check" },
          "create-managed-user": { test: true },
          "check-dropout-risk": { test: true },
          "predict-dropout-risk": { test: true },
          "get-parent-student-data": { test: true },
          "check-overdue-books": {},
          "check-school-alerts": {},
          "gov-siconfi-fiscal": { ente: "1234567", exercicio: "2024" },
          "gov-pncp-licitacoes": { municipio_ibge: "1234567" },
          "gov-supplier-check": { cnpj: "00000000000191" },
          "gov-environmental-monitor": { lat: -3.7319, lng: -38.5267 },
          "gov-datajud-check": { processo: "0000000-00.0000.0.00.0000" },
          "gov-bacen-indices": { indices: ["IPCA"] },
          "gov-ibge-municipio": { municipio_ibge: "1234567" },
          "gov-querido-diario": { municipio_ibge: "1234567", query: "educação" },
        };
        const { data, error } = await supabase.functions.invoke(fnName, {
          body: testBodies[fnName] || {},
        });
        const elapsed = Math.round(performance.now() - start);
        const status = error ? "error" : "ok";
        const errMsg = error?.message || null;

        await supabase.from("api_health_checks").insert({
          function_name: fnName,
          status,
          response_time_ms: elapsed,
          error_message: errMsg,
        });

        return { status, elapsed, errMsg };
      } catch (e: any) {
        const elapsed = Math.round(performance.now() - start);
        await supabase.from("api_health_checks").insert({
          function_name: fnName,
          status: "error",
          response_time_ms: elapsed,
          error_message: e.message,
        });
        return { status: "error", elapsed, errMsg: e.message };
      }
    },
    onSuccess: (result, fnName) => {
      setTestingFn(null);
      queryClient.invalidateQueries({ queryKey: ["health-checks-all"] });
      queryClient.invalidateQueries({ queryKey: ["health-checks-latest"] });
      if (result.status === "ok") {
        toast.success(`${fnName} respondeu em ${result.elapsed}ms`);
      } else {
        toast.error(`${fnName}: ${result.errMsg}`);
      }
    },
    onError: () => setTestingFn(null),
  });

  const latestByFunction = EDGE_FUNCTIONS.map(fn => {
    const checks = healthChecks?.filter(h => h.function_name === fn.name) || [];
    const latest = checks[0];
    const recentChecks = checks.slice(0, 10);
    const avgTime = recentChecks.length > 0
      ? Math.round(recentChecks.reduce((s, c) => s + (c.response_time_ms || 0), 0) / recentChecks.length)
      : null;
    const errorRate = recentChecks.length > 0
      ? Math.round((recentChecks.filter(c => c.status === "error").length / recentChecks.length) * 100)
      : null;
    const last5 = recentChecks.slice(0, 5);
    const prev5 = recentChecks.slice(5, 10);
    const last5Errors = last5.filter(c => c.status === "error").length;
    const prev5Errors = prev5.filter(c => c.status === "error").length;
    const trend: "improving" | "worsening" | "stable" = prev5.length === 0 ? "stable"
      : last5Errors < prev5Errors ? "improving"
      : last5Errors > prev5Errors ? "worsening"
      : "stable";
    return { ...fn, latest, avgTime, errorRate, totalChecks: checks.length, trend };
  });

  const purgeOldChecks = useMutation({
    mutationFn: async () => {
      const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      await supabase.from("api_health_checks").delete().lt("checked_at", cutoff);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["health-checks-all"] });
      toast.success("Histórico antigo removido (> 7 dias)");
    },
    onError: () => toast.error("Erro ao limpar histórico"),
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Edge Functions ({EDGE_FUNCTIONS.length})</h2>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            className="text-destructive"
            onClick={() => purgeOldChecks.mutate()}
            disabled={purgeOldChecks.isPending}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Limpar +7 dias
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!!testingFn}
            onClick={() => {
              EDGE_FUNCTIONS.forEach((fn, i) => {
                setTimeout(() => testMutation.mutate(fn.name), i * 500);
              });
            }}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Testar Todas
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {latestByFunction.map(fn => (
          <Card key={fn.name} className="transition-all hover:shadow-md">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {fn.latest?.status === "ok" ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                  ) : fn.latest?.status === "error" ? (
                    <XCircle className="h-5 w-5 text-destructive" />
                  ) : (
                    <Clock className="h-5 w-5 text-muted-foreground" />
                  )}
                  <span className="font-medium text-sm">{fn.label}</span>
                </div>
                <Badge variant="outline" className="text-xs">{fn.category}</Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-xs text-muted-foreground">Tempo médio</p>
                  <p className="text-sm font-semibold">{fn.avgTime !== null ? `${fn.avgTime}ms` : "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Taxa erro</p>
                  <div className="flex items-center justify-center gap-1">
                    <p className={`text-sm font-semibold ${fn.errorRate && fn.errorRate > 20 ? "text-destructive" : ""}`}>
                      {fn.errorRate !== null ? `${fn.errorRate}%` : "—"}
                    </p>
                    {fn.trend === "improving" && <TrendingDown className="h-3 w-3 text-green-500" />}
                    {fn.trend === "worsening" && <TrendingUp className="h-3 w-3 text-destructive" />}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Testes</p>
                  <p className="text-sm font-semibold">{fn.totalChecks}</p>
                </div>
              </div>

              {fn.latest?.checked_at && (
                <p className="text-xs text-muted-foreground">
                  Último teste: {format(new Date(fn.latest.checked_at), "dd/MM HH:mm")}
                </p>
              )}

              <Button
                size="sm"
                variant="outline"
                className="w-full"
                disabled={testingFn === fn.name}
                onClick={() => testMutation.mutate(fn.name)}
              >
                {testingFn === fn.name ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Testando...</>
                ) : (
                  <><Zap className="h-4 w-4 mr-2" /> Testar Conectividade</>
                )}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
