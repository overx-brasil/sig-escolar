import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { 
  Plus, Target, TrendingUp, TrendingDown, Minus, 
  AlertTriangle, Info, Zap, Sparkles, Filter, 
  ShieldCheck, Activity } from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { EligibilitySummaryCards, EligibilityRulesAccordion, EligibilityCell } from "./EligibilityPanel";
import { cn } from "@/lib/utils";

const EDUCATION_LEVELS: Record<string, string> = {
  anos_iniciais: "Anos Iniciais (1º-5º)",
  anos_finais: "Anos Finais (6º-9º)",
  ensino_medio: "Ensino Médio",
};

type GoalStatus = "superou" | "atingiu" | "proximo" | "abaixo" | "sem_dados";

function getGoalStatus(projected: number | null, actual: number | null): GoalStatus {
  if (!projected || !actual) return "sem_dados";
  const diff = actual - projected;
  if (diff >= 0.3) return "superou";
  if (diff >= 0) return "atingiu";
  if (diff >= -0.3) return "proximo";
  return "abaixo";
}

const STATUS_CONFIG: Record<GoalStatus, { label: string; color: string; icon: any; badgeClass: string; bgClass: string }> = {
  superou: { label: "Superou", color: "#16a34a", icon: TrendingUp, badgeClass: "bg-emerald-500 text-white", bgClass: "bg-emerald-500/5 text-emerald-600" },
  atingiu: { label: "Atingiu", color: "#2563eb", icon: Target, badgeClass: "bg-blue-600 text-white", bgClass: "bg-blue-600/5 text-blue-600" },
  proximo: { label: "Próximo", color: "#ca8a04", icon: Minus, badgeClass: "bg-amber-500 text-white", bgClass: "bg-amber-500/5 text-amber-600" },
  abaixo: { label: "Abaixo", color: "#dc2626", icon: TrendingDown, badgeClass: "bg-rose-500 text-white", bgClass: "bg-rose-500/5 text-rose-600" },
  sem_dados: { label: "Sem dados", color: "#6b7280", icon: AlertTriangle, badgeClass: "bg-slate-400 text-white", bgClass: "bg-slate-100 text-slate-400" },
};

