import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "recharts";
import {
  RefreshCw, BookOpen, GraduationCap, BarChart3, Globe, Target,
  ShieldCheck,
  Sparkles, Zap, Database, LayoutGrid, TrendingUp, Compass, FileDown, Calculator
} from "lucide-react";
import { useExternalIndicators } from "@/hooks/useExternalIndicators";
import { IdebGoalsTab } from "@/components/indicadores/IdebGoalsTab";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { GammaAIButton } from "@/components/ui/GammaAIButton";
import { StrategicCommandCenter } from "@/components/ai-agent/StrategicCommandCenter";
import { ComplianceAnalytics } from "@/components/compliance/ComplianceAnalytics";
import { BrainCircuit } from "lucide-react";
import { PageTransition } from "@/components/ui/page-transition";
import { cn } from "@/lib/utils";
import { exportToCsv } from "@/lib/exportCsv";
import { IdebImpactSimulator } from "@/components/indicadores/IdebImpactSimulator";

const STATES = [
  { code: "11", name: "Rondônia" }, { code: "12", name: "Acre" },
  { code: "13", name: "Amazonas" }, { code: "14", name: "Roraima" },
  { code: "15", name: "Pará" }, { code: "16", name: "Amapá" },
  { code: "17", name: "Tocantins" }, { code: "21", name: "Maranhão" },
  { code: "22", name: "Piauí" }, { code: "23", name: "Ceará" },
  { code: "24", name: "Rio Grande do Norte" }, { code: "25", name: "Paraíba" },
  { code: "26", name: "Pernambuco" }, { code: "27", name: "Alagoas" },
  { code: "28", name: "Sergipe" }, { code: "29", name: "Bahia" },
  { code: "31", name: "Minas Gerais" }, { code: "32", name: "Espírito Santo" },
  { code: "33", name: "Rio de Janeiro" }, { code: "35", name: "São Paulo" },
  { code: "41", name: "Paraná" }, { code: "42", name: "Santa Catarina" },
  { code: "43", name: "Rio Grande do Sul" }, { code: "50", name: "Mato Grosso do Sul" },
  { code: "51", name: "Mato Grosso" }, { code: "52", name: "Goiás" },
  { code: "53", name: "Distrito Federal" },
];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white/90 backdrop-blur-md border border-primary/10 rounded-[1.2rem] shadow-premium p-4 text-xs font-black min-w-[200px]">
      <p className="text-[10px] text-primary/40 uppercase tracking-widest mb-3 border-b border-primary/5 pb-2">{label}</p>
      <div className="space-y-2">
        {payload.map((p: any, i: number) => (
          <div key={i} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
              <span className="text-muted-foreground uppercase tracking-tight">{p.name}</span>
            </div>
            <span className="text-foreground tracking-tighter">{typeof p.value === "number" ? p.value.toFixed(2) : "—"}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

function IdebSemaphore({ actual, projected }: { actual: number | null; projected: number | null }) {
  if (!actual || !projected) return <Badge variant="outline" className="rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase tracking-tighter">Sem dados</Badge>;
  const diff = actual - projected;
  if (diff >= 0.5) return <Badge className="bg-emerald-500/10 text-emerald-600 border-none rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase tracking-tighter">Superou</Badge>;
  if (diff >= 0) return <Badge className="bg-blue-500/10 text-blue-600 border-none rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase tracking-tighter">Atingiu</Badge>;
  if (diff >= -0.3) return <Badge className="bg-amber-500/10 text-amber-600 border-none rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase tracking-tighter">Próximo</Badge>;
  return <Badge className="bg-rose-500/10 text-rose-600 border-none rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase tracking-tighter">Abaixo</Badge>;
}

function StatCard({
  title, value, unit, icon: Icon, subtitle, color,
}: {
  title: string; value: number | null; unit?: string;
  icon: any; subtitle?: string; color: string;
}) {
  return (
    <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2rem] overflow-hidden group hover:scale-[1.02] transition-all duration-300">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{title}</p>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-3xl font-black text-foreground tracking-tighter">
                {value !== null && value !== undefined
                  ? value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })
                  : "—"}
              </span>
              {unit && <span className="text-xs font-black text-muted-foreground uppercase tracking-widest opacity-60">{unit}</span>}
            </div>
            {subtitle && <p className="text-[9px] font-bold text-primary/40 uppercase tracking-widest mt-1 italic">{subtitle}</p>}
          </div>
          <div className="w-12 h-12 rounded-[1.2rem] flex items-center justify-center transition-all group-hover:rotate-6 shadow-sm border border-primary/5" style={{ backgroundColor: `${color}10`, color }}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function IndicadoresPage() {
  const [stateCode, setStateCode] = useState("23");

  const {
    indicators,
    idebGoals,
    analfabetismo,
    instrucao,
    anosEstudo,
    idebAnosIniciais,
    idebAnosFinais,
    latestAnalfabetismo,
    latestInstrucao,
    latestAnosEstudo,
    lastFetchedAt,
    isLoading,
    syncAll,
    isSyncingAll,
  } = useExternalIndicators(stateCode);

  const idebChartData = useMemo(() => {
    const allYears = new Set<number>();
    idebAnosIniciais.forEach((g) => allYears.add(g.year));
    idebAnosFinais.forEach((g) => allYears.add(g.year));
    return Array.from(allYears).sort().map((year) => {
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
  }, [idebAnosIniciais, idebAnosFinais]);

  const analfabetismoHistory = useMemo(() => {
    return [...analfabetismo]
      .sort((a, b) => (a.period || "").localeCompare(b.period || ""))
      .map((i) => ({ periodo: i.period, valor: i.value }));
  }, [analfabetismo]);

  const instrucaoHistory = useMemo(() => {
    return [...instrucao]
      .sort((a, b) => (a.period || "").localeCompare(b.period || ""))
      .map((i) => ({ periodo: i.period, valor: i.value }));
  }, [instrucao]);

  const anosEstudoHistory = useMemo(() => {
    return [...(anosEstudo || [])]
      .sort((a, b) => (a.period || "").localeCompare(b.period || ""))
      .map((i) => ({ periodo: i.period, valor: i.value }));
  }, [anosEstudo]);

  const latestIdebAI = idebAnosIniciais.length > 0 ? idebAnosIniciais[idebAnosIniciais.length - 1] : null;
  const latestIdebAF = idebAnosFinais.length > 0 ? idebAnosFinais[idebAnosFinais.length - 1] : null;

  const radarData = useMemo(() => {
    const items = [];
    if (latestAnalfabetismo?.value != null) items.push({ metric: "Alfabetização", value: 100 - latestAnalfabetismo.value, max: 100 });
    if (latestIdebAI?.actual_result != null) items.push({ metric: "IDEB AI", value: latestIdebAI.actual_result * 10, max: 100 });
    if (latestIdebAF?.actual_result != null) items.push({ metric: "IDEB AF", value: latestIdebAF.actual_result * 10, max: 100 });
    if (latestInstrucao?.value != null) items.push({ metric: "Instrução 25+", value: latestInstrucao.value, max: 100 });
    if (latestAnosEstudo?.value != null) items.push({ metric: "Anos de Estudo", value: (latestAnosEstudo.value / 15) * 100, max: 100 });
    return items;
  }, [latestAnalfabetismo, latestIdebAI, latestIdebAF, latestInstrucao, latestAnosEstudo]);

  const stateName = STATES.find(s => s.code === stateCode)?.name || "—";

  if (isLoading) {
    return (
      <PageTransition>
        <div className="space-y-8 max-w-7xl mx-auto pb-12">
          <Skeleton className="h-10 w-96 rounded-2xl" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-32 rounded-[2rem]" />)}
          </div>
          <Skeleton className="h-[500px] rounded-[2.5rem]" />
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-12">
        {/* White-First Header */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-indigo-600/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <TrendingUp className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-primary/10 text-primary border-primary/10 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Business Intelligence
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Monitoramento Global: {stateName}</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
              Inteligência de <span className="text-primary italic">Dados & IDEB</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic text-balance">
              Dados consolidados IBGE, INEP e MEC — Análise preditiva e séries históricas educacionais.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
            <div className="px-8 py-5 rounded-[2rem] bg-slate-50 border border-slate-100 backdrop-blur-xl text-center shadow-sm group-hover:border-primary/30 transition-all">
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Status Sincronização</p>
              <div className="flex items-center gap-2 text-emerald-600 font-black uppercase text-xs tracking-widest leading-none">
                <Database className="h-4 w-4" /> APIs Online
              </div>
            </div>
            <GammaAIButton 
              prompt={`Relatório de Inteligência de Dados Educacionais - ${stateName}. Análise de IDEB (Iniciais e Finais), taxas de analfabetismo, nível de instrução e projeções para 2026 baseadas na série histórica.`}
              buttonText="Análise AI"
              variant="outline"
              className="text-slate-600 border-slate-200 hover:bg-slate-50 shadow-sm"
            />
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <div className="flex flex-wrap gap-3 items-center self-end md:-mt-16 mb-8 relative z-10">
          <Select value={stateCode} onValueChange={setStateCode}>
            <SelectTrigger className="h-12 w-56 bg-white/40 backdrop-blur-md border border-primary/5 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 shadow-sm hover:bg-white transition-all">
              <SelectValue placeholder="Selecionar localidade" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-primary/5 shadow-premium bg-white">
              {STATES.map((s) => (
                <SelectItem key={s.code} value={s.code} className="text-xs font-bold uppercase">{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={() => syncAll()} disabled={isSyncingAll} className="h-12 bg-primary hover:bg-primary/90 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium hover:shadow-xl active:scale-95 transition-all px-8 border-none">
            <RefreshCw className={cn("h-4 w-4 mr-2", isSyncingAll && "animate-spin")} />
            {isSyncingAll ? "Sincronizando..." : "Sincronizar APIs"}
          </Button>
        </div>

        {/* Data source transparency Lucid Art */}
        <div className="p-8 rounded-[2rem] bg-gradient-to-br from-indigo-500/5 to-transparent border border-indigo-500/10 flex items-start gap-5 relative overflow-hidden group">
           <div className="w-12 h-12 rounded-[1.2rem] bg-indigo-500 flex items-center justify-center text-white shrink-0 shadow-lg shadow-indigo-500/20 relative z-10">
              <Compass className="h-6 w-6" />
           </div>
           <div className="space-y-1 relative z-10">
              <h4 className="text-sm font-black text-indigo-950 uppercase tracking-tight">De onde vêm estes números?</h4>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed italic max-w-4xl">
                 Estes gráficos mostram dados oficiais do portal do <strong>Governo (IBGE e MEC)</strong>. Use estas informações para entender onde a Educação da sua região precisa melhorar e para comprovar resultados no plano de metas.
              </p>
           </div>
           {lastFetchedAt && (
             <div className="absolute right-8 top-1/2 -translate-y-1/2 hidden lg:flex flex-col items-end opacity-40 group-hover:opacity-100 transition-opacity">
                <span className="text-[10px] font-black uppercase tracking-widest">Última Escala</span>
                <span className="text-xs font-bold text-primary">{format(new Date(lastFetchedAt), "dd/MM/yyyy HH:mm", { locale: ptBR })}</span>
             </div>
           )}
           <Sparkles className="absolute -right-6 -bottom-6 h-32 w-32 text-indigo-500/5 group-hover:rotate-12 transition-transform" />
        </div>

        {/* KPI Cards Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard
            title="Analfabetismo (15+)"
            value={latestAnalfabetismo?.value ?? null}
            unit="%" icon={BookOpen}
            subtitle={latestAnalfabetismo?.period ? `IBGE · ${latestAnalfabetismo.period}` : undefined}
            color="#f43f5e"
          />
          <StatCard
            title="Superior Completo (25+)"
            value={latestInstrucao?.value ?? null}
            unit="%" icon={GraduationCap}
            subtitle={latestInstrucao?.period ? `IBGE · ${latestInstrucao.period}` : undefined}
            color="#10b981"
          />
          <StatCard
            title="Anos de Estudo"
            value={latestAnosEstudo?.value ?? null}
            unit="anos" icon={Globe}
            subtitle={latestAnosEstudo?.period ? `IBGE · ${latestAnosEstudo.period}` : undefined}
            color="#f59e0b"
          />
          <StatCard
            title="IDEB Anos Iniciais"
            value={latestIdebAI?.actual_result ?? null}
            icon={Target}
            subtitle={latestIdebAI ? `Meta: ${latestIdebAI.projected_goal?.toFixed(1) ?? "—"}` : undefined}
            color="#0f172a"
          />
          <StatCard
            title="IDEB Anos Finais"
            value={latestIdebAF?.actual_result ?? null}
            icon={Target}
            subtitle={latestIdebAF ? `Meta: ${latestIdebAF.projected_goal?.toFixed(1) ?? "—"}` : undefined}
            color="#6366f1"
          />
        </div>

        <Tabs defaultValue="panorama" className="w-full space-y-8">
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[1.5rem] border border-primary/5 shadow-soft w-fit overflow-x-auto">
            <TabsList className="bg-transparent h-11 gap-1">
              <TabsTrigger value="panorama" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <LayoutGrid className="h-3.5 w-3.5 mr-2" /> Panorama Global
              </TabsTrigger>
              <TabsTrigger value="ideb-metas" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <Target className="h-3.5 w-3.5 mr-2" /> Metas INEP
              </TabsTrigger>
              <TabsTrigger value="series" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <TrendingUp className="h-3.5 w-3.5 mr-2" /> Séries Históricas
              </TabsTrigger>
              <TabsTrigger value="compliance" className="rounded-xl data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[10px] font-black uppercase tracking-widest transition-all gap-2">
                <ShieldCheck className="h-3.5 w-3.5" /> Conformidade SIG-C
              </TabsTrigger>
              <TabsTrigger value="ai-hub" className="rounded-xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[10px] font-black uppercase tracking-widest transition-all gap-2">
                <BrainCircuit className="h-3.5 w-3.5" /> Comando Agêntico
              </TabsTrigger>
              <TabsTrigger value="simulador" className="rounded-xl data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[10px] font-black uppercase tracking-widest transition-all gap-2">
                <Calculator className="h-3.5 w-3.5" /> Simulador de Impacto 🤖
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <TabsContent value="panorama" className="mt-0 focus-visible:outline-none space-y-8">
               <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <Card className="lg:col-span-2 border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
                    <CardHeader className="p-8 border-b border-primary/5 bg-primary/[0.02]">
                       <CardTitle className="text-xl font-black tracking-tighter uppercase flex items-center gap-3">
                          <Target className="h-6 w-6 text-primary" /> Histórico de Notas IDEB
                       </CardTitle>
                       <CardDescription className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] mt-1">Acompanhe se as escolas atingiram as notas exigidas pelo MEC</CardDescription>
                    </CardHeader>
                    <CardContent className="p-10">
                      {idebChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={400}>
                          <AreaChart data={idebChartData}>
                            <defs>
                               <linearGradient id="colorAI" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#0f172a" stopOpacity={0.1}/>
                                  <stop offset="95%" stopColor="#0f172a" stopOpacity={0}/>
                               </linearGradient>
                               <linearGradient id="colorAF" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                               </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.03)" />
                            <XAxis dataKey="ano" tick={{ fontSize: 10, fontWeight: 900, fill: '#64748b' }} axisLine={false} tickLine={false} dy={10} />
                            <YAxis domain={[0, 8]} tick={{ fontSize: 10, fontWeight: 900, fill: '#64748b' }} axisLine={false} tickLine={false} dx={-10} />
                            <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(0,0,0,0.1)', strokeWidth: 1 }} />
                            <Legend iconType="circle" wrapperStyle={{ paddingTop: 30, fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em' }} />
                            <Area type="monotone" dataKey="AI - Resultado" stroke="#0f172a" fill="url(#colorAI)" strokeWidth={3} dot={{ r: 4, fill: '#0f172a', strokeWidth: 2 }} />
                            <Area type="monotone" dataKey="AF - Resultado" stroke="#6366f1" fill="url(#colorAF)" strokeWidth={3} dot={{ r: 4, fill: '#6366f1', strokeWidth: 2 }} />
                            <Line type="monotone" dataKey="AI - Meta" stroke="#0f172a" strokeWidth={1} strokeDasharray="6 6" dot={false} opacity={0.3} />
                            <Line type="monotone" dataKey="AF - Meta" stroke="#6366f1" strokeWidth={1} strokeDasharray="6 6" dot={false} opacity={0.3} />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="py-24 text-center space-y-4">
                           <Target className="h-12 w-12 mx-auto text-primary/10" />
                           <p className="font-black text-muted-foreground uppercase tracking-widest text-xs">Sincronização INEP pendente.</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <div className="space-y-8">
                     <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
                        <CardHeader className="p-6 border-b border-primary/5">
                           <CardTitle className="text-xs font-black uppercase tracking-widest">Atingimos a Nota do IDEB?</CardTitle>
                        </CardHeader>
                        <CardContent className="p-8 space-y-6">
                           <div className="flex items-center justify-between p-4 rounded-2xl bg-primary/[0.03] border border-primary/5">
                              <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none">Anos Iniciais</span>
                              <IdebSemaphore actual={latestIdebAI?.actual_result ?? null} projected={latestIdebAI?.projected_goal ?? null} />
                           </div>
                           <div className="flex items-center justify-between p-4 rounded-2xl bg-primary/[0.03] border border-primary/5">
                              <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none">Anos Finais</span>
                              <IdebSemaphore actual={latestIdebAF?.actual_result ?? null} projected={latestIdebAF?.projected_goal ?? null} />
                           </div>
                           <div className="pt-4 border-t border-primary/5 text-center">
                              <p className="text-[9px] font-black text-primary/40 uppercase tracking-[0.2em] italic">Análise baseada no Censo Escolar {latestIdebAI?.year || "—"}</p>
                           </div>
                        </CardContent>
                     </Card>

                     <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
                        <CardHeader className="p-6 border-b border-primary/5">
                           <CardTitle className="text-xs font-black uppercase tracking-widest">Raio-X da Educação</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-10">
                          {radarData.length >= 3 ? (
                            <ResponsiveContainer width="100%" height={280}>
                              <RadarChart data={radarData}>
                                <PolarGrid stroke="rgba(0,0,0,0.05)" />
                                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 9, fontWeight: 900, fill: "rgba(0,0,0,0.4)" }} />
                                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
                                <Radar name="Escopo Local" dataKey="value" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.15} strokeWidth={3} dot={{ r: 3, fill: '#4f46e5' }} />
                              </RadarChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="py-24 text-center">
                               <BarChart3 className="h-10 w-10 mx-auto text-primary/10" />
                               <p className="font-black text-muted-foreground uppercase tracking-[0.2em] text-[9px] mt-2">Dados Insuficientes</p>
                            </div>
                          )}
                        </CardContent>
                     </Card>
                  </div>
               </div>
            </TabsContent>

            <TabsContent value="ideb-metas" className="mt-0 focus-visible:outline-none">
              <IdebGoalsTab />
            </TabsContent>

            <TabsContent value="series" className="mt-0 focus-visible:outline-none space-y-8">
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <AreaInsightCard color="#f43f5e" title="Pessoas sem Alfabetização (15+)" data={analfabetismoHistory} icon={BookOpen} unit="%" />
                  <AreaInsightCard color="#10b981" title="Adultos com Faculdade (Superior 25+)" data={instrucaoHistory} icon={GraduationCap} unit="%" />
               </div>
               <AreaInsightCard color="#f59e0b" title="Tempo Médio na Escola (Anos de Estudo)" data={anosEstudoHistory} icon={Globe} unit=" anos" isFull />

               <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
                  <CardHeader className="p-8 border-b border-primary/5 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-primary/[0.02]">
                    <div>
                       <CardTitle className="text-xl font-black tracking-tighter uppercase flex items-center gap-3">
                          <Database className="h-6 w-6 text-primary" /> Todos os Indicadores IBGE
                       </CardTitle>
                       <CardDescription className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] mt-1">Dados puxados diretamente do IBGE</CardDescription>
                    </div>
                    {indicators.length > 0 && (
                      <Button onClick={() => {
                        const h = ["Indicador", "Fonte", "Período", "Valor", "Unidade"];
                        const r = indicators.map(i => [i.indicator_name, i.source, i.period, i.value, i.unit]);
                        exportToCsv(`indicadores_${stateName}`, h, r);
                      }} className="h-10 bg-white border border-primary/10 text-primary rounded-xl font-black text-[10px] uppercase tracking-widest shadow-sm px-6 hover:bg-primary/5 transition-all">
                        <FileDown className="h-3.5 w-3.5 mr-2" /> Baixar Tabela
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="p-0 overflow-x-auto scrollbar-hide">
                    <table className="w-full text-[11px] font-black border-collapse">
                      <thead>
                        <tr className="bg-primary/[0.01] border-b border-primary/5">
                          <th className="text-left p-6 text-muted-foreground uppercase tracking-widest">Indicador</th>
                          <th className="text-left p-6 text-muted-foreground uppercase tracking-widest">Fonte</th>
                          <th className="text-left p-6 text-muted-foreground uppercase tracking-widest">Ano</th>
                          <th className="text-right p-6 text-muted-foreground uppercase tracking-widest">Valor</th>
                          <th className="text-left p-6 text-muted-foreground uppercase tracking-widest">Escala</th>
                        </tr>
                      </thead>
                      <tbody>
                        {indicators.slice(0, 50).map((ind, idx) => (
                          <tr key={ind.id} className={cn("border-b border-primary/5 hover:bg-primary/[0.04] transition-all", idx % 2 === 0 ? "bg-white/30" : "bg-transparent")}>
                            <td className="p-6 font-black text-foreground uppercase tracking-tight">{ind.indicator_name}</td>
                            <td className="p-6">
                               <Badge variant="outline" className="text-[9px] font-black uppercase tracking-widest border-primary/5 bg-white/50 text-primary/60">{ind.source}</Badge>
                            </td>
                            <td className="p-6 text-muted-foreground font-bold italic">{ind.period}</td>
                            <td className="p-6 text-right font-black text-xs text-indigo-950">
                               {ind.value !== null ? ind.value.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : "—"}
                            </td>
                            <td className="p-6 text-muted-foreground/60 uppercase tracking-widest text-[9px]">{ind.unit || "N/A"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </CardContent>
               </Card>
            </TabsContent>
            <TabsContent value="compliance" className="focus-visible:outline-none animate-in fade-in slide-in-from-bottom-2 duration-500">
               <ComplianceAnalytics />
            </TabsContent>
            <TabsContent value="ai-hub" className="focus-visible:outline-none animate-in fade-in slide-in-from-bottom-2 duration-500">
               <StrategicCommandCenter />
            </TabsContent>
            <TabsContent value="simulador" className="focus-visible:outline-none animate-in fade-in slide-in-from-bottom-2 duration-500">
               <IdebImpactSimulator />
            </TabsContent>
          </div>
        </Tabs>

        {/* Cognitive Footer Insight Lucid Art */}
        <div className="p-10 rounded-[3rem] bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent border border-primary/10 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden group shadow-inner mt-12">
           <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform">
              <Zap className="h-10 w-10 animate-sparkle" />
           </div>
           <div className="space-y-1 relative z-10 text-center md:text-left">
              <h3 className="text-xl font-black text-foreground tracking-tighter uppercase leading-none mb-2">Educação Baseada em Dados</h3>
              <p className="text-sm text-muted-foreground font-medium max-w-4xl leading-relaxed italic">
                 Acompanhar esses dados ao longo dos anos é a melhor forma de saber se o município está no caminho certo. Quando você acessa painéis oficiais como o IBGE e INEP, a sua gestão ganha <strong>força e credibilidade</strong> para pleitear mais recursos e investir onde realmente importa.
              </p>
           </div>
           <Sparkles className="absolute -right-12 -top-12 h-64 w-64 text-primary/5 group-hover:rotate-45 transition-transform duration-1000" />
        </div>
      </div>
    </PageTransition>
  );
}

function AreaInsightCard({ color, title, data, icon: Icon, unit, isFull = false }: any) {
  return (
    <Card className={cn("border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden group", isFull ? "lg:col-span-1" : "")}>
      <CardHeader className="p-8 border-b border-primary/5 bg-primary/[0.01]">
         <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-3">
            <Icon className="h-5 w-5" style={{ color }} /> {title}
         </CardTitle>
      </CardHeader>
      <CardContent className="p-8">
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={data}>
              <defs>
                 <linearGradient id={`grad-${title}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={color} stopOpacity={0.1}/>
                    <stop offset="95%" stopColor={color} stopOpacity={0}/>
                 </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.03)" />
              <XAxis dataKey="periodo" tick={{ fontSize: 9, fontWeight: 900, fill: 'rgba(0,0,0,0.3)' }} axisLine={false} tickLine={false} dy={10} />
              <YAxis tick={{ fontSize: 9, fontWeight: 900, fill: 'rgba(0,0,0,0.3)' }} axisLine={false} tickLine={false} dx={-10} unit={unit} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="valor" name={title} stroke={color} fill={`url(#grad-${title})`} strokeWidth={3} dot={{ r: 3, fill: color }} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="py-12 text-center text-muted-foreground text-[10px] uppercase font-black tracking-widest opacity-20">Analítico Indisponível</div>
        )}
      </CardContent>
    </Card>
  );
}
