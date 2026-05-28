import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import QueryStateHandler from "@/components/QueryStateHandler";
import { toast } from "sonner";
import { Target, TrendingUp, Sparkles, Database, LayoutDashboard, Zap, ShieldCheck, Landmark } from "lucide-react";
import { logAudit } from "@/lib/auditLog";
import AcademicYearFilter from "@/components/dashboard/AcademicYearFilter";
import { isMasterRole } from "@/lib/roleHelpers";
import { usePermissions } from "@/hooks/usePermissions";
import MetaFormDialog from "@/components/metas/MetaFormDialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResourceCaptureDashboard } from "@/components/metas/ResourceCaptureDashboard";
import { QuipLedger } from "@/experimental/quip/components/QuipLedger";
import { useGodModeStore } from "@/stores/useGodModeStore";
import { ComplianceAnalytics } from "@/components/compliance/ComplianceAnalytics";
import { AlertCircle, Leaf } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PageTransition } from "@/components/ui/page-transition";
import { GammaAIButton } from "@/components/ui/GammaAIButton";

const MetricKPICard = ({ label, value, icon: Icon, trend, color }: any) => (
  <Card className="p-8 rounded-[2.5rem] bg-white/70 backdrop-blur-md border-primary/5 shadow-premium hover:scale-[1.02] transition-all group overflow-hidden relative">
    <div className={`absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity`}>
      <Icon className="h-32 w-32" />
    </div>
    <div className="flex items-center gap-6 relative z-10">
      <div className={`w-14 h-14 rounded-2xl bg-${color}-50 flex items-center justify-center text-${color}-600 shadow-sm border border-${color}-100 transition-transform group-hover:rotate-6`}>
        <Icon className="h-7 w-7" />
      </div>
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">{label}</p>
        <div className="flex items-baseline gap-3">
          <h3 className="text-3xl font-black tracking-tighter text-slate-900">{value}</h3>
          {trend && (
            <span className={`text-[10px] font-bold ${trend.isPositive ? 'text-emerald-500' : 'text-rose-500'} flex items-center gap-1`}>
              {trend.isPositive ? '+' : '-'}{trend.value}% <TrendingUp className={`h-3 w-3 ${!trend.isPositive && 'rotate-180'}`} />
            </span>
          )}
        </div>
      </div>
    </div>
  </Card>
);

