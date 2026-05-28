import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { AlertTriangle, TrendingUp, TrendingDown, Fuel, FileText, Minus } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from "recharts";
import { format, subMonths } from "date-fns";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { drawStandardHeader, drawStandardFooter } from "@/lib/pdfReportGenerator";
import { toast } from "sonner";

interface RouteMonitoringTabProps {
  trips: any[];
  routes: any[];
  vehicles: any[];
  transportStudents: any[];
}

type PeriodFilter = "1m" | "3m" | "6m" | "12m" | "all";

const PERIOD_LABELS: Record<PeriodFilter, string> = {
  "1m": "Último mês",
  "3m": "Último trimestre",
  "6m": "Último semestre",
  "12m": "Último ano",
  all: "Todo período",
};

const fmt = (v: number) => `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

export function RouteMonitoringTab({ trips, routes, vehicles, transportStudents }: RouteMonitoringTabProps) {
  const [period, setPeriod] = useState<PeriodFilter>("3m");
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  const cutoffDate = useMemo(() => {
    if (period === "all") return null;
    const months = { "1m": 1, "3m": 3, "6m": 6, "12m": 12 }[period];
    return format(subMonths(new Date(), months), "yyyy-MM-dd");
  }, [period]);

  const filteredTrips = useMemo(
    () => (cutoffDate ? trips.filter((t: any) => t.trip_date >= cutoffDate) : trips),
    [trips, cutoffDate]
  );

  // Aggregate per route
  const routeMetrics = useMemo(() => {
    const map: Record<string, { routeId: string; name: string; kmTotal: number; fuelLiters: number; fuelCost: number; maintCost: number; tripCount: number; noFuelTrips: number }> = {};
    filteredTrips.forEach((t: any) => {
      const rid = t.route_id;
      if (!rid) return;
      const rName = t.transport_routes?.name || "Sem nome";
      if (!map[rid]) map[rid] = { routeId: rid, name: rName, kmTotal: 0, fuelLiters: 0, fuelCost: 0, maintCost: 0, tripCount: 0, noFuelTrips: 0 };
      map[rid].kmTotal += Number(t.km_total) || 0;
      map[rid].fuelLiters += Number(t.fuel_liters) || 0;
      map[rid].fuelCost += Number(t.fuel_cost) || 0;
      map[rid].maintCost += Number(t.maintenance_cost) || 0;
      map[rid].tripCount++;
      if (!Number(t.fuel_liters) && !Number(t.fuel_cost)) map[rid].noFuelTrips++;
    });

    return Object.values(map).map((m) => {
      const totalCost = m.fuelCost + m.maintCost;
      const kmPerLiter = m.fuelLiters > 0 ? m.kmTotal / m.fuelLiters : 0;
      const costPerKm = m.kmTotal > 0 ? totalCost / m.kmTotal : 0;
      const studentCount = transportStudents.filter((ts: any) => ts.route_id === m.routeId).length;
      const periodMonths = period === "all" ? 12 : Number(period.replace("m", ""));
      const costPerStudentMonth = studentCount > 0 && periodMonths > 0 ? totalCost / studentCount / periodMonths : 0;
      return { ...m, totalCost, kmPerLiter, costPerKm, studentCount, costPerStudentMonth };
    }).sort((a, b) => b.totalCost - a.totalCost);
  }, [filteredTrips, transportStudents, period]);

  // Fleet average
  const fleetAvgKmL = useMemo(() => {
    const totalKm = routeMetrics.reduce((s, r) => s + r.kmTotal, 0);
    const totalLiters = routeMetrics.reduce((s, r) => s + r.fuelLiters, 0);
    return totalLiters > 0 ? totalKm / totalLiters : 0;
  }, [routeMetrics]);

  // Anomaly alerts
  const alerts = useMemo(() => {
    const list: { type: "critical" | "warning" | "info"; message: string; routeId: string }[] = [];
    routeMetrics.forEach((r) => {
      if (r.kmPerLiter > 0 && fleetAvgKmL > 0 && r.kmPerLiter < fleetAvgKmL * 0.7) {
        list.push({ type: "critical", message: `${r.name}: consumo 30%+ acima da média (${r.kmPerLiter.toFixed(1)} km/L vs ${fleetAvgKmL.toFixed(1)} km/L da frota)`, routeId: r.routeId });
      }
      if (r.costPerKm > 3) {
        list.push({ type: "warning", message: `${r.name}: custo/km de ${fmt(r.costPerKm)} acima do limiar (R$ 3,00/km)`, routeId: r.routeId });
      }
      if (r.noFuelTrips > 0) {
        list.push({ type: "info", message: `${r.name}: ${r.noFuelTrips} viagem(ns) sem registro de combustível`, routeId: r.routeId });
      }
    });
    return list;
  }, [routeMetrics, fleetAvgKmL]);

  // Detail sheet data
  const selectedRoute = routeMetrics.find((r) => r.routeId === selectedRouteId);
  const routeTrips = useMemo(
    () => filteredTrips.filter((t: any) => t.route_id === selectedRouteId).sort((a: any, b: any) => b.trip_date.localeCompare(a.trip_date)),
    [filteredTrips, selectedRouteId]
  );

  const monthlyEvolution = useMemo(() => {
    const map: Record<string, { month: string; fuel: number; maint: number; km: number; liters: number }> = {};
    routeTrips.forEach((t: any) => {
      const m = t.trip_date?.substring(0, 7);
      if (!m) return;
      const label = new Date(m + "-01").toLocaleDateString("pt-BR", { month: "short", year: "2-digit" });
      if (!map[m]) map[m] = { month: label, fuel: 0, maint: 0, km: 0, liters: 0 };
      map[m].fuel += Number(t.fuel_cost) || 0;
      map[m].maint += Number(t.maintenance_cost) || 0;
      map[m].km += Number(t.km_total) || 0;
      map[m].liters += Number(t.fuel_liters) || 0;
    });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v);
  }, [routeTrips]);

  // Trend (last 2 months consumption comparison)
  const trend = useMemo(() => {
    if (monthlyEvolution.length < 2) return "stable";
    const last = monthlyEvolution[monthlyEvolution.length - 1];
    const prev = monthlyEvolution[monthlyEvolution.length - 2];
    if (last.liters > prev.liters * 1.1) return "up";
    if (last.liters < prev.liters * 0.9) return "down";
    return "stable";
  }, [monthlyEvolution]);

  const getBadgeVariant = (kmPerLiter: number) => {
    if (fleetAvgKmL <= 0 || kmPerLiter <= 0) return "secondary";
    if (kmPerLiter >= fleetAvgKmL * 1.1) return "default"; // good - above avg
    if (kmPerLiter >= fleetAvgKmL * 0.7) return "secondary"; // ok
    return "destructive"; // bad - 30%+ below avg
  };

  const getBadgeLabel = (kmPerLiter: number) => {
    if (fleetAvgKmL <= 0 || kmPerLiter <= 0) return "S/D";
    if (kmPerLiter >= fleetAvgKmL * 1.1) return "Eficiente";
    if (kmPerLiter >= fleetAvgKmL * 0.7) return "Normal";
    return "Ineficiente";
  };

  // Ranking chart
  const rankingData = useMemo(
    () => routeMetrics.filter((r) => r.totalCost > 0).slice(0, 10).map((r) => ({ name: r.name, custo: r.totalCost })),
    [routeMetrics]
  );

  // PDF export
  const handleExportPDF = () => {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const config = {
      title: "Relatório de Monitoramento de Rotas — Combustível",
      subtitle: `Período: ${PERIOD_LABELS[period]}`,
      filename: `monitoramento_rotas_${format(new Date(), "yyyy-MM-dd")}.pdf`,
      orientation: "landscape" as const,
      municipio: "Santa Quitéria",
    };
    const margin = 14;
    let y = drawStandardHeader(doc, config);

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [["Rota", "Viagens", "Km Total", "Litros", "km/L", "Custo Comb.", "Manutenção", "Total", "Custo/Km", "Alunos", "Custo/Aluno/Mês", "Status"]],
      body: routeMetrics.map((r) => [
        r.name,
        r.tripCount,
        r.kmTotal.toFixed(0),
        r.fuelLiters.toFixed(1),
        r.kmPerLiter.toFixed(1),
        fmt(r.fuelCost),
        fmt(r.maintCost),
        fmt(r.totalCost),
        fmt(r.costPerKm),
        r.studentCount,
        fmt(r.costPerStudentMonth),
        getBadgeLabel(r.kmPerLiter),
      ]),
      headStyles: { fillColor: [27, 79, 114], fontSize: 6.5 },
      bodyStyles: { fontSize: 6.5 },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      columnStyles: { 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right" }, 6: { halign: "right" }, 7: { halign: "right" }, 8: { halign: "right" }, 10: { halign: "right" } },
    });

    if (alerts.length > 0) {
      y = (doc as any).lastAutoTable?.finalY + 8 || y + 40;
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(27, 79, 114);
      doc.text("Alertas de Anomalia", margin, y);
      y += 5;
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(60, 60, 60);
      alerts.forEach((a) => {
        const icon = a.type === "critical" ? "[CRITICO]" : a.type === "warning" ? "[ALERTA]" : "[INFO]";
        doc.text(`${icon} ${a.message}`, margin, y);
        y += 4;
      });
    }

    drawStandardFooter(doc);
    doc.save(config.filename);
    toast.success("Relatório de monitoramento exportado!");
  };

  return (
    <div className="space-y-4">
      {/* Filters & actions */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Período:</span>
          <Select value={period} onValueChange={(v) => setPeriod(v as PeriodFilter)}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PERIOD_LABELS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" size="sm" onClick={handleExportPDF}>
          <FileText className="h-4 w-4 mr-1" />Exportar PDF
        </Button>
      </div>

      {/* Anomaly alerts */}
      {alerts.length > 0 && (
        <Card className="border-warning/50 bg-warning/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Alertas de Consumo ({alerts.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {alerts.map((a, i) => (
              <div
                key={i}
                className="flex items-start gap-2 text-sm cursor-pointer hover:bg-muted/50 p-1.5 rounded"
                onClick={() => setSelectedRouteId(a.routeId)}
              >
                <Badge variant={a.type === "critical" ? "destructive" : a.type === "warning" ? "secondary" : "outline"} className="text-xs shrink-0">
                  {a.type === "critical" ? "Crítico" : a.type === "warning" ? "Alerta" : "Info"}
                </Badge>
                <span>{a.message}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Route metrics table */}
      {routeMetrics.length > 0 ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Indicadores por Rota</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rota</TableHead>
                    <TableHead className="text-right">Viagens</TableHead>
                    <TableHead className="text-right">Km Total</TableHead>
                    <TableHead className="text-right">Litros</TableHead>
                    <TableHead className="text-right">km/L</TableHead>
                    <TableHead className="text-right">Custo Total</TableHead>
                    <TableHead className="text-right">Custo/Km</TableHead>
                    <TableHead className="text-right">Alunos</TableHead>
                    <TableHead className="text-right">Custo/Aluno/Mês</TableHead>
                    <TableHead>Eficiência</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {routeMetrics.map((r) => (
                    <TableRow
                      key={r.routeId}
                      className="cursor-pointer hover:bg-muted/60"
                      onClick={() => setSelectedRouteId(r.routeId)}
                    >
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell className="text-right">{r.tripCount}</TableCell>
                      <TableCell className="text-right">{r.kmTotal.toFixed(0)}</TableCell>
                      <TableCell className="text-right">{r.fuelLiters.toFixed(1)}</TableCell>
                      <TableCell className="text-right">{r.kmPerLiter > 0 ? r.kmPerLiter.toFixed(1) : "—"}</TableCell>
                      <TableCell className="text-right">{fmt(r.totalCost)}</TableCell>
                      <TableCell className="text-right">{r.costPerKm > 0 ? fmt(r.costPerKm) : "—"}</TableCell>
                      <TableCell className="text-right">{r.studentCount}</TableCell>
                      <TableCell className="text-right">{r.costPerStudentMonth > 0 ? fmt(r.costPerStudentMonth) : "—"}</TableCell>
                      <TableCell>
                        <Badge variant={getBadgeVariant(r.kmPerLiter)}>{getBadgeLabel(r.kmPerLiter)}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {fleetAvgKmL > 0 && (
              <p className="text-xs text-muted-foreground mt-2">Média da frota: {fleetAvgKmL.toFixed(1)} km/L</p>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Nenhuma viagem registrada no período selecionado.
          </CardContent>
        </Card>
      )}

      {/* Ranking chart */}
      {rankingData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Ranking de Custos por Rota</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={Math.max(180, rankingData.length * 36)}>
              <BarChart data={rankingData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => `R$${v}`} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => fmt(v)} />
                <Bar dataKey="custo" name="Custo Total" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Route detail Sheet */}
      <Sheet open={!!selectedRouteId} onOpenChange={(open) => { if (!open) setSelectedRouteId(null); }}>
        <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Fuel className="h-5 w-5" />
              {selectedRoute?.name || "Detalhes da Rota"}
            </SheetTitle>
            <SheetDescription>Evolução de consumo e viagens recentes</SheetDescription>
          </SheetHeader>

          {selectedRoute && (
            <div className="space-y-5 mt-4">
              {/* KPI cards */}
              <div className="grid grid-cols-2 gap-3">
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-muted-foreground">km/L Médio</p>
                    <p className="text-lg font-bold">{selectedRoute.kmPerLiter > 0 ? selectedRoute.kmPerLiter.toFixed(1) : "—"}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-muted-foreground">Custo Total</p>
                    <p className="text-lg font-bold">{fmt(selectedRoute.totalCost)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-muted-foreground">Custo/Km</p>
                    <p className="text-lg font-bold">{selectedRoute.costPerKm > 0 ? fmt(selectedRoute.costPerKm) : "—"}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 flex flex-col items-center">
                    <p className="text-xs text-muted-foreground">Tendência</p>
                    <div className="flex items-center gap-1 text-lg font-bold">
                      {trend === "up" && <><TrendingUp className="h-5 w-5 text-destructive" /><span className="text-destructive">Subindo</span></>}
                      {trend === "down" && <><TrendingDown className="h-5 w-5 text-emerald-600" /><span className="text-emerald-600">Caindo</span></>}
                      {trend === "stable" && <><Minus className="h-5 w-5 text-muted-foreground" /><span>Estável</span></>}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Monthly evolution chart */}
              {monthlyEvolution.length > 0 && (
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Evolução Mensal</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <LineChart data={monthlyEvolution}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                        <YAxis yAxisId="cost" tickFormatter={(v) => `R$${v}`} tick={{ fontSize: 10 }} />
                        <YAxis yAxisId="km" orientation="right" tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(v: number, name: string) => name === "km" ? `${v.toFixed(0)} km` : fmt(v)} />
                        <Legend />
                        <Line yAxisId="cost" type="monotone" dataKey="fuel" name="Combustível (R$)" stroke="#F39C12" strokeWidth={2} />
                        <Line yAxisId="cost" type="monotone" dataKey="maint" name="Manutenção (R$)" stroke="#E74C3C" strokeWidth={2} />
                        <Line yAxisId="km" type="monotone" dataKey="km" name="Km" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}

              {/* Recent trips table */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Últimas Viagens</CardTitle></CardHeader>
                <CardContent>
                  {routeTrips.length > 0 ? (
                    <div className="overflow-x-auto max-h-64 overflow-y-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Data</TableHead>
                            <TableHead className="text-right">Km</TableHead>
                            <TableHead className="text-right">Litros</TableHead>
                            <TableHead className="text-right">Custo Comb.</TableHead>
                            <TableHead className="text-right">Manutenção</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {routeTrips.slice(0, 20).map((t: any) => (
                            <TableRow key={t.id}>
                              <TableCell>{format(new Date(t.trip_date), "dd/MM/yyyy")}</TableCell>
                              <TableCell className="text-right">{Number(t.km_total || 0).toFixed(0)}</TableCell>
                              <TableCell className="text-right">{Number(t.fuel_liters || 0).toFixed(1)}</TableCell>
                              <TableCell className="text-right">{fmt(Number(t.fuel_cost || 0))}</TableCell>
                              <TableCell className="text-right">{fmt(Number(t.maintenance_cost || 0))}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-4">Nenhuma viagem registrada</p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
