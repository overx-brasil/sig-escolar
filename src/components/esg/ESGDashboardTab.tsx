import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip as UITooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { TreePine, Recycle, FileText, Bus, BookOpen, Utensils, DollarSign, Info } from "lucide-react";
import { getESGLevel, calculateEnvironmentalScore, calculateTotalESG } from "@/lib/esgHelpers";
import { cn } from "@/lib/utils";
import {
  ResponsiveContainer, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, AreaChart, Area, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Legend, PieChart, Pie, Cell } from "recharts";

interface Props {
  mrvRecords?: any[];
  offsets?: any[];
  esgScores?: any[];
  schools?: any[];
}

const RADAR_COLORS = ["#22c55e", "#3b82f6", "#f59e0b"];

const GAUGE_CONFIG = [
  {
    key: "e",
    name: "Ambiental",
    emoji: "🌿",
    color: "#10b981",
    gradient: ["#6ee7b7", "#059669"],
    subScores: [
      { key: "e_paper_digital_pct", label: "Digitalização", icon: "📄" },
      { key: "e_co2_reduction", label: "Redução CO₂", icon: "♻️" },
      { key: "e_food_waste_reduction", label: "Desperdício", icon: "🍽️" },
      { key: "e_transport_efficiency", label: "Transporte", icon: "🚌" },
    ],
  },
  {
    key: "s",
    name: "Social",
    emoji: "👥",
    color: "#3b82f6",
    gradient: ["#93c5fd", "#1d4ed8"],
    subScores: [
      { key: "s_attendance_rate", label: "Frequência", icon: "📋" },
      { key: "s_inclusion_pcd", label: "Inclusão PcD", icon: "♿" },
      { key: "s_active_search_resolved", label: "Busca Ativa", icon: "🔍" },
      { key: "s_family_engagement", label: "Engajamento", icon: "👨‍👩‍👧" },
      { key: "s_meal_coverage", label: "Merenda", icon: "🥗" },
      { key: "s_uniform_coverage", label: "Fardamento", icon: "👕" },
    ],
  },
  {
    key: "g",
    name: "Governança",
    emoji: "🏛️",
    color: "#d97706",
    gradient: ["#fcd34d", "#b45309"],
    subScores: [
      { key: "g_audit_compliance", label: "Auditoria", icon: "🔒" },
      { key: "g_financial_transparency", label: "Transparência", icon: "💰" },
      { key: "g_lgpd_compliance", label: "LGPD", icon: "🛡️" },
      { key: "g_educacenso_completion", label: "Educacenso", icon: "📊" },
      { key: "g_data_quality", label: "Qualidade", icon: "✅" },
    ],
  },
];

const levelColors: Record<string, string> = {
  Crítico: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  Inicial: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  Intermediário: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  Avançado: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  Referência: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
};