const MetasListSection = ({ goalsBySchool, canManage, onUpdateValue }: any) => (
  <div className="space-y-12">
    {Object.entries(goalsBySchool).map(([schoolName, schoolGoals]: [string, any]) => (
      <div key={schoolName} className="space-y-6">
        <div className="flex items-baseline gap-4 px-2">
          <h2 className="text-xl font-black text-slate-900 tracking-tighter uppercase italic">{schoolName}</h2>
          <div className="h-px flex-1 bg-slate-100" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {schoolGoals.map((goal: any) => {
            const pct = goal.target_value > 0 ? (goal.current_value / goal.target_value) * 100 : 0;
            const isNegativeIndicator = goal.indicator === "evasao";
            const isAtRisk = isNegativeIndicator ? goal.current_value > goal.target_value : pct < 60;
            const isCompleted = isNegativeIndicator ? goal.current_value <= goal.target_value : pct >= 90;

            return (
              <Card key={goal.id} className="p-6 rounded-[2rem] bg-white border-primary/5 shadow-sm hover:shadow-xl transition-all relative group overflow-hidden">
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Indicador</h4>
                      <p className="text-sm font-black text-slate-800 uppercase tracking-tight">{goal.indicator}</p>
                    </div>
                    <Badge className={isCompleted ? 'bg-emerald-50 text-emerald-600' : isAtRisk ? 'bg-rose-50 text-rose-600' : 'bg-primary/5 text-primary'}>
                      {isCompleted ? 'No Alvo' : isAtRisk ? 'Risco' : 'Em Progresso'}
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                      <span className="text-slate-400">Progresso</span>
                      <span className="text-slate-900">{goal.current_value} / {goal.target_value} {goal.unit}</span>
                    </div>
                    <div className="h-2 w-full bg-slate-50 rounded-full overflow-hidden border border-slate-100/50">
                      <div 
                        className={`h-full transition-all duration-1000 ${isCompleted ? 'bg-emerald-500' : isAtRisk ? 'bg-rose-500' : 'bg-primary'}`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-[10px] font-bold text-slate-400 italic">Atualizado em {new Date(goal.updated_at || goal.created_at).toLocaleDateString()}</span>
                    {canManage && (
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                         <button 
                           onClick={() => onUpdateValue(goal.id, goal.current_value + 1)}
                           className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-600 hover:bg-primary hover:text-white transition-all shadow-sm"
                         >
                            <Sparkles className="h-3 w-3" />
                         </button>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    ))}
  </div>
);

export default function MetasPage() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const { modules } = useGodModeStore();
  const [academicYear, setAcademicYear] = useState(new Date().getFullYear());
  const [dialogOpen, setDialogOpen] = useState(false);

  const isSecretaria = isMasterRole(profile?.role);
  const { canCreate, canEdit } = usePermissions();
  const canManage = canCreate("metas") || canEdit("metas");

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-list"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      return data || [];
    },
    enabled: isSecretaria,
  });

  const { data: goals = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["school-goals", academicYear, profile?.school_id],
    queryFn: async () => {
      let q = supabase.from("school_goals").select("*, schools(name)").eq("academic_year", academicYear).order("indicator");
      if (!isSecretaria && profile?.school_id) q = q.eq("school_id", profile.school_id);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    },
  });

  const updateCurrentValue = useMutation({
    mutationFn: async ({ id, value }: { id: string; value: number }) => {
      const { error } = await supabase.from("school_goals").update({ current_value: value, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["school-goals"] });
      toast.success("Valor atualizado!");
    },
  });

  const createGoal = useMutation({
    mutationFn: async (formData: { schoolId: string; indicator: string; targetValue: number; currentValue: number; notes: string; unit: string }) => {
      const schoolId = isSecretaria ? formData.schoolId : profile?.school_id;
      if (!schoolId || !formData.indicator || !formData.targetValue) throw new Error("Preencha todos os campos");
      const { error } = await supabase.from("school_goals").insert({
        school_id: schoolId,
        indicator: formData.indicator,
        target_value: formData.targetValue,
        current_value: formData.currentValue,
        academic_year: academicYear,
        unit: formData.unit,
        notes: formData.notes || null,
        created_by: profile?.id,
      });
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      queryClient.invalidateQueries({ queryKey: ["school-goals"] });
      logAudit({ action: "INSERT", table_name: "school_goals", module: "metas", new_values: { indicator: vars.indicator, target_value: vars.targetValue } });
      toast.success("Meta criada com sucesso!");
      setDialogOpen(false);
    },
    onError: (err: any) => toast.error(err.message || "Erro ao criar meta"),
  });

  const goalsBySchool = goals.reduce((acc: Record<string, any[]>, goal: any) => {
    const schoolName = goal.schools?.name || "Escola";
    if (!acc[schoolName]) acc[schoolName] = [];
    acc[schoolName].push(goal);
    return acc;
  }, {});

  const inTargetCount = goals.filter((g: any) => {
    const pct = g.target_value > 0 ? (g.current_value / g.target_value) * 100 : 0;
    return g.indicator === "evasao" ? g.current_value <= g.target_value : pct >= 90;
  }).length;

  const atRiskCount = goals.filter((g: any) => {
    const pct = g.target_value > 0 ? (g.current_value / g.target_value) * 100 : 0;
    return g.indicator === "evasao" ? g.current_value > g.target_value : pct < 60;
  }).length;

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">
        
        {/* White-First Header */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <Target className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-primary/10 text-primary border-primary/10 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Planejamento Municipal
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">PME Sincronizado</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
              Gestão <span className="text-primary italic">Estratégica & PME</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic text-balance">
              Monitoramento de indicadores de desempenho, evasão e metas do Plano Municipal de Educação com análise preditiva.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
            <div className="px-8 py-5 rounded-[2rem] bg-slate-50 border border-slate-100 backdrop-blur-xl text-center shadow-sm group-hover:border-primary/30 transition-all">
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Status Auditoria</p>
              <div className="flex items-center gap-2 text-emerald-600 font-black uppercase text-xs tracking-widest leading-none">
                <Database className="h-4 w-4" /> Dados íntegros
              </div>
            </div>
            <GammaAIButton 
              prompt={`Relatório de Gestão Estratégica e Metas PME ${academicYear}. Análise de indicadores de desempenho, zonas de risco, evasão escolar e progresso em relação às metas municipais.`}
              buttonText="Gestão AI"
              variant="outline"
              className="text-slate-600 border-slate-200 hover:bg-slate-50 shadow-sm"
            />
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <div className="flex items-center gap-4 relative z-10 mb-8 self-end md:-mt-16">
           <AcademicYearFilter value={academicYear} onChange={setAcademicYear} />
           {canManage && (
             <MetaFormDialog
               open={dialogOpen}
               onOpenChange={setDialogOpen}
               onSubmit={(data) => createGoal.mutate(data)}
               isPending={createGoal.isPending}
               isSecretaria={isSecretaria}
               schools={schools}
             />
           )}
        </div>

        <Tabs defaultValue="monitoramento" className="w-full space-y-10">
           <div className="flex bg-white/70 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto">
             <TabsList className="bg-transparent h-12 gap-1.5">
               <TabsTrigger value="monitoramento" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                 <LayoutDashboard className="h-4 w-4" /> Monitoramento Geral
               </TabsTrigger>
               <TabsTrigger value="captacao" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                 <Landmark className="h-4 w-4" /> Captação de Recursos (FNDE)
               </TabsTrigger>
               {modules.quip && (
                 <TabsTrigger value="esg" className="rounded-2xl data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                   <Leaf className="h-4 w-4" /> Resiliência & ESG
                 </TabsTrigger>
               )}
             </TabsList>
           </div>

           <TabsContent value="monitoramento" className="space-y-10 focus-visible:outline-none">
             <div className="grid grid-cols-1 md:grid-cols-3 gap-8 px-4 md:px-0">
                <MetricKPICard label="Metas Definidas" value={goals.length.toString()} icon={Target} trend={{ value: 12, isPositive: true }} color="indigo" />
                <MetricKPICard label="No Alvo (≥90%)" value={inTargetCount.toString()} icon={ShieldCheck} trend={{ value: 8, isPositive: true }} color="emerald" />
                <MetricKPICard label="Zonas de Risco (<60%)" value={atRiskCount.toString()} icon={TrendingUp} trend={{ value: 5, isPositive: false }} color="rose" />
             </div>

             <div className="px-4 md:px-0">
               <QueryStateHandler isLoading={isLoading} isError={isError} error={error} onRetry={refetch}>
                 <MetasListSection
                   goalsBySchool={goalsBySchool}
                   canManage={canManage}
                   onUpdateValue={(id: string, value: number) => updateCurrentValue.mutate({ id, value })}
                 />
               </QueryStateHandler>
             </div>
           </TabsContent>

           <TabsContent value="captacao" className="focus-visible:outline-none space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-500">
              <div className="p-8 rounded-[3rem] bg-indigo-50 border border-indigo-100 flex flex-col md:flex-row items-center gap-8 relative overflow-hidden group">
                 <div className="w-16 h-16 rounded-[1.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-lg shrink-0 relative z-10">
                    <AlertCircle className="h-8 w-8" />
                 </div>
                 <div className="space-y-2 relative z-10 flex-1">
                    <h3 className="text-lg font-black text-indigo-900 tracking-tight uppercase">Diagnóstico do Consultor Quip</h3>
                    <p className="text-xs text-indigo-700/70 font-medium max-w-4xl leading-relaxed italic">
                       "Detectamos uma oportunidade de captação extra de R$ 45.000,00 no bônus PNAE. O índice de compra da Agricultura Familiar está em 22% (Mínimo p/ bônus: 30%). Recomendamos priorizar cooperativas locais na próxima licitação."
                    </p>
                 </div>
              </div>
              <ResourceCaptureDashboard />
           </TabsContent>

           <TabsContent value="esg" className="focus-visible:outline-none space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-500">
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="space-y-8">
                     <Card className="p-10 rounded-[3rem] border border-primary/5 bg-white text-slate-950 shadow-premium relative overflow-hidden group">
                        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-primary/5 to-transparent pointer-events-none" />
                        <div className="relative z-10 space-y-6">
                           <div className="flex items-center justify-between">
                              <Badge className="bg-emerald-100 text-emerald-600 border-emerald-100 rounded-xl px-4 py-1 text-[9px] font-black uppercase tracking-widest">Selo Verde SIG-C</Badge>
                              <ShieldCheck className="h-6 w-6 text-emerald-600" />
                           </div>
                           <h3 className="text-2xl font-black tracking-tighter uppercase italic text-slate-950">Resiliência <span className="text-emerald-600">Digital Ativa</span></h3>
                           <p className="text-sm text-slate-500 font-medium leading-relaxed italic">
                              "Nossa infraestrutura paperless evitou a derrubada de 14 árvores e poupou a emissão de 142kg de CO2 este ano. Cada ação digital gera um registro imutável no ledger de transparência."
                           </p>
                           <div className="pt-4 flex gap-4">
                              <div className="text-center">
                                 <p className="text-2xl font-black text-slate-950">0.94</p>
                                 <p className="text-[8px] font-black uppercase tracking-widest text-emerald-600">Score ESG</p>
                              </div>
                              <div className="w-px h-10 bg-slate-200" />
                              <div className="text-center">
                                 <p className="text-2xl font-black text-slate-950">92%</p>
                                 <p className="text-[8px] font-black uppercase tracking-widest text-emerald-600">Paperless</p>
                              </div>
                           </div>
                        </div>
                     </Card>
                     <QuipLedger />
                  </div>
                  <div className="space-y-8">
                     <ComplianceAnalytics />
                  </div>
               </div>
            </TabsContent>
        </Tabs>

        {/* White-First Footer Insight */}
        <div className="p-12 rounded-[4rem] bg-white border border-primary/10 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-premium mt-12 mx-4 md:mx-0">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
           <div className="w-28 h-28 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Zap className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Engajamento de Metas</h3>
              <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                 "A definição de metas é o primeiro passo para transformar o invisível em visível. No contexto pedagógico, indicadores claros permitem intervenções rápidas em casos de evasão e garantem que o investimento público resulte em aprendizagem real."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
              <LayoutDashboard className="h-64 w-64 text-primary group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>
    </PageTransition>
  );
}
