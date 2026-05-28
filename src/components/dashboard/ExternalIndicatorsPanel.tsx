import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend } from "recharts";
import {
  RefreshCw, TrendingUp, TrendingDown, BookOpen,
  GraduationCap, BarChart3, Globe, Target,
} from "lucide-react";
import { useExternalIndicators } from "@/hooks/useExternalIndicators";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg shadow-lg p-3 text-sm">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-muted-foreground">
          <span className="inline-block w-3 h-3 rounded-full mr-2" style={{ background: p.color }} />
          {p.name}: <span className="font-medium text-foreground">{typeof p.value === "number" ? p.value.toFixed(2) : p.value}</span>
        </p>
      ))}
    </div>
  );
};

function IndicatorCard({
  title, value, unit, icon: Icon, trend, period, color,
}: {
  title: string;
  value: number | null;
  unit?: string | null;
  icon: any;
  trend?: "up" | "down" | "stable";
  period?: string;
  color: string;
}) {
  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</p>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-bold" style={{ color }}>
                {value !== null && value !== undefined ? value.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "—"}
              </span>
              {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
            </div>
            {period && (
              <p className="text-xs text-muted-foreground mt-1">Período: {period}</p>
            )}
          </div>
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
            <Icon className="h-5 w-5" style={{ color }} />
          </div>
        </div>
        {trend && (
          <div className="flex items-center gap-1 mt-2">
            {trend === "down" ? (
              <TrendingDown className="h-3 w-3 text-success" />
            ) : trend === "up" ? (
              <TrendingUp className="h-3 w-3 text-destructive" />
            ) : null}
            <span className="text-xs text-muted-foreground">
              {trend === "down" ? "Em queda" : trend === "up" ? "Em alta" : "Estável"}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function IdebSemaphore({ actual, projected }: { actual: number | null; projected: number | null }) {
  if (!actual || !projected) return <Badge variant="outline">Sem dados</Badge>;
  const diff = actual - projected;
  if (diff >= 0.5) return <Badge className="bg-success text-success-foreground">Superou</Badge>;
  if (diff >= 0) return <Badge className="bg-primary text-primary-foreground">Atingiu</Badge>;
  if (diff >= -0.3) return <Badge className="bg-accent text-accent-foreground">Próximo</Badge>;
  return <Badge variant="destructive">Abaixo</Badge>;
}

export default function ExternalIndicatorsPanel() {
  const {
    idebAnosIniciais,
    idebAnosFinais,
    latestAnalfabetismo,
    latestInstrucao,
    lastFetchedAt,
    isLoading,
    syncAll,
    isSyncingAll,
  } = useExternalIndicators();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  // Build IDEB chart data
  const allYears = new Set<number>();
  idebAnosIniciais.forEach((g) => allYears.add(g.year));
  idebAnosFinais.forEach((g) => allYears.add(g.year));

  const idebChartData = Array.from(allYears)
    .sort()
    .map((year) => {
      const ai = idebAnosIniciais.find((g) => g.year === year);
      const af = idebAnosFinais.find((g) => g.year === year);
      return {
        ano: String(year),
        "AI - Resultado": ai?.actual_result ?? null,
        "AI - Meta": ai?.projected_goal ?? null,
        "AF - Resultado": af?.actual_result ?? null,
        "AF - Meta": af?.projected_goal ?? null,
      };
    });

  // Latest IDEB values
  const latestIdebAI = idebAnosIniciais.length > 0 ? idebAnosIniciais[idebAnosIniciais.length - 1] : null;
  const latestIdebAF = idebAnosFinais.length > 0 ? idebAnosFinais[idebAnosFinais.length - 1] : null;

  // Trend for analfabetismo (lower is better)
  const analfTrend = latestAnalfabetismo?.value !== null ? "stable" as const : undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <Globe className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Indicadores Oficiais do Município</h2>
            <p className="text-xs text-muted-foreground">
              Fontes: IBGE/SIDRA, INEP/IDEB
              {lastFetchedAt && (
                <> · Atualizado em {format(new Date(lastFetchedAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}</>
              )}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => syncAll()}
          disabled={isSyncingAll}
          className="gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${isSyncingAll ? "animate-spin" : ""}`} />
          {isSyncingAll ? "Atualizando..." : "Atualizar Dados"}
        </Button>
      </div>

      {/* IBGE Indicator Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <IndicatorCard
          title="Taxa de Analfabetismo (15+)"
          value={latestAnalfabetismo?.value ?? null}
          unit="%"
          icon={BookOpen}
          trend={analfTrend}
          period={latestAnalfabetismo?.period}
          color="hsl(4,74%,57%)"
        />
        <IndicatorCard
          title="Nível de Instrução (25+)"
          value={latestInstrucao?.value ?? null}
          unit="%"
          icon={GraduationCap}
          period={latestInstrucao?.period}
          color="hsl(145,63%,42%)"
        />
        <IndicatorCard
          title="IDEB — Último Resultado"
          value={latestIdebAI?.actual_result ?? latestIdebAF?.actual_result ?? null}
          icon={BarChart3}
          period={latestIdebAI ? String(latestIdebAI.year) : undefined}
          color="hsl(207,61%,28%)"
        />
      </div>

      {/* IDEB Section */}
      <Card className="shadow-md">
        <CardHeader className="flex flex-row items-center gap-3 pb-2">
          <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center">
            <Target className="h-5 w-5 text-accent" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-base">IDEB — Meta vs Resultado</CardTitle>
            <p className="text-xs text-muted-foreground">Evolução do Índice de Desenvolvimento da Educação Básica</p>
          </div>
          <div className="flex gap-2">
            {latestIdebAI && (
              <div className="text-center">
                <p className="text-[10px] text-muted-foreground">AI</p>
                <IdebSemaphore actual={latestIdebAI.actual_result} projected={latestIdebAI.projected_goal} />
              </div>
            )}
            {latestIdebAF && (
              <div className="text-center">
                <p className="text-[10px] text-muted-foreground">AF</p>
                <IdebSemaphore actual={latestIdebAF.actual_result} projected={latestIdebAF.projected_goal} />
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {idebChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={idebChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="ano" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 8]} tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="AI - Resultado"
                  stroke="hsl(207,61%,28%)"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="AI - Meta"
                  stroke="hsl(207,61%,28%)"
                  strokeWidth={1.5}
                  strokeDasharray="5 5"
                  dot={{ r: 3 }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="AF - Resultado"
                  stroke="hsl(145,63%,42%)"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="AF - Meta"
                  stroke="hsl(145,63%,42%)"
                  strokeWidth={1.5}
                  strokeDasharray="5 5"
                  dot={{ r: 3 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center py-12">
              <Target className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-50" />
              <p className="text-sm text-muted-foreground">
                Nenhum dado do IDEB cadastrado ainda.
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Acesse a página de Indicadores INEP para importar dados ou clique em "Atualizar Indicadores".
              </p>
            </div>
          )}

          {/* IDEB summary cards */}
          {(latestIdebAI || latestIdebAF) && (
            <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-border">
              {latestIdebAI && (
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <p className="text-xs text-muted-foreground">Anos Iniciais ({latestIdebAI.year})</p>
                  <p className="text-xl font-bold text-primary mt-1">
                    {latestIdebAI.actual_result?.toFixed(1) ?? "—"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Meta: {latestIdebAI.projected_goal?.toFixed(1) ?? "—"}
                  </p>
                </div>
              )}
              {latestIdebAF && (
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <p className="text-xs text-muted-foreground">Anos Finais ({latestIdebAF.year})</p>
                  <p className="text-xl font-bold text-success mt-1">
                    {latestIdebAF.actual_result?.toFixed(1) ?? "—"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Meta: {latestIdebAF.projected_goal?.toFixed(1) ?? "—"}
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
