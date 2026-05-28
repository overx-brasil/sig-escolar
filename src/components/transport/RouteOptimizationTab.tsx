import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Leaf, TrendingDown, Fuel, DollarSign, Route, Loader2, Sparkles,
  TreePine, Award, AlertTriangle, CheckCircle, Target, BarChart3,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const EMISSION_FACTORS_BY_FUEL: Record<string, number> = {
  diesel: 0.120,
  gasolina: 0.095,
  etanol: 0.040,
  gnv: 0.068,
  eletrico: 0.010,
};

const FUEL_LABELS: Record<string, string> = {
  diesel: "Diesel",
  gasolina: "Gasolina",
  etanol: "Etanol",
  gnv: "GNV",
  eletrico: "Elétrico",
};

const CARBON_CREDIT_PRICE_BRL = 80;

interface RouteOptimizationTabProps {
  routes: any[];
  vehicles: any[];
  transportStudents: any[];
  trips: any[];
  schoolId?: string;
  fuelConfigs: any[];
  onSaveFuelConfig: (data: { fuel_type: string; price_per_liter: number }) => void;
}

export function RouteOptimizationTab({
  routes, vehicles, transportStudents, trips, schoolId, fuelConfigs, onSaveFuelConfig,
}: RouteOptimizationTabProps) {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [result, setResult] = useState<any>(null);
  

  // Calculate current emissions from trips
  const totalKm = trips.reduce((s: number, t: any) => s + (Number(t.km_total) || 0), 0);

  // Get predominant fuel type from vehicles
  const fuelCounts: Record<string, number> = {};
  vehicles.forEach((v: any) => { fuelCounts[v.fuel_type || "diesel"] = (fuelCounts[v.fuel_type || "diesel"] || 0) + 1; });
  const predominantFuel = Object.entries(fuelCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "diesel";

  const emissionFactor = EMISSION_FACTORS_BY_FUEL[predominantFuel] || 0.120;
  const currentEmissionsKg = totalKm * emissionFactor;
  const currentEmissionsTon = currentEmissionsKg / 1000;

  // Average km/l across vehicles
  const vehiclesWithKmL = vehicles.filter((v: any) => v.km_per_liter > 0);
  const avgKmPerLiter = vehiclesWithKmL.length > 0
    ? vehiclesWithKmL.reduce((s: number, v: any) => s + Number(v.km_per_liter), 0) / vehiclesWithKmL.length
    : 5;

  // Fuel price
  const fuelPrice = fuelConfigs.find((c: any) => c.fuel_type === predominantFuel)?.price_per_liter || 6.50;

  // Paris Agreement targets
  const baselineEmissions = currentEmissionsTon > 0 ? currentEmissionsTon * 1.37 : 10; // estimate baseline as 37% more
  const target2025 = baselineEmissions * 0.63; // 37% reduction
  const target2030 = baselineEmissions * 0.50; // 50% reduction
  const progress2025 = baselineEmissions > 0 ? Math.min(100, ((baselineEmissions - currentEmissionsTon) / (baselineEmissions - target2025)) * 100) : 0;
  const progress2030 = baselineEmissions > 0 ? Math.min(100, ((baselineEmissions - currentEmissionsTon) / (baselineEmissions - target2030)) * 100) : 0;

  const getComplianceBadge = (progress: number) => {
    if (progress >= 100) return { label: "Em dia", color: "bg-green-100 text-green-800", icon: CheckCircle };
    if (progress >= 60) return { label: "Atenção", color: "bg-amber-100 text-amber-800", icon: AlertTriangle };
    return { label: "Crítico", color: "bg-red-100 text-red-800", icon: AlertTriangle };
  };

  const handleOptimize = async () => {
    const studentsWithCoords = transportStudents.filter((ts: any) => ts.boarding_lat && ts.boarding_lng);
    if (studentsWithCoords.length < 2) {
      toast.error("É necessário pelo menos 2 alunos com coordenadas de embarque para otimizar.");
      return;
    }

    // Get school coordinates from first route
    const schoolRoute = routes.find((r: any) => r.latitude && r.longitude);
    if (!schoolRoute) {
      toast.error("Nenhuma rota possui coordenadas da escola. Cadastre as coordenadas em uma rota.");
      return;
    }

    setIsOptimizing(true);
    try {
      const payload = {
        students: studentsWithCoords.map((ts: any) => ({
          name: ts.students?.full_name || "Aluno",
          lat: Number(ts.boarding_lat),
          lng: Number(ts.boarding_lng),
        })),
        school: { lat: Number(schoolRoute.latitude), lng: Number(schoolRoute.longitude) },
        currentRoutes: routes.filter((r: any) => r.is_active).map((r: any) => {
          const routeStudents = transportStudents.filter((ts: any) => ts.route_id === r.id);
          return {
            name: r.name,
            stops: routeStudents.filter((ts: any) => ts.boarding_lat).map((ts: any) => ({
              lat: Number(ts.boarding_lat),
              lng: Number(ts.boarding_lng),
            })),
            totalKm: trips.filter((t: any) => t.route_id === r.id).reduce((s: number, t: any) => s + (Number(t.km_total) || 0), 0) || null,
          };
        }),
        fuelType: predominantFuel,
        kmPerLiter: avgKmPerLiter,
        fuelPricePerLiter: fuelPrice,
      };

      const { data, error } = await supabase.functions.invoke("optimize-routes", { body: payload });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setResult(data);
      toast.success("Otimização concluída!");
    } catch (e: any) {
      toast.error(e.message || "Erro na otimização de rotas");
    } finally {
      setIsOptimizing(false);
    }
  };

  const comparisonData = result ? [
    { name: "Km Total", atual: result.savings.currentTotalKm, otimizado: result.savings.optimizedTotalKm },
  ] : [];

  const savingsCards = result?.savings;

  return (
    <div className="space-y-6">
      {/* Current emissions dashboard */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <MetricCard
          title="Km Total Percorrido"
          value={`${totalKm.toFixed(0)} km`}
          icon={<Route className="h-6 w-6" />}
        />
        <MetricCard
          title="Emissões Totais"
          value={`${currentEmissionsKg.toFixed(1)} kgCO₂`}
          icon={<Leaf className="h-6 w-6" />}
          borderColor="border-l-amber-500"
        />
        <MetricCard
          title="Combustível Predominante"
          value={FUEL_LABELS[predominantFuel] || "Diesel"}
          icon={<Fuel className="h-6 w-6" />}
        />
        <MetricCard
          title="Consumo Médio"
          value={`${avgKmPerLiter.toFixed(1)} km/L`}
          icon={<BarChart3 className="h-6 w-6" />}
        />
      </div>

      {/* Government targets */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Target className="h-4 w-4" />Metas Governamentais de Redução de Emissões
          </CardTitle>
          <CardDescription>Acordo de Paris — Progresso da rede escolar</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {[
              { label: "Meta 2025 (Redução 37%)", target: target2025, progress: progress2025 },
              { label: "Meta 2030 (Redução 50%)", target: target2030, progress: progress2030 },
            ].map((goal) => {
              const badge = getComplianceBadge(goal.progress);
              const BadgeIcon = badge.icon;
              return (
                <div key={goal.label} className="space-y-2 p-4 rounded-lg border bg-card">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{goal.label}</span>
                    <Badge className={`gap-1 ${badge.color}`}>
                      <BadgeIcon className="h-3 w-3" />{badge.label}
                    </Badge>
                  </div>
                  <Progress value={Math.max(0, goal.progress)} className="h-2" />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Meta: {goal.target.toFixed(2)} tCO₂/ano</span>
                    <span>Atual: {currentEmissionsTon.toFixed(2)} tCO₂/ano</span>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Optimize button */}
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-center gap-4">
            <div className="flex-1">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Otimização de Rotas com IA
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                A IA analisará as coordenadas dos {transportStudents.filter((ts: any) => ts.boarding_lat).length} alunos com endereço cadastrado e sugerirá reagrupamento otimizado para reduzir km, combustível e emissões de CO₂.
              </p>
            </div>
            <Button
              size="lg"
              onClick={handleOptimize}
              disabled={isOptimizing}
              className="gap-2 min-w-[200px]"
            >
              {isOptimizing ? (
                <><Loader2 className="h-4 w-4 animate-spin" />Otimizando...</>
              ) : (
                <><Sparkles className="h-4 w-4" />Otimizar Rotas</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {result && (
        <>
          {/* Savings cards */}
          <div className="grid gap-4 grid-cols-2 md:grid-cols-5">
            <Card className="border-green-200 bg-green-50/50">
              <CardContent className="pt-4 pb-4 text-center">
                <TrendingDown className="h-5 w-5 mx-auto text-green-600 mb-1" />
                <p className="text-2xl font-bold text-green-700">{savingsCards.kmSaved?.toFixed(1)} km</p>
                <p className="text-xs text-muted-foreground">Km Economizados</p>
              </CardContent>
            </Card>
            <Card className="border-green-200 bg-green-50/50">
              <CardContent className="pt-4 pb-4 text-center">
                <Fuel className="h-5 w-5 mx-auto text-green-600 mb-1" />
                <p className="text-2xl font-bold text-green-700">{savingsCards.fuelSavedL?.toFixed(1)} L</p>
                <p className="text-xs text-muted-foreground">Litros Economizados</p>
              </CardContent>
            </Card>
            <Card className="border-green-200 bg-green-50/50">
              <CardContent className="pt-4 pb-4 text-center">
                <DollarSign className="h-5 w-5 mx-auto text-green-600 mb-1" />
                <p className="text-2xl font-bold text-green-700">R$ {savingsCards.costSavedBRL?.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">Economia em R$</p>
              </CardContent>
            </Card>
            <Card className="border-green-200 bg-green-50/50">
              <CardContent className="pt-4 pb-4 text-center">
                <Leaf className="h-5 w-5 mx-auto text-green-600 mb-1" />
                <p className="text-2xl font-bold text-green-700">{savingsCards.co2SavedKg?.toFixed(1)} kg</p>
                <p className="text-xs text-muted-foreground">CO₂ Evitado</p>
              </CardContent>
            </Card>
            <Card className="border-amber-200 bg-amber-50/50">
              <CardContent className="pt-4 pb-4 text-center">
                <TreePine className="h-5 w-5 mx-auto text-amber-600 mb-1" />
                <p className="text-2xl font-bold text-amber-700">
                  R$ {((savingsCards.co2SavedKg || 0) / 1000 * CARBON_CREDIT_PRICE_BRL).toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground">Créditos de Carbono</p>
              </CardContent>
            </Card>
          </div>

          {/* Comparison chart */}
          {comparisonData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Comparação: Atual vs. Otimizado</CardTitle>
              </CardHeader>
              <CardContent className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} barGap={8}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(v: number) => `${v.toFixed(1)} km`} />
                    <Bar dataKey="atual" name="Rota Atual" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="otimizado" name="Rota Otimizada" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Optimized routes detail */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Route className="h-4 w-4" />Rotas Otimizadas Sugeridas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {result.optimizedRoutes?.map((route: any, idx: number) => (
                <div key={idx} className="p-4 rounded-lg border bg-card space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">{route.name}</h4>
                    <div className="flex gap-2">
                      <Badge variant="outline">{route.totalKm?.toFixed(1)} km</Badge>
                      <Badge variant="outline">{route.estimatedFuelL?.toFixed(1)} L</Badge>
                      <Badge variant="outline">{route.studentNames?.length} alunos</Badge>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">{route.justification}</p>
                  <div className="flex flex-wrap gap-1">
                    {route.studentNames?.map((name: string, i: number) => (
                      <Badge key={i} variant="secondary" className="text-xs">{name}</Badge>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Analysis */}
          {result.analysis && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Award className="h-4 w-4" />Análise e Recomendações da IA
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-line">{result.analysis}</p>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
