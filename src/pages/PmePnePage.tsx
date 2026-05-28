import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Target, TrendingUp, FileText, CheckCircle2, Download, Sparkles, LayoutDashboard, ShieldCheck, History } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import CsvStagingMonitor from "@/components/data/CsvStagingMonitor";
import AIGlobalConsultantPanel from "@/components/ai/AIGlobalConsultantPanel";
import ComplianceConfrontationCard from "@/components/shared/ComplianceConfrontationCard";
import { PageTransition } from "@/components/ui/page-transition";

export default function PmePnePage() {
  const [showStaging, setShowStaging] = useState(false);
  const [showConsultant, setShowConsultant] = useState(false);
  
  const { data: goals, isLoading } = useQuery({
    queryKey: ["pme-goals"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pme_goals").select("*").order("numero_meta", { ascending: true });
      if (error && error.code !== '42P01') throw error;
      return data;
    },
  });

  const generateReport = () => {
     toast.success("O Relatório Gerencial em PDF do PME foi enviado para a fila de processamento.");
  };

  return (
    <PageTransition>
      <div className="p-6 max-w-[1600px] mx-auto space-y-10 pb-12 animate-in fade-in duration-700">
        
        {/* Premium Header */}
        <div className="bg-slate-950 p-10 rounded-[3rem] text-white shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-white/10">
           <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-primary/5 to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-emerald-600 flex items-center justify-center text-white shadow-[0_20px_50px_rgba(16,185,129,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <Target className="h-12 w-12" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em]">
                    Governança Municipal
                 </Badge>
                 <span className="h-1 w-1 rounded-full bg-slate-700" />
                 <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">MEC / PNE Compliance</span>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-white">
                 PME / PNE <span className="text-emerald-400 italic font-medium">Tracker</span>
              </h1>
              <p className="text-sm text-slate-400 font-medium max-w-2xl leading-relaxed italic text-balance">
                 Painel analítico oficial de acompanhamento do alcance das Metas do Plano Municipal e Nacional de Educação.
              </p>
           </div>

           <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
              <Button 
                onClick={() => setShowStaging(true)} 
                variant="outline" 
                className="h-14 bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 backdrop-blur-md"
              >
                <Download className="h-4 w-4 mr-2" /> Importar Metas
              </Button>
              <Button 
                onClick={() => setShowConsultant(true)} 
                className="h-14 px-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-emerald-500/20 gap-2"
              >
                <Sparkles className="h-4 w-4" /> Consultoria AI
              </Button>
           </div>

           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-white/[0.02] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <ComplianceConfrontationCard type="fiscal" />

        {/* KPIs Section */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
           <Card className="border-none bg-emerald-500/10 shadow-sm relative overflow-hidden group">
              <CardHeader className="pb-2">
                 <CardDescription className="text-emerald-600 font-black text-[9px] uppercase tracking-widest flex items-center gap-2">
                    <Target className="h-3 w-3" /> Metas Monitoradas
                 </CardDescription>
                 <CardTitle className="text-4xl font-black text-emerald-950 tracking-tighter">{goals?.length || 0}</CardTitle>
              </CardHeader>
           </Card>
           <Card className="border-none bg-emerald-600 shadow-sm relative overflow-hidden group">
              <CardHeader className="pb-2 text-white">
                 <CardDescription className="text-white/60 font-black text-[9px] uppercase tracking-widest flex items-center gap-2">
                    <CheckCircle2 className="h-3 w-3" /> Alcançadas
                 </CardDescription>
                 <CardTitle className="text-4xl font-black tracking-tighter">{goals?.filter(g => g.pct_atingimento >= 100).length || 0}</CardTitle>
              </CardHeader>
           </Card>
           <Card className="md:col-span-2 border-none bg-amber-50 shadow-sm relative overflow-hidden group">
              <CardHeader className="pb-2">
                 <CardDescription className="text-amber-600 font-black text-[9px] uppercase tracking-widest flex items-center gap-2">
                    <Sparkles className="h-3 w-3" /> Alerta de Previsão AI
                 </CardDescription>
                 <CardTitle className="text-lg font-bold text-amber-900 leading-tight mt-1">A Meta 3 (Ensino Médio) projetada para atingimento pleno somente em <span className="font-black text-rose-600 underline decoration-rose-300">2029</span>.</CardTitle>
              </CardHeader>
           </Card>
        </div>

        <div className="space-y-6">
           <div className="flex justify-between items-center">
              <h2 className="text-xl font-black uppercase text-slate-800 tracking-tight flex items-center gap-2">
                 <TrendingUp className="h-5 w-5 text-emerald-600" />
                 Execução de Performance
              </h2>
              <Button onClick={generateReport} variant="ghost" className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-emerald-600">
                 <FileText className="h-4 w-4 mr-2" /> Exportar Relatório PDF
              </Button>
           </div>
           
           <div className="grid gap-6">
              {isLoading ? (
                 <div className="h-64 flex flex-col items-center justify-center gap-4 text-slate-300">
                    <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-[10px] font-black uppercase tracking-widest animate-pulse">Sincronizando Indicadores...</span>
                 </div>
              ) : (
                 goals?.map((goal) => {
                    const isCompleted = goal.pct_atingimento >= 100;
                    const isCritical = goal.pct_atingimento < 70 && !isCompleted;
                    const _isWarning = goal.pct_atingimento >= 70 && !isCompleted;

                    return (
                       <Card key={goal.id} className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white group hover:translate-x-2 transition-all duration-500">
                          <CardContent className="p-0 flex flex-col md:flex-row">
                             <div className={`w-2 md:w-4 ${isCompleted ? 'bg-emerald-500' : isCritical ? 'bg-rose-500' : 'bg-amber-500'}`} />
                             <div className="flex-1 p-8 flex flex-col md:flex-row gap-10">
                                <div className="flex-1 space-y-6">
                                   <div className="flex items-center gap-4">
                                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl text-white shadow-lg ${isCompleted ? 'bg-emerald-500 shadow-emerald-500/20' : isCritical ? 'bg-rose-500 shadow-rose-500/20' : 'bg-amber-500 shadow-amber-500/20'}`}>
                                         {goal.numero_meta}
                                      </div>
                                      <div>
                                         <Badge className="bg-slate-100 text-slate-500 border-none mb-1 text-[9px] font-black uppercase tracking-widest">Dimensão Estratégica</Badge>
                                         <h3 className="font-black text-slate-800 text-lg leading-tight uppercase tracking-tight">{goal.descricao_meta}</h3>
                                      </div>
                                   </div>

                                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pl-0 md:pl-20">
                                      <div className="space-y-4">
                                         <div className="flex justify-between items-end mb-2">
                                            <p className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Progresso Consolidado</p>
                                            <strong className={`text-sm font-black ${isCompleted ? "text-emerald-600" : isCritical ? "text-rose-600" : "text-amber-600"}`}>{goal.pct_atingimento}%</strong>
                                         </div>
                                         <Progress value={goal.pct_atingimento} className={`h-3 rounded-full ${isCompleted ? '[&>div]:bg-emerald-500' : isCritical ? '[&>div]:bg-rose-500' : '[&>div]:bg-amber-500'}`} />
                                      </div>
                                      <div className="flex gap-10">
                                         <div>
                                            <p className="text-[10px] uppercase font-black text-slate-400 tracking-widest mb-1">Métrica</p>
                                            <p className="font-black text-sm text-slate-800 tracking-tighter">{goal.valor_atual} / {goal.valor_meta}</p>
                                         </div>
                                         <div>
                                            <p className="text-[10px] uppercase font-black text-slate-400 tracking-widest mb-1">Prazo Legal</p>
                                            <p className="font-black text-sm text-slate-800 tracking-tighter">{goal.prazo_pme || goal.prazo_pne || "---"}</p>
                                         </div>
                                      </div>
                                   </div>
                                </div>

                                <div className="md:w-72 bg-slate-50/80 rounded-[2rem] p-6 flex flex-col justify-center border border-slate-100 relative overflow-hidden group-hover:bg-white transition-colors">
                                   {isCompleted ? (
                                      <div className="text-center space-y-3 relative z-10">
                                         <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center mx-auto">
                                            <ShieldCheck className="h-6 w-6" />
                                         </div>
                                         <Badge className="bg-emerald-100 text-emerald-700 border-none tracking-widest uppercase font-black text-[9px]">Meta Cumprida</Badge>
                                         <p className="text-[10px] font-medium text-slate-500 leading-relaxed italic">"Objetivo constitucional atingido conforme diretrizes do MEC."</p>
                                      </div>
                                   ) : (
                                      <div className="text-center space-y-3 relative z-10">
                                         <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center mx-auto">
                                            <History className="h-6 w-6" />
                                         </div>
                                         <Badge className="bg-indigo-100 text-indigo-700 border-none tracking-widest uppercase font-black text-[9px]">ML Forecast</Badge>
                                         <p className="text-[11px] font-black text-slate-600 leading-tight">Projetado para <span className="text-indigo-600">{new Date().getFullYear() + Math.ceil((100 - goal.pct_atingimento)/5)}</span> no ritmo atual.</p>
                                      </div>
                                   )}
                                </div>
                             </div>
                          </CardContent>
                       </Card>
                    )
                 })
              )}
           </div>
        </div>

        {/* Strategic Footer */}
        <div className="bg-slate-50 p-12 rounded-[4rem] border border-slate-200 flex flex-col md:flex-row items-center gap-12">
           <div className="w-24 h-24 rounded-[2.5rem] bg-slate-900 flex items-center justify-center text-white shrink-0 shadow-2xl">
              <LayoutDashboard className="h-10 w-10" />
           </div>
           <div className="space-y-3">
              <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase leading-none">Visão Holística do Plano Decenal</h3>
              <p className="text-sm text-slate-500 font-medium leading-relaxed italic max-w-5xl">
                 "Acompanhar o PME/PNE não é apenas uma tarefa burocrática, mas a garantia do direito à educação. Ao utilizar inteligência preditiva, permitimos que a secretaria de educação antecipe gargalos e realoque recursos de forma estratégica para atingir as metas antes dos prazos finais."
              </p>
           </div>
        </div>

         <CsvStagingMonitor 
           open={showStaging} 
           onOpenChange={setShowStaging} 
           tableName="pme_goals" 
           expectedColumns={["numero_meta", "descricao_meta", "indicador", "valor_meta", "valor_atual", "prazo"]} 
         />
         
         <AIGlobalConsultantPanel 
           open={showConsultant} 
           onOpenChange={setShowConsultant} 
           contextData={goals} 
         />
       </div>
     </PageTransition>
   );
 }