function ScoreGauge({ config, score, avgSubScores }: { config: typeof GAUGE_CONFIG[0]; score: number; avgSubScores: Record<string, number> }) {
  const pct = Math.min(100, Math.max(0, score));
  const pieData = [
    { value: pct, fill: "url(#gradient-" + config.key + ")" },
    { value: 100 - pct, fill: "hsl(var(--muted))" },
  ];

  return (
    <Card className="group relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5 animate-fade-in">
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{
        background: `linear-gradient(135deg, ${config.gradient[0]}, ${config.gradient[1]})`,
      }} />
      <CardContent className="pt-5 pb-4 flex flex-col items-center relative">
        <div className="flex items-center gap-1.5 mb-2">
          <span className="text-lg">{config.emoji}</span>
          <p className="text-sm font-semibold text-foreground">{config.name}</p>
          <TooltipProvider delayDuration={200}>
            <UITooltip>
              <TooltipTrigger asChild>
                <Info className="h-3.5 w-3.5 text-muted-foreground/60 cursor-help transition-colors hover:text-foreground" />
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-[260px] p-3">
                <p className="text-xs font-semibold mb-2 text-foreground">Breakdown — {config.name}</p>
                <div className="space-y-1.5">
                  {config.subScores.map(sub => {
                    const val = avgSubScores[sub.key] ?? 0;
                    return (
                      <div key={sub.key} className="flex items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground">{sub.icon} {sub.label}</span>
                        <div className="flex items-center gap-1.5">
                          <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${val}%`, backgroundColor: config.color }}
                            />
                          </div>
                          <span className="text-xs font-medium w-7 text-right" style={{ color: config.color }}>{val.toFixed(0)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </TooltipContent>
            </UITooltip>
          </TooltipProvider>
        </div>

        <div className="relative w-[160px] h-[90px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <defs>
                <linearGradient id={`gradient-${config.key}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={config.gradient[0]} />
                  <stop offset="100%" stopColor={config.gradient[1]} />
                </linearGradient>
              </defs>
              <Pie
                data={pieData}
                cx="50%"
                cy="100%"
                startAngle={180}
                endAngle={0}
                innerRadius="65%"
                outerRadius="100%"
                dataKey="value"
                strokeWidth={0}
                animationBegin={0}
                animationDuration={1200}
                animationEasing="ease-out"
              >
                {pieData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-center">
            <p className="text-3xl font-bold tracking-tight" style={{ color: config.color }}>
              {pct.toFixed(0)}
            </p>
          </div>
        </div>

        <p className="text-[10px] text-muted-foreground mt-1">/100 • peso {config.key === "e" ? "40%" : config.key === "s" ? "35%" : "25%"}</p>

        {/* Sub-score mini-bars preview */}
        <div className="flex gap-0.5 mt-2 w-full max-w-[140px]">
          {config.subScores.map(sub => {
            const val = avgSubScores[sub.key] ?? 0;
            return (
              <div key={sub.key} className="flex-1 h-1 rounded-full bg-muted overflow-hidden" title={`${sub.label}: ${val.toFixed(0)}`}>
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${val}%`, backgroundColor: config.color, opacity: 0.7 }}
                />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ESGDashboardTab({ mrvRecords = [], offsets = [], esgScores = [], schools = [] }: Props) {
  const [selectedSchoolIds, setSelectedSchoolIds] = useState<string[]>([]);

  const totalEmissions = mrvRecords.reduce((acc, rec) => acc + Number(rec.co2e_kg || 0), 0) / 1000;
  const totalOffset = offsets.reduce((acc, rec) => acc + Number(rec.amount_co2e || 0), 0);
  const costSavings = totalOffset * 80; // R$ 80 por tCO2e

  const avgE = calculateEnvironmentalScore(mrvRecords, totalOffset);
  const avgS = 75; // Mock for now, will connect later
  const avgG = 82; // Mock for now, will connect later
  const avgTotal = calculateTotalESG(avgE, avgS, avgG);

  const avgSubScores: Record<string, number> = {
    e_paper_digital_pct: 85,
    e_co2_reduction: (totalOffset / (totalEmissions || 1)) * 100,
    e_food_waste_reduction: 60,
    e_transport_efficiency: 70,
    s_attendance_rate: 94,
    s_inclusion_pcd: 100,
    s_active_search_resolved: 80,
    g_audit_compliance: 90,
    g_financial_transparency: 100,
    g_lgpd_compliance: 85,
  };

  const totalCO2 = totalOffset * 1000;
  const totalTrees = totalOffset * 45; // 45 árvores por tonelada (estimativa)
  const totalPaper = 0; // Will be connected later
  const totalTransportKm = 0; // Will be connected later
  const totalRemoteHours = 0; // Will be connected later
  const totalFoodWaste = 0; // Will be connected later

  const esgLevel = getESGLevel(avgTotal);

  const toggleSchool = (id: string) => {
    setSelectedSchoolIds(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const networkScores = esgScores; // simplified
  const carbonTimeline = []; // simplified for now
  const ranking = (esgScores ?? [])
    .map((s: any) => ({ ...s, schoolName: (schools ?? []).find((sc: any) => sc.id === s.school_id)?.name || "Escola" }))
    .sort((a: any, b: any) => Number(b.esg_total) - Number(a.esg_total));

  return (
    <div className="space-y-4">
      {/* Gauges */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {GAUGE_CONFIG.map((config, i) => (
          <ScoreGauge
            key={config.key}
            config={config}
            score={i === 0 ? avgE : i === 1 ? avgS : avgG}
            avgSubScores={avgSubScores}
          />
        ))}
      </div>

      {/* Score total */}
      <Card className="border-primary/30 overflow-hidden animate-fade-in relative">
        <div className="absolute inset-0 opacity-[0.02] pointer-events-none bg-gradient-to-br from-green-500 via-blue-500 to-amber-500" />
        <CardContent className="pt-6 pb-5 text-center relative">
          <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Score ESG da Rede</p>
          <p className="text-5xl font-extrabold text-foreground tracking-tight">
            {avgTotal.toFixed(0)}
            <span className="text-lg font-normal text-muted-foreground">/100</span>
          </p>
          <Badge className={`mt-3 text-sm px-3 py-1 ${levelColors[esgLevel] || ""}`}>
            {esgLevel === "Referência" ? "⭐ " : ""}{esgLevel}
          </Badge>
          <div className="flex items-center justify-center gap-4 mt-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ backgroundColor: "#10b981" }} /> E: {avgE.toFixed(0)}</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ backgroundColor: "#3b82f6" }} /> S: {avgS.toFixed(0)}</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ backgroundColor: "#d97706" }} /> G: {avgG.toFixed(0)}</span>
          </div>
          <p className="text-[10px] text-muted-foreground mt-3">Metodologia: SigEscolar ESG v1.0 — GHG Protocol Brasil + IPCC AR6</p>
        </CardContent>
      </Card>

      {/* CO₂ highlight card */}
      <Card className="bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800 animate-fade-in">
        <CardContent className="pt-5 pb-5">
          <div className="flex flex-col sm:flex-row items-center justify-around gap-4 text-center">
            <div className="flex items-center gap-2">
              <Recycle className="h-6 w-6 text-green-600" />
              <div>
                <p className="text-xl font-bold text-foreground">{totalCO2.toFixed(0)} kg</p>
                <p className="text-xs text-muted-foreground">CO₂ evitado pela rede</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <TreePine className="h-6 w-6 text-green-700" />
              <div>
                <p className="text-xl font-bold text-foreground">{totalTrees.toFixed(1)}</p>
                <p className="text-xs text-muted-foreground">Árvores preservadas</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <DollarSign className="h-6 w-6 text-amber-600" />
              <div>
                <p className="text-xl font-bold text-foreground">R$ {costSavings.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">Economia estimada</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mini cards breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MiniCard icon={<FileText className="h-4 w-4 text-blue-600" />} label="Papel economizado" value={`${totalPaper} folhas`} sub={`${(totalPaper * 0.005).toFixed(1)} kg CO₂`} />
        <MiniCard icon={<Bus className="h-4 w-4 text-orange-600" />} label="Transporte otimizado" value={`${totalTransportKm.toFixed(0)} km`} sub={`${(totalTransportKm * 0.12).toFixed(1)} kg CO₂`} />
        <MiniCard icon={<BookOpen className="h-4 w-4 text-purple-600" />} label="Aulas remotas" value={`${totalRemoteHours.toFixed(0)}h`} sub={`${(totalRemoteHours * 15 * 0.12).toFixed(1)} kg CO₂`} />
        <MiniCard icon={<Utensils className="h-4 w-4 text-red-600" />} label="Desperdício evitado" value={`${totalFoodWaste.toFixed(0)} kg`} sub={`${(totalFoodWaste * 2.5).toFixed(1)} kg CO₂`} />
      </div>

      {/* Timeline chart */}
      {carbonTimeline.length > 0 && (
        <Card className="animate-fade-in">
          <CardHeader><CardTitle className="text-base">Evolução CO₂ Evitado (mensal)</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={carbonTimeline}>
                <defs>
                  <linearGradient id="colorCo2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="mes" />
                <YAxis />
                <RechartsTooltip />
                <Area type="monotone" dataKey="co2" name="CO₂ Evitado (kg)" stroke="#22c55e" fill="url(#colorCo2)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Ranking */}
      {ranking.length > 0 && (
        <Card className="animate-fade-in">
          <CardHeader>
            <CardTitle className="text-base">Ranking ESG das Escolas</CardTitle>
            <p className="text-xs text-muted-foreground">Marque até 3 escolas para comparar no gráfico radar abaixo</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {ranking.map((s: any, i: number) => {
                const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : null;
                const level = getESGLevel(Number(s.esg_total));
                const isSelected = selectedSchoolIds.includes(s.school_id);
                const colorIdx = selectedSchoolIds.indexOf(s.school_id);
                return (
                  <div key={s.id} className={`flex items-center justify-between p-2.5 rounded-lg transition-all duration-200 ${isSelected ? "bg-primary/10 border border-primary/30 shadow-sm" : "bg-muted/50 hover:bg-muted/80"}`}>
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleSchool(s.school_id)}
                        disabled={!isSelected && selectedSchoolIds.length >= 3}
                        className="shrink-0"
                      />
                      {isSelected && <span className="w-3 h-3 rounded-full shrink-0 animate-scale-in" style={{ backgroundColor: RADAR_COLORS[colorIdx] }} />}
                      {medal ? (
                        <span className="text-lg w-6 text-center">{medal}</span>
                      ) : (
                        <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-bold">{i + 1}</span>
                      )}
                      <span className="text-sm font-medium">{s.schoolName}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="hidden sm:flex gap-2 text-xs text-muted-foreground">
                        <span>E:{Number(s.e_score).toFixed(0)}</span>
                        <span>S:{Number(s.s_score).toFixed(0)}</span>
                        <span>G:{Number(s.g_score).toFixed(0)}</span>
                      </div>
                      <span className="text-sm font-bold">{Number(s.esg_total).toFixed(0)}</span>
                      <Badge variant="outline" className={`text-xs ${levelColors[level] || ""}`}>{level}</Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Radar Chart Comparativo */}
      {ranking.length > 0 && (
        <Card className="animate-fade-in">
          <CardHeader><CardTitle className="text-base">📊 Comparativo E/S/G entre Escolas</CardTitle></CardHeader>
          <CardContent>
            {selectedSchoolIds.length < 2 ? (
              <div className="text-center py-10 text-muted-foreground">
                <p className="text-sm">Selecione 2 ou 3 escolas no ranking acima para comparar visualmente os scores Ambiental, Social e Governança.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={320}>
                <RadarChart
                  data={[
                    { subject: "🌿 Ambiental", ...Object.fromEntries(selectedSchoolIds.map(id => [id, Number(ranking.find((r: any) => r.school_id === id)?.e_score || 0)])) },
                    { subject: "👥 Social", ...Object.fromEntries(selectedSchoolIds.map(id => [id, Number(ranking.find((r: any) => r.school_id === id)?.s_score || 0)])) },
                    { subject: "🏛️ Governança", ...Object.fromEntries(selectedSchoolIds.map(id => [id, Number(ranking.find((r: any) => r.school_id === id)?.g_score || 0)])) },
                  ]}
                >
                  <PolarGrid stroke="hsl(var(--border))" />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 13 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                  {selectedSchoolIds.map((id, idx) => (
                    <Radar
                      key={id}
                      name={ranking.find((r: any) => r.school_id === id)?.schoolName || "Escola"}
                      dataKey={id}
                      stroke={RADAR_COLORS[idx]}
                      fill={RADAR_COLORS[idx]}
                      fillOpacity={0.15}
                      strokeWidth={2}
                    />
                  ))}
                  <Legend />
                  <RechartsTooltip />
                </RadarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function MiniCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <Card className="hover-scale">
      <CardContent className="pt-3 pb-3 px-3 flex items-center gap-2">
        {icon}
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-sm font-semibold">{value}</p>
          {sub && <p className="text-[10px] text-muted-foreground">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}
