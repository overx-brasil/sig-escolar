import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { TreePine, Leaf, TrendingUp, Target } from "lucide-react";
import { EMISSION_FACTORS } from "@/lib/esgHelpers";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function ESGSimulator() {
  const [digitalPct, setDigitalPct] = useState(50);
  const [routeKm, setRouteKm] = useState(10);
  const [wastePct, setWastePct] = useState(20);
  const [remoteHours, setRemoteHours] = useState(5);

  // Fetch real base score from esg_scores
  const { data: realScore } = useQuery({
    queryKey: ["esg-simulator-base-score"],
    queryFn: async () => {
      const { data } = await supabase
        .from("esg_scores")
        .select("esg_total")
        .order("calculated_at", { ascending: false })
        .limit(10);
      if (!data?.length) return 45;
      const avg = data.reduce((s, r) => s + Number(r.esg_total || 0), 0) / data.length;
      return Math.round(avg) || 45;
    },
  });

  const baseScore = realScore ?? 45;

  const paperSaved = Math.round((digitalPct / 100) * 10000);
  const paperCO2 = paperSaved * EMISSION_FACTORS.PAPEL_A4 * 12;
  const transportCO2 = routeKm * EMISSION_FACTORS.DIESEL_KM * 200;
  const wasteCO2 = (wastePct / 100) * 500 * EMISSION_FACTORS.ALIMENTO_KG;
  const remoteCO2 = remoteHours * EMISSION_FACTORS.AULA_REMOTA_KM * EMISSION_FACTORS.DIESEL_KM * 40;

  const totalCO2 = paperCO2 + transportCO2 + wasteCO2 + remoteCO2;
  const trees = totalCO2 / EMISSION_FACTORS.ARVORE_ANO;
  const monetaryMin = (totalCO2 / 1000) * 60;
  const monetaryAvg = (totalCO2 / 1000) * 150;
  const monetaryMax = (totalCO2 / 1000) * 365;

  const projectedBonus = Math.min(40, (digitalPct * 0.1) + (routeKm * 0.4) + (wastePct * 0.08) + (remoteHours * 0.5));
  const projectedScore = Math.min(100, baseScore + projectedBonus);

  const getLevel = (s: number) => s >= 85 ? "Referência" : s >= 70 ? "Avançado" : s >= 50 ? "Intermediário" : s >= 30 ? "Inicial" : "Crítico";

  const handleTransformToGoal = async () => {
    try {
      await supabase.from("sustainability_goals").insert([
        { ods_name: `Digitalizar ${digitalPct}% dos documentos`, target_description: "Meta gerada pelo simulador ESG", target_value: digitalPct, current_value: 0, unit: "%", academic_year: 2026, status: "Em andamento" },
        { ods_name: `Otimizar rotas em ${routeKm} km/dia`, target_description: "Meta gerada pelo simulador ESG", target_value: routeKm, current_value: 0, unit: "km", academic_year: 2026, status: "Em andamento" },
        { ods_name: `Reduzir desperdício em ${wastePct}%`, target_description: "Meta gerada pelo simulador ESG", target_value: wastePct, current_value: 0, unit: "%", academic_year: 2026, status: "Em andamento" },
        { ods_name: `Aumentar aulas remotas em ${remoteHours}h/sem`, target_description: "Meta gerada pelo simulador ESG", target_value: remoteHours, current_value: 0, unit: "h/sem", academic_year: 2026, status: "Em andamento" },
      ]);
      toast.success("Metas criadas com sucesso!");
    } catch {
      toast.error("Erro ao criar metas");
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-green-600" />
            Simulador de Impacto ESG
          </CardTitle>
          <p className="text-xs text-muted-foreground">Ajuste os sliders para projetar o impacto das ações na sua rede escolar. Score base atual: {baseScore}/100</p>
        </CardHeader>
        <CardContent className="space-y-6">
          <SliderField
            label={`Digitalizar ${digitalPct}% dos documentos`}
            value={digitalPct} onChange={setDigitalPct} max={100}
            formula={`${paperSaved.toLocaleString()} folhas × ${EMISSION_FACTORS.PAPEL_A4} kgCO₂/folha × 12 meses = ${paperCO2.toFixed(1)} kgCO₂`}
          />
          <SliderField
            label={`Otimizar rotas em ${routeKm} km/dia`}
            value={routeKm} onChange={setRouteKm} max={50}
            formula={`${routeKm} km × ${EMISSION_FACTORS.DIESEL_KM} kgCO₂/km × 200 dias = ${transportCO2.toFixed(1)} kgCO₂`}
          />
          <SliderField
            label={`Reduzir desperdício merenda em ${wastePct}%`}
            value={wastePct} onChange={setWastePct} max={100}
            formula={`${wastePct}% × 500 kg × ${EMISSION_FACTORS.ALIMENTO_KG} kgCO₂/kg = ${wasteCO2.toFixed(1)} kgCO₂`}
          />
          <SliderField
            label={`Aumentar aulas remotas em ${remoteHours}h/semana`}
            value={remoteHours} onChange={setRemoteHours} max={20}
            formula={`${remoteHours}h × 15 km × ${EMISSION_FACTORS.DIESEL_KM} kgCO₂/km × 40 sem = ${remoteCO2.toFixed(1)} kgCO₂`}
          />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="border-green-200 dark:border-green-800">
          <CardContent className="pt-4 text-center">
            <Leaf className="h-7 w-7 text-green-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{totalCO2.toFixed(0)} kg</p>
            <p className="text-xs text-muted-foreground">CO₂ evitado/ano</p>
          </CardContent>
        </Card>
        <Card className="border-green-200 dark:border-green-800">
          <CardContent className="pt-4 text-center">
            <TreePine className="h-7 w-7 text-green-700 mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{trees.toFixed(1)}</p>
            <p className="text-xs text-muted-foreground">Árvores equivalentes</p>
          </CardContent>
        </Card>
        <Card className="border-amber-200 dark:border-amber-800">
          <CardContent className="pt-4 text-center">
            <TrendingUp className="h-7 w-7 text-amber-600 mx-auto mb-2" />
            <p className="text-lg font-bold text-foreground">R$ {monetaryAvg.toFixed(0)}</p>
            <p className="text-[10px] text-muted-foreground">R$ {monetaryMin.toFixed(0)} — R$ {monetaryMax.toFixed(0)}</p>
            <p className="text-xs text-muted-foreground">Créditos de carbono/ano</p>
          </CardContent>
        </Card>
        <Card className="border-primary/30">
          <CardContent className="pt-4 text-center">
            <Target className="h-7 w-7 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{projectedScore.toFixed(0)}</p>
            <p className="text-xs text-muted-foreground">{getLevel(baseScore)} → {getLevel(projectedScore)}</p>
            <p className="text-xs text-muted-foreground">Score ESG projetado</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-center">
        <Button onClick={handleTransformToGoal} variant="outline" className="gap-2">
          <Target className="h-4 w-4" />
          Transformar em Meta
        </Button>
      </div>
    </div>
  );
}

function SliderField({ label, value, onChange, max, formula }: { label: string; value: number; onChange: (v: number) => void; max: number; formula?: string }) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <Slider value={[value]} onValueChange={([v]) => onChange(v)} max={max} step={1} className="w-full" />
      {formula && <p className="text-[10px] text-muted-foreground font-mono">{formula}</p>}
    </div>
  );
}
