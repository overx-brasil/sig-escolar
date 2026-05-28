import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
   Leaf, Heart, Globe, BarChart3, TrendingUp, Sparkles,
   Database, LayoutDashboard, Zap, TreePine,
   Droplets, Wind, Sun, ShieldCheck, ArrowRight, Scale,
   FileCheck, Hash, ExternalLink,
   CheckCircle2, Clock, XCircle, BookOpen, Briefcase, Activity, Bell } from "lucide-react";
import { GammaAIButton } from "@/components/ui/GammaAIButton";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageTransition } from "@/components/ui/page-transition";
import { useAuth } from "@/contexts/AuthContext";
import { isMasterRole } from "@/lib/roleHelpers";
import { MOCK_ESG_METRICS as MOCK_SUSTAINABILITY_METRICS, MOCK_SUSTAINABILITY_GOALS, MOCK_SCHOOLS } from "@/lib/mockData";
import { MetricKPICard } from "@/components/dashboard/MetricKPICard";
import { sicarService } from "@/services/gov/sicarService";
import { carbonRegistryService, type CreditStatus } from "@/services/gov/carbonRegistryService";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
// Separação técnica GHG vs ODS (EAP WBS Corrigido v2)
import { GHGInventory } from "@/components/esg/GHGInventory";
import { ODSAlignment } from "@/components/esg/ODSAlignment";
import { MRVExportDialog } from "@/components/esg/MRVExportDialog";
import { ESGAuditTrail } from "@/components/esg/ESGAuditTrail";
import { NotificationSettings } from "@/components/notifications/NotificationSettings";
import { ESGCertificationCriteria } from "@/components/esg/ESGCertificationCriteria";
import ESGDashboardTab from "@/components/esg/ESGDashboardTab";

const currentYear = new Date().getFullYear();

const _STATUS_CONFIG: Record<CreditStatus, { label: string; color: string; icon: typeof CheckCircle2 }> = {
   GENERATED: { label: "Gerado", color: "bg-slate-500/10 text-slate-600", icon: Hash },
   PENDING_VERIFICATION: { label: "Auditoria Pendente", color: "bg-amber-500/10 text-amber-600", icon: Clock },
   VERIFIED: { label: "Verificado", color: "bg-emerald-500/10 text-emerald-600", icon: CheckCircle2 },
   RETIRED: { label: "Aposentado", color: "bg-indigo-500/10 text-indigo-600", icon: FileCheck },
   CANCELLED: { label: "Cancelado", color: "bg-rose-500/10 text-rose-600", icon: XCircle },
};