export function IdebGoalsTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [filterLevel, setFilterLevel] = useState("all");

  const [form, setForm] = useState({
    entity_name: "", entity_type: "municipio", inep_code: "",
    education_level: "anos_iniciais", year: "2023",
    projected_goal: "", actual_result: "", previous_result: "", notes: "",
  });

  const { data: goals, isLoading } = useQuery({
    queryKey: ["ideb_goals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ideb_goals")
        .select("*")
        .order("year", { ascending: false })
        .order("entity_name")
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("ideb_goals").insert({
        entity_name: form.entity_name,
        entity_type: form.entity_type,
        inep_code: form.inep_code || null,
        education_level: form.education_level,
        year: Number(form.year),
        projected_goal: form.projected_goal ? Number(form.projected_goal) : null,
        actual_result: form.actual_result ? Number(form.actual_result) : null,
        previous_result: form.previous_result ? Number(form.previous_result) : null,
        notes: form.notes || null,
        created_by: profile?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Métrica de desempenho homologada!");
      queryClient.invalidateQueries({ queryKey: ["ideb_goals"] });
      setOpen(false);
      setForm({ entity_name: "", entity_type: "municipio", inep_code: "", education_level: "anos_iniciais", year: "2023", projected_goal: "", actual_result: "", previous_result: "", notes: "" });
    },
    onError: () => toast.error("Falha na homologação dos dados"),
  });

  const filtered = (goals ?? []).filter(g =>
    filterLevel === "all" || g.education_level === filterLevel
  );

  const statusCounts = filtered.reduce((acc, g) => {
    const s = getGoalStatus(Number(g.projected_goal), Number(g.actual_result));
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {} as Record<GoalStatus, number>);

  const chartData = filtered
    .filter(g => g.projected_goal && g.actual_result)
    .slice(0, 15)
    .map(g => ({
      name: g.entity_name.length > 18 ? g.entity_name.slice(0, 18) + "…" : g.entity_name,
      meta: Number(g.projected_goal),
      resultado: Number(g.actual_result),
      status: getGoalStatus(Number(g.projected_goal), Number(g.actual_result)),
    }));

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Disclaimer Lucid Art */}
      <div className="p-6 rounded-[2rem] bg-indigo-500/5 border border-indigo-500/10 flex items-start gap-4 relative overflow-hidden group">
         <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-primary shadow-sm border border-primary/5 group-hover:rotate-6 transition-transform">
            <Info className="h-5 w-5" />
         </div>
         <div className="space-y-0.5">
            <h4 className="text-[10px] font-black text-indigo-950 uppercase tracking-widest">Protocolo de Validação Federal</h4>
            <p className="text-[11px] text-muted-foreground font-medium leading-relaxed italic max-w-4xl">
               Os valores exibidos são baseados no espelhamento do <strong>SGP/MEC</strong>. Divergências decimais podem advir do método de arredondamento federado. Em caso de dúvida, consulte o dossiê oficial no <a href="https://www.gov.br/inep" target="_blank" className="font-black text-primary underline">INEP ↗</a>.
            </p>
         </div>
         <Sparkles className="absolute -right-6 -bottom-6 h-32 w-32 text-primary/5 group-hover:rotate-12 transition-transform" />
      </div>

      {/* Summary KPI Cards Lucid Art */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">
        {(["superou", "atingiu", "proximo", "abaixo", "sem_dados"] as GoalStatus[]).map(s => {
          const cfg = STATUS_CONFIG[s];
          const Icon = cfg.icon;
          return (
            <Card key={s} className="border-primary/5 shadow-soft bg-white/70 backdrop-blur-md rounded-[1.5rem] overflow-hidden group hover:scale-[1.03] transition-all">
              <CardContent className="p-6 flex items-center gap-4">
                <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center transition-all group-hover:rotate-6 shadow-sm border border-primary/5", cfg.bgClass)}>
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-2xl font-black text-foreground tracking-tighter leading-none">{statusCounts[s] || 0}</p>
                  <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mt-1">{cfg.label}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <EligibilitySummaryCards goals={filtered.map(g => ({ actual_result: g.actual_result != null ? Number(g.actual_result) : null, education_level: g.education_level }))} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
         {/* Main Content Area */}
         <div className="lg:col-span-8 space-y-8">
            {/* Controls Toolbelt Lucid Art */}
            <div className="flex flex-wrap items-center gap-4 bg-white/40 backdrop-blur-xl p-6 rounded-[2rem] border border-primary/5 shadow-premium">
               <div className="flex-1 min-w-[200px] relative group">
                  <Filter className="absolute left-4 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-primary/40 group-focus-within:text-primary transition-all" />
                  <Select value={filterLevel} onValueChange={setFilterLevel}>
                    <SelectTrigger className="h-12 pl-10 bg-white/60 border-primary/5 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-inner">
                      <SelectValue placeholder="Etapa de Ensino" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-primary/5 shadow-premium">
                      <SelectItem value="all" className="text-xs font-bold uppercase">Todas as Etapas</SelectItem>
                      {Object.entries(EDUCATION_LEVELS).map(([k, v]) => <SelectItem key={k} value={k} className="text-xs font-bold uppercase">{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
               </div>
               
               <Dialog open={open} onOpenChange={setOpen}>
                  <DialogTrigger asChild>
                    <Button className="h-12 px-6 bg-primary hover:bg-primary/90 text-white rounded-xl font-black text-xs uppercase tracking-widest gap-2 shadow-lg shadow-primary/20 transition-all active:scale-95">
                      <Plus className="h-4 w-4" /> Registrar Meta
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-xl bg-white border-none shadow-premium rounded-[2.5rem] p-10">
                    <DialogHeader className="mb-6">
                       <DialogTitle className="text-2xl font-black tracking-tighter uppercase flex items-center gap-3">
                          <Target className="h-6 w-6 text-primary" /> Homologar Meta
                       </DialogTitle>
                       <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Parâmetros de desempenho pactuados</p>
                    </DialogHeader>
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                           <Label className="text-[10px] font-black uppercase tracking-widest ml-1 opacity-40">Entidade Executora</Label>
                           <Input value={form.entity_name} onChange={(e) => setForm({ ...form, entity_name: e.target.value })} placeholder="Ex: Escola Municipal..." className="h-12 bg-muted/20 border-transparent rounded-xl font-bold px-4" />
                        </div>
                        <div className="space-y-2">
                           <Label className="text-[10px] font-black uppercase tracking-widest ml-1 opacity-40">Classificação</Label>
                           <Select value={form.entity_type} onValueChange={(v) => setForm({ ...form, entity_type: v })}>
                             <SelectTrigger className="h-12 bg-muted/20 border-transparent rounded-xl font-bold px-4"><SelectValue /></SelectTrigger>
                             <SelectContent>
                               <SelectItem value="municipio">Município</SelectItem>
                               <SelectItem value="escola">Escola</SelectItem>
                               <SelectItem value="rede">Rede Global</SelectItem>
                             </SelectContent>
                           </Select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                         <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase tracking-widest ml-1 opacity-40">Etapa do Ciclo</Label>
                            <Select value={form.education_level} onValueChange={(v) => setForm({ ...form, education_level: v })}>
                              <SelectTrigger className="h-12 bg-muted/20 border-transparent rounded-xl font-bold px-4"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {Object.entries(EDUCATION_LEVELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                              </SelectContent>
                            </Select>
                         </div>
                         <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase tracking-widest ml-1 opacity-40">Ano de Vigência</Label>
                            <Input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} className="h-12 bg-muted/20 border-transparent rounded-xl font-bold px-4" />
                         </div>
                      </div>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                           <Label className="text-[10px] font-black uppercase tracking-widest ml-1 opacity-40">Meta Projetada</Label>
                           <Input type="number" step="0.1" value={form.projected_goal} onChange={(e) => setForm({ ...form, projected_goal: e.target.value })} placeholder="5.2" className="h-12 bg-primary/5 border-primary/10 text-primary rounded-xl font-black px-4 text-center" />
                        </div>
                        <div className="space-y-2">
                           <Label className="text-[10px] font-black uppercase tracking-widest ml-1 opacity-40">Resultado Real</Label>
                           <Input type="number" step="0.1" value={form.actual_result} onChange={(e) => setForm({ ...form, actual_result: e.target.value })} placeholder="5.5" className="h-12 bg-emerald-500/5 border-emerald-500/10 text-emerald-600 rounded-xl font-black px-4 text-center" />
                        </div>
                        <div className="space-y-2">
                           <Label className="text-[10px] font-black uppercase tracking-widest ml-1 opacity-40">Resultado Anterior</Label>
                           <Input type="number" step="0.1" value={form.previous_result} onChange={(e) => setForm({ ...form, previous_result: e.target.value })} placeholder="4.8" className="h-12 bg-muted/20 border-transparent rounded-xl font-bold px-4 text-center" />
                        </div>
                      </div>
                      <Button onClick={() => createMutation.mutate()} disabled={!form.entity_name || createMutation.isPending} className="w-full h-14 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-primary/10 mt-4 transition-all active:scale-95">
                        {createMutation.isPending ? "Homologando Dados..." : "Efetivar Registro de Meta"}
                      </Button>
                    </div>
                  </DialogContent>
               </Dialog>
            </div>

            {/* Table Lucid Art */}
            <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
               <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-primary/5">
                        <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Entidade Territorial</TableHead>
                        <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02] text-center">Etapa</TableHead>
                        <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02] text-center">Meta</TableHead>
                        <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02] text-center">Real</TableHead>
                        <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02] text-center">Status</TableHead>
                        <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02] text-right">Elegibilidade</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoading ? (
                         <TableRow><TableCell colSpan={6} className="py-24 text-center text-xs font-black text-muted-foreground animate-pulse uppercase tracking-widest">Sincronizando Metas...</TableCell></TableRow>
                      ) : filtered.length === 0 ? (
                         <TableRow>
                            <TableCell colSpan={6} className="py-24 text-center">
                               <div className="flex flex-col items-center gap-4 opacity-20">
                                  <Target className="h-16 w-16" />
                                  <p className="text-xs font-black uppercase tracking-widest">Nenhuma meta pactuada para esta etapa</p>
                               </div>
                            </TableCell>
                         </TableRow>
                      ) : (
                        filtered.map((g) => {
                          const status = getGoalStatus(Number(g.projected_goal), Number(g.actual_result));
                          const cfg = STATUS_CONFIG[status];
                          const Icon = cfg.icon;
                          return (
                            <TableRow key={g.id} className="group border-b border-primary/5 hover:bg-primary/[0.03] transition-all">
                              <TableCell className="p-6">
                                 <div className="flex flex-col">
                                    <span className="text-xs font-black text-foreground uppercase tracking-tight leading-none mb-1">{g.entity_name}</span>
                                    <span className="text-[9px] text-muted-foreground font-black uppercase tracking-widest">Ano Base: {g.year}</span>
                                 </div>
                              </TableCell>
                              <TableCell className="p-6 text-center">
                                 <Badge variant="outline" className="text-[9px] font-black uppercase tracking-tighter h-5 px-3 border-primary/10 text-primary/70">
                                    {EDUCATION_LEVELS[g.education_level] || g.education_level}
                                 </Badge>
                              </TableCell>
                              <TableCell className="p-6 text-center font-mono font-black text-xs text-muted-foreground/60">
                                 {g.projected_goal != null ? Number(g.projected_goal).toFixed(1) : "—"}
                              </TableCell>
                              <TableCell className="p-6 text-center font-mono font-black text-xs text-indigo-950">
                                 {g.actual_result != null ? Number(g.actual_result).toFixed(1) : "—"}
                              </TableCell>
                              <TableCell className="p-6 text-center">
                                <Badge className={cn("rounded-full px-3 h-6 text-[9px] font-black uppercase tracking-widest border-none shadow-sm", cfg.badgeClass)}>
                                  <Icon className="h-3 w-3 mr-1.5" /> {cfg.label}
                                </Badge>
                              </TableCell>
                              <TableCell className="p-6 text-right">
                                <EligibilityCell actualResult={g.actual_result != null ? Number(g.actual_result) : null} educationLevel={g.education_level} />
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
               </div>
            </Card>
         </div>

         {/* Sidebar Area: Chart & Rules */}
         <div className="lg:col-span-4 space-y-8">
            <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden p-8">
               <h3 className="text-sm font-black text-indigo-950 uppercase tracking-widest flex items-center gap-2 mb-8">
                  <TrendingUp className="h-4 w-4 text-primary" /> Curva de Evolução
               </h3>
               {chartData.length > 0 ? (
                  <div className="h-64 mt-4">
                     <ResponsiveContainer width="100%" height="100%">
                       <BarChart data={chartData} barGap={4}>
                         <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--primary)/0.05)" />
                         <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 900, fill: "hsl(var(--muted-foreground))" }} hide />
                         <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 900, fill: "hsl(var(--muted-foreground))" }} />
                         <Tooltip cursor={{ fill: "hsl(var(--primary)/0.03)" }} contentStyle={{ borderRadius: "1rem", border: "none", boxShadow: "0 10px 30px rgba(0,0,0,0.1)", fontSize: "10px", fontWeight: "900" }} />
                         <Bar dataKey="meta" name="Meta" fill="hsl(var(--muted-foreground)/0.2)" radius={[4, 4, 0, 0]} />
                         <Bar dataKey="resultado" name="Real" radius={[4, 4, 0, 0]}>
                           {chartData.map((entry, idx) => (
                             <Cell key={idx} fill={STATUS_CONFIG[entry.status].color} />
                           ))}
                         </Bar>
                       </BarChart>
                     </ResponsiveContainer>
                  </div>
               ) : (
                  <div className="h-64 flex flex-col items-center justify-center opacity-20 text-center space-y-3">
                     <Activity className="h-10 w-10" />
                     <p className="text-[10px] font-black uppercase tracking-widest">Gráfico de desempenho indisponível</p>
                  </div>
               )}
            </Card>

            <EligibilityRulesAccordion />
            
            <div className="p-8 rounded-[2.5rem] bg-indigo-600/5 border border-indigo-600/10 flex flex-col gap-4 text-indigo-950 shadow-sm relative overflow-hidden group">
               <div className="flex items-center gap-3 relative z-10 font-black uppercase tracking-widest text-xs">
                  <ShieldCheck className="h-5 w-5 text-indigo-600" />
                  Conformidade Federal
               </div>
               <p className="text-[10px] font-bold leading-relaxed italic opacity-80 relative z-10">
                  A homologação de metas IDEB no **SigEscolar v2.0** segue rigorosamente os normativos da Portaria MEC nº 234/2025. Dados inseridos manualmente são marcados para auditoria antes da exportação via TransfereGov.
               </p>
               <Zap className="absolute -right-4 -bottom-4 h-24 w-24 text-indigo-600/5 group-hover:scale-110 transition-transform" />
            </div>
         </div>
      </div>
    </div>
  );
}