export default function ESGPage() {
   const { profile } = useAuth();
   const isMaster = isMasterRole(profile?.role);
   const [selectedSchoolId, setSelectedSchoolId] = useState<string>(profile?.school_id || "all");
   const [selectedYear, setSelectedYear] = useState<number>(currentYear);

   const schoolId = isMaster ? selectedSchoolId : profile?.school_id;

   const { data: esgMetrics } = useQuery({
      queryKey: ["sustainability-metrics", schoolId, selectedYear],
      queryFn: async () => {
         // Direct mock fallback for development - tables not yet migrated
         const metrics = MOCK_SUSTAINABILITY_METRICS.filter(m =>
            (schoolId === "all" || m.school_id === schoolId) && m.academic_year === selectedYear
         );
         return metrics;
      },
   });

   const { data: odsGoals } = useQuery({
      queryKey: ["sustainability-goals", schoolId, selectedYear],
      queryFn: async () => {
         return MOCK_SUSTAINABILITY_GOALS.filter(g =>
            (schoolId === "all" || g.school_id === schoolId) && g.academic_year === selectedYear
         );
      },
   });

   const { data: schools } = useQuery({
      queryKey: ["schools-list-esg"],
      queryFn: async () => {
         const { data, error } = await supabase.from("schools").select("id, name");
         if (error && (!data || data.length === 0)) {
            return MOCK_SCHOOLS
               .filter(s => isMaster || s.id === schoolId)
               .map(s => ({ id: s.id, name: s.name }));
         }
         return data ?? [];
      },
   });

   const { data: carbonData } = useQuery({
      queryKey: ["carbon-metrics", schoolId],
      queryFn: () => sicarService.getMockSicarData("06079243000143"),
   });

   const { data: mrvRecords } = useQuery({
      queryKey: ["mrv-records-all", schoolId, selectedYear],
      queryFn: async () => {
         let query = supabase.from("mrv_records").select("*").eq("academic_year", selectedYear);
         if (schoolId !== "all") {
            query = query.eq("school_id", schoolId);
         }
         const { data } = await query;
         return data || [];
      },
   });

   const { data: offsets } = useQuery({
      queryKey: ["carbon-offsets-all", schoolId, selectedYear],
      queryFn: async () => {
         let query = supabase.from("carbon_offsets").select("*").eq("academic_year", selectedYear);
         if (schoolId !== "all") {
            query = query.eq("school_id", schoolId);
         }
         const { data } = await query;
         return data || [];
      },
   });

   const latestMetric = esgMetrics?.[0] as any;
   const carbonMetrics = useMemo(() => {
      if (!carbonData) return { credits: 0, valueBRL: 0 };
      const factor = schoolId === "all" ? 1 : 0.05;
      return sicarService.calculateCarbonPotential(carbonData.areaPreservada * factor);
   }, [carbonData, schoolId]);

   // International Standards Info
   const registryStats = carbonRegistryService.getPortfolioStats();

   return (
      <PageTransition>
         <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">

            {/* White-First ESG Header */}
            <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5 mx-4 md:mx-0">
               <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-primary/5 to-transparent pointer-events-none" />

               <div className="w-24 h-24 rounded-[2.5rem] bg-emerald-600 flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
                  <Leaf className="h-10 w-10 animate-pulse" />
               </div>

               <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
                  <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                     <Badge className="bg-emerald-50 text-emerald-600 border-emerald-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                        Cuidado com o Meio Ambiente
                     </Badge>
                     <span className="h-1 w-1 rounded-full bg-slate-200" />
                     <TooltipProvider>
                        <Tooltip>
                           <TooltipTrigger asChild>
                              <Badge className="bg-indigo-50 text-indigo-600 border-indigo-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2 cursor-pointer">
                                 <TreePine className="h-3 w-3" /> Nosso Ar Puro
                              </Badge>
                           </TooltipTrigger>
                           <TooltipContent className="bg-slate-900 border-none text-[9px] font-black uppercase tracking-widest text-white">
                              Ref: Verra VCS / Gold Standard / SICAR
                           </TooltipContent>
                        </Tooltip>
                     </TooltipProvider>
                  </div>
                  <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                     Cuidando do <span className="text-emerald-600 italic font-black">Futuro da Nossa Cidade</span>
                  </h1>
                  <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic text-balance">
                     Monitoramento de ativos ambientais, registro de créditos de carbono e conformidade com as Metas ODS para Santa Quitéria.
                  </p>
               </div>

               <div className="flex flex-col md:flex-row items-center gap-4 relative z-10">
                  {isMaster && (
                     <div className="flex bg-slate-50 p-1.5 rounded-2xl border border-primary/5 shadow-sm">
                        <Select value={selectedSchoolId} onValueChange={setSelectedSchoolId}>
                           <SelectTrigger className="h-10 border-none bg-transparent hover:bg-white focus:ring-0 text-[10px] font-black uppercase tracking-widest px-4 text-slate-600 min-w-[200px]">
                              <SelectValue placeholder="Escolha a Escola" />
                           </SelectTrigger>
                           <SelectContent className="bg-white border-primary/5 text-slate-950 rounded-2xl shadow-premium">
                              <SelectItem value="all" className="text-xs font-bold uppercase">Todas as Unidades</SelectItem>
                              {schools?.map(s => <SelectItem key={s.id} value={s.id} className="text-xs font-bold uppercase">{s.name}</SelectItem>)}
                           </SelectContent>
                        </Select>
                     </div>
                  )}
                  <GammaAIButton
                     prompt={`Relatório de Impacto ESG e Sustentabilidade SigEscolar ${selectedYear}. Unidade: ${selectedSchoolId}. Análise de créditos de carbono, economia hídrica e conformidade ODS.`}
                     buttonText="Apresentação ESG"
                     variant="outline"
                     className="text-slate-600 border-slate-200 hover:bg-slate-50 shadow-sm"
                  />
               </div>

               <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-emerald-500/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
            </div>

            {/* Global ESG KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 px-4 md:px-0">
               <MetricKPICard
                  label="Ar Limpo Gerado"
                  value={`${registryStats.totalGenerated} tCO2e`}
                  icon={TreePine}
                  trend={{ value: 12, isPositive: true }}
                  color="emerald"
               />
               <MetricKPICard
                  label="Economia Gerada"
                  value={`R$ ${Number(registryStats.portfolioValueBRL).toLocaleString('pt-BR')}`}
                  icon={Sun}
                  trend={{ value: 5.2, isPositive: true }}
                  color="indigo"
               />
               <MetricKPICard
                  label="Economia de Água"
                  value={`${latestMetric?.water_consumption || 1.2} m³`}
                  icon={Droplets}
                  trend={{ value: 8.5, isPositive: true }}
                  color="amber"
               />
               <MetricKPICard
                  label="Garantia de Ar Puro"
                  value={`${registryStats.balanceAvailable} tCO2e`}
                  icon={ShieldCheck}
                  trend={{ value: 15, isPositive: true }}
                  color="emerald"
               />
            </div>

            <Tabs defaultValue="inventario-ghg" className="w-full space-y-10">
               <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto mx-4 md:mx-0">
                  <TabsList className="bg-transparent h-12 gap-1.5 min-w-max">
                     <TabsTrigger value="inventario-ghg" className="rounded-2xl data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                        <TreePine className="h-4 w-4" /> Inventário de Carbono (GHG)
                     </TabsTrigger>
                     <TabsTrigger value="ods-alinhamento" className="rounded-2xl data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                        <Globe className="h-4 w-4" /> Alinhamento ODS
                     </TabsTrigger>
                     <TabsTrigger value="overview" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                        <BarChart3 className="h-4 w-4" /> Auditoria e Performance
                     </TabsTrigger>
                     <TabsTrigger value="carbon" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                        <Wind className="h-4 w-4" /> Ativos Ambientais (SICAR)
                     </TabsTrigger>
                     <TabsTrigger value="alerts" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                        <Bell className="h-4 w-4" /> Alertas WhatsApp
                     </TabsTrigger>
                     <TabsTrigger value="cert-criteria" className="rounded-2xl data-[state=active]:bg-amber-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                        <ShieldCheck className="h-4 w-4" /> Regulamento Selo
                     </TabsTrigger>
                  </TabsList>
               </div>

               <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700 px-4 md:px-0">

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* TAB: INVENTÁRIO GHG (12 FATORES DE EMISSÃO) */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  <TabsContent value="inventario-ghg" className="space-y-10 focus-visible:ring-0">
                     <GHGInventory schoolId={schoolId || undefined} year={selectedYear} />
                  </TabsContent>

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* TAB: ALINHAMENTO ODS (METAS POLÍTICA PÚBLICA) */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  <TabsContent value="ods-alinhamento" className="space-y-10 focus-visible:ring-0">
                     <ODSAlignment schoolId={schoolId || undefined} year={selectedYear} />
                  </TabsContent>

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* TAB: PERFORMANCE ESG */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  <TabsContent value="overview" className="space-y-10 focus-visible:ring-0">
                     <ESGDashboardTab 
                       mrvRecords={mrvRecords}
                       offsets={offsets}
                       esgScores={esgMetrics}
                       schools={schools}
                     />
                     <ESGAuditTrail />
                  </TabsContent>

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* TAB: METAS ODS */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  <TabsContent value="ods" className="focus-visible:ring-0">
                     <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                        {odsGoals?.map((goal: any, i: number) => (
                           <Card key={i} className="border-none bg-white/70 backdrop-blur-md rounded-[2.5rem] shadow-premium p-8 space-y-6 hover:bg-white transition-all border border-primary/5 relative overflow-hidden group">
                              <div className="absolute top-0 right-0 p-6 opacity-10">
                                 <Globe className="h-12 w-12 text-primary" />
                              </div>
                              <div className="w-14 h-14 rounded-2xl bg-primary/5 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                                 <span className="text-xl font-black">#{goal.ods_number || i + 1}</span>
                              </div>
                              <div className="space-y-2">
                                 <h4 className="text-xs font-black text-slate-950 uppercase tracking-widest truncate">{goal.title}</h4>
                                 <p className="text-[10px] text-muted-foreground font-medium leading-relaxed line-clamp-3 italic">
                                    {goal.description || "Descrição da meta para cumprimento dos Objetivos de Desenvolvimento Sustentável."}
                                 </p>
                              </div>
                              <div className="pt-4 border-t border-primary/5 flex items-center justify-between">
                                 <Badge className={cn("rounded-full px-4 h-6 text-[8px] font-black uppercase tracking-widest border-none",
                                    goal.status === "concluido" ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600")}>
                                    {goal.status || "Em Andamento"}
                                 </Badge>
                              </div>
                           </Card>
                        ))}
                     </div>
                  </TabsContent>

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* TAB: CERTIFICAÇÃO SICAR */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  <TabsContent value="carbon" className="focus-visible:ring-0">
                     <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                        <div className="lg:col-span-8 space-y-8">
                           <Card className="border-none bg-white/70 backdrop-blur-md rounded-[3rem] shadow-premium p-10 border border-primary/5">
                              <div className="flex items-center gap-6 mb-10">
                                 <div className="w-16 h-16 rounded-[1.5rem] bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
                                    <ShieldCheck className="h-8 w-8" />
                                 </div>
                                 <div className="space-y-1">
                                    <h3 className="text-2xl font-black tracking-tighter text-slate-950 uppercase">Certificado de Ativos Ambientais</h3>
                                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest italic">Integração Sicar-Gov.br Ativa</p>
                                 </div>
                              </div>
                              <div className="grid grid-cols-3 gap-8 py-8 border-y border-primary/5">
                                 <div className="space-y-2">
                                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em]">Área Total Georeferenciada</p>
                                    <p className="text-2xl font-black text-slate-950 tracking-tighter">{carbonData?.areaTotal?.toFixed(2)} <span className="text-sm font-bold text-muted-foreground ml-1 uppercase">ha</span></p>
                                 </div>
                                 <div className="space-y-2">
                                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em]">Área Preservada Nativa</p>
                                    <p className="text-2xl font-black text-emerald-600 tracking-tighter">{carbonData?.areaPreservada?.toFixed(2)} <span className="text-sm font-bold text-muted-foreground ml-1 uppercase">ha</span></p>
                                 </div>
                                 <div className="space-y-2">
                                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em]">Reserva Legal</p>
                                    <p className="text-2xl font-black text-primary tracking-tighter">{carbonData?.areaLegal?.toFixed(2)} <span className="text-sm font-bold text-muted-foreground ml-1 uppercase">ha</span></p>
                                 </div>
                              </div>
                              <div className="mt-10 p-8 rounded-[2rem] bg-emerald-50 border border-emerald-100 flex items-center gap-8">
                                 <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-emerald-600 shadow-sm shrink-0">
                                    <Scale className="h-7 w-7" />
                                 </div>
                                 <div className="flex-1 space-y-1">
                                    <p className="text-xs font-black text-emerald-950 uppercase">Potencial de Compensação Automática</p>
                                    <p className="text-[10px] text-emerald-800/60 font-bold leading-relaxed italic">
                                       {carbonMetrics.credits.toFixed(1)} tCO2e estimados — saldo positivo para emissão de créditos baseados na biomassa da Caatinga.
                                    </p>
                                 </div>
                                 <Button variant="ghost" className="h-12 bg-white rounded-xl text-[9px] font-black uppercase tracking-widest text-emerald-600 hover:bg-emerald-50 shadow-premium">Solicitar Auditoria</Button>
                              </div>
                           </Card>
                        </div>

                        <div className="lg:col-span-4 space-y-6">
                           <Card className="border-none bg-slate-900 text-white rounded-[2.5rem] shadow-premium p-8 space-y-8 relative overflow-hidden group">
                              <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-white backdrop-blur-md">
                                 <Zap className="h-7 w-7 text-amber-400" />
                              </div>
                              <div className="space-y-2">
                                 <h4 className="text-lg font-black uppercase tracking-tight">Voucher Energético</h4>
                                 <p className="text-[9px] text-white/40 font-black uppercase tracking-widest leading-relaxed">
                                    Créditos verificados disponíveis para conversão em economia de energia solar.
                                 </p>
                              </div>
                              <div className="text-4xl font-black text-amber-400 tracking-tighter">
                                 R$ {Number(registryStats.portfolioValueBRL).toLocaleString('pt-BR')}
                                 <span className="text-sm font-bold text-white/20 uppercase ml-2 tracking-widest">Saldo</span>
                              </div>
                              <Button className="w-full bg-white text-slate-950 hover:bg-slate-50 border-none rounded-xl h-12 text-[10px] font-black uppercase tracking-widest transition-all shadow-xl">Consolidar Ativos</Button>
                              <Wind className="absolute -right-10 -top-10 h-48 w-48 text-white/[0.03] group-hover:rotate-12 transition-transform duration-700" />
                           </Card>

                           <div className="p-8 rounded-[2.5rem] bg-indigo-50 border border-indigo-100 space-y-4 shadow-sm">
                              <div className="flex items-center gap-3">
                                 <Heart className="h-4 w-4 text-indigo-500" />
                                 <h4 className="text-[10px] font-black text-indigo-950 uppercase tracking-widest">Impacto Social (S)</h4>
                              </div>
                              <p className="text-[11px] text-indigo-800/60 font-bold leading-relaxed italic">
                                 "O monitoramento ESG vincula o desempenho ambiental ao bem-estar da comunidade escolar, criando um círculo virtuoso de governança conforme os ODS da ONU."
                              </p>
                           </div>
                        </div>
                     </div>
                  </TabsContent>

                  <TabsContent value="alerts" className="focus-visible:ring-0">
                     <NotificationSettings />
                  </TabsContent>

                  <TabsContent value="cert-criteria" className="focus-visible:ring-0">
                     <ESGCertificationCriteria />
                  </TabsContent>
               </div>
            </Tabs>

            {/* White-First ESG Footer */}
            <div className="p-12 rounded-[4rem] bg-white border border-primary/10 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-premium mt-4 mx-4 md:mx-0">
               <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-primary/5 to-transparent pointer-events-none" />
               <div className="w-28 h-28 rounded-[2.5rem] bg-emerald-600 flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
                  <Database className="h-12 w-12 animate-pulse" />
               </div>
               <div className="space-y-4 relative z-10 text-center md:text-left">
                  <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Cuidando da Natureza com Responsabilidade</h3>
                  <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                     "O SigEscolar v2.0 consolida Santa Quitéria como referência em governança de dados ambientais. Através da integração com padrões internacionais (Verra VCS, Gold Standard, Plan Vivo), ativos antes invisíveis tornam-se créditos de carbono rastreáveis, gerando valor para a educação do município."
                  </p>
               </div>
               <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
                  <LayoutDashboard className="h-64 w-64 text-emerald-600 group-hover:scale-110 transition-transform duration-1000" />
               </div>
            </div>
         </div>
      </PageTransition>
   );
}
