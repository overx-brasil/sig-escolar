import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Zap, ShieldCheck, Loader2, Sparkles, ArrowRight, BrainCircuit, Globe, Key } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { aiOrchestrator, type AgentTask } from "@/services/ai/AIAgentOrchestrator";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataExchangeHub } from "@/components/compliance/DataExchangeHub";
import { IntegrationStatusHub } from "@/components/compliance/IntegrationStatusHub";

export function StrategicCommandCenter() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [tasks, setTasks] = useState<AgentTask[]>([]);
  const [result, setResult] = useState<any>(null);
  const [predictiveResult, setPredictiveResult] = useState<any>(null);
  const [isPredictiveLoading, setIsPredictiveLoading] = useState(false);

  const startPredictive = async () => {
    setIsPredictiveLoading(true);
    try {
      const res = await aiOrchestrator.runPredictiveDropout();
      setPredictiveResult(res);
    } catch (e) {
      console.error('Predictive analysis failed', e);
    }
    setIsPredictiveLoading(false);
  };

  const startAnalysis = async () => {
    setIsAnalyzing(true);
    setResult(null);
    setProgress(0);
    
    // Dynamically plan tasks using PentagI orchestrator
    const initialTasks: AgentTask[] = aiOrchestrator.planTasks("Análise de conformidade global");
    setTasks(initialTasks);

    // Sequential simulation of "Agentic Thinking"
    for (let i = 0; i < initialTasks.length; i++) {
      setTasks(prev => prev.map((t, idx) => idx === i ? { ...t, status: "running" } : t));
      await new Promise(r => setTimeout(r, 1500));
      setTasks(prev => prev.map((t, idx) => idx === i ? { ...t, status: "completed" } : t));
      setProgress(((i + 1) / initialTasks.length) * 100);
    }

    const holisticResult = await aiOrchestrator.executeHolisticQuery("Análise de conformidade global");
    setResult(holisticResult);
    setIsAnalyzing(false);
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-1000">
      <Card className="rounded-[3.5rem] border-primary/10 bg-slate-950 text-white shadow-2xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/10 via-primary/5 to-transparent pointer-events-none" />
        
        <CardHeader className="relative z-10 p-10 pb-4">
          <div className="flex items-center justify-between mb-4">
             <Badge className="bg-indigo-500/20 text-indigo-400 border-indigo-500/20 rounded-full px-4 py-1 text-[10px] font-black uppercase tracking-[0.2em] backdrop-blur-md gap-2">
                <BrainCircuit className="h-3 w-3" /> Core de Inteligência Agêntica
             </Badge>
             <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-widest text-white/40">PentagI Framework Active</span>
             </div>
          </div>
          <CardTitle className="text-4xl font-black tracking-tighter uppercase mb-2">
             Strategic <span className="text-indigo-400 italic font-medium">Command Center</span>
          </CardTitle>
          <CardDescription className="text-white/40 font-medium italic max-w-2xl leading-relaxed">
             Orquestração holística de dados educacionais, logísticos e financeiros para tomada de decisão autônoma e conformidade federativa.
          </CardDescription>
        </CardHeader>

        <CardContent className="relative z-10 p-10 pt-4">
          <Tabs defaultValue="ia" className="w-full space-y-10">
             <div className="flex bg-white/5 backdrop-blur-md p-1.5 rounded-[2rem] border border-white/5 w-full md:w-fit overflow-x-auto">
                <TabsList className="bg-transparent h-12 gap-1.5">
                   <TabsTrigger value="ia" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                      <Zap className="h-4 w-4" /> Análise Agêntica
                   </TabsTrigger>
                   <TabsTrigger value="pontes" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                      <Globe className="h-4 w-4" /> Transmissão Federativa
                   </TabsTrigger>
                   <TabsTrigger value="ativacao" className="rounded-2xl data-[state=active]:bg-rose-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                      <Key className="h-4 w-4" /> Status de Ativação
                   </TabsTrigger>
                    <TabsTrigger value="previsao" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                      <Zap className="h-4 w-4" /> Previsão de Evasão
                    </TabsTrigger>
                </TabsList>
             </div>

             <TabsContent value="ia" className="mt-0 focus-visible:outline-none">
                {!isAnalyzing && !result && (
                  <div className="py-20 flex flex-col items-center justify-center text-center gap-8 animate-in fade-in duration-700">
                     <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-indigo-600 shadow-2xl group-hover:scale-110 transition-transform duration-500">
                        <Zap className="h-10 w-10 animate-pulse" />
                     </div>
                     <div className="space-y-4">
                        <h3 className="text-2xl font-black uppercase tracking-tight">Pronto para Diagnóstico</h3>
                        <p className="text-sm text-white/40 max-w-md mx-auto italic font-medium">A IA irá varrer os 62 módulos de páginas e bancos de dados para identificar falhas de conformidade e oportunidades de captação.</p>
                     </div>
                     <Button onClick={startAnalysis} className="h-14 px-12 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase tracking-widest shadow-lg group-hover:shadow-indigo-500/20 transition-all gap-3 overflow-hidden relative active:scale-95">
                        Iniciar Varredura Holística <ArrowRight className="h-4 w-4" />
                        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20 animate-slide-right" />
                     </Button>
                  </div>
                )}

                <AnimatePresence>
                  {isAnalyzing && (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-10 py-10"
                    >
                       <div className="space-y-4">
                          <div className="flex justify-between items-end">
                             <div className="flex items-center gap-3">
                                <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
                                <span className="text-sm font-black uppercase tracking-widest text-indigo-400 italic">Agente em Campo: Varrendo Módulos...</span>
                             </div>
                             <span className="text-xs font-black text-white/40 italic">{Math.round(progress)}%</span>
                          </div>
                          <Progress value={progress} className="h-1.5 bg-white/5 border-0 rounded-full overflow-hidden">
                             <div className="h-full bg-indigo-400 animate-pulse" />
                          </Progress>
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          {tasks.map((task) => (
                            <div key={task.id} className={cn(
                              "p-6 rounded-[2.5rem] border transition-all duration-500 min-h-[100px] flex flex-col justify-center gap-1.5",
                              task.status === "completed" ? "bg-emerald-500/10 border-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.05)]" : 
                              task.status === "running" ? "bg-indigo-500/20 border-indigo-500/40 animate-pulse" : 
                              "bg-white/5 border-white/10 opacity-40 grayscale"
                            )}>
                               <p className="text-[8px] font-black uppercase tracking-[0.2em] text-white/40">{task.module}</p>
                               <p className="text-sm font-black uppercase tracking-tight">{task.action}</p>
                               {task.status === "completed" && <Badge className="mt-4 bg-emerald-500/20 text-emerald-400 border-none text-[8px] self-start px-2 py-0.5 rounded-lg">Integrado</Badge>}
                            </div>
                          ))}
                       </div>
                    </motion.div>
                  )}

                  {result && !isAnalyzing && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="space-y-10 animate-in fade-in py-10"
                    >
                       <div className="p-10 rounded-[4rem] bg-emerald-500/10 border border-emerald-500/20 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden">
                          <div className="absolute top-0 right-0 p-10 opacity-10">
                             <ShieldCheck className="h-32 w-32 text-emerald-400" />
                          </div>
                          <div className="w-20 h-20 rounded-[2rem] bg-emerald-600 flex items-center justify-center text-white shadow-2xl shrink-0 group-hover:rotate-6 transition-transform">
                             <ShieldCheck className="h-10 w-10" />
                          </div>
                          <div className="flex-1 space-y-3 relative z-10">
                             <h4 className="text-2xl font-black uppercase tracking-tight">Status de Governança Digital: <span className="text-emerald-400 italic">AA (Excelente)</span></h4>
                             <p className="text-sm text-white/50 leading-relaxed italic font-medium max-w-3xl">
                                "{result.summary} Detectamos <strong>{result.compliance.quantum_interlocks} auditorias seladas por PQC</strong> e uma economia de <strong>{result.compliance.trees_saved} árvores</strong> através do sistema paperless."
                             </p>
                          </div>
                          <Button variant="outline" onClick={() => setResult(null)} className="rounded-2xl border-white/10 text-white/60 hover:text-white transition-all h-12 px-6 active:scale-95">
                             Nova Análise
                          </Button>
                       </div>

                       <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                          <MetricInsight label="Impacto ESG" value={`${result.compliance.co2_avoided_kg}kg CO2`} color="indigo" />
                          <MetricInsight label="Privacidade LGPD" value="100%" color="emerald" />
                          <MetricInsight label="Sec. Pós-Quântica" value="Ativa" color="indigo" />
                          <MetricInsight label="Captação FNDE" value="Alta" color="emerald" />
                       </div>
                    </motion.div>
                  )}
                </AnimatePresence>
             </TabsContent>

             <TabsContent value="pontes" className="mt-0 focus-visible:outline-none py-10">
                <div className="bg-white/5 p-10 rounded-[3rem] border border-white/10">
                   <DataExchangeHub />
                </div>
             </TabsContent>

             <TabsContent value="ativacao" className="mt-0 focus-visible:outline-none py-10">
                <div className="bg-white/5 p-10 rounded-[3rem] border border-white/10">
                   <IntegrationStatusHub />
                </div>
             </TabsContent>
              <TabsContent value="previsao" className="mt-0 focus-visible:outline-none py-10">
                {(!isPredictiveLoading && !predictiveResult) && (
                  <div className="py-20 flex flex-col items-center justify-center text-center gap-8 animate-in fade-in duration-700">
                    <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-indigo-600 shadow-2xl group-hover:scale-110 transition-transform duration-500">
                      <Zap className="h-10 w-10 animate-pulse" />
                    </div>
                    <div className="space-y-4">
                      <h3 className="text-2xl font-black uppercase tracking-tight">Previsão de Evasão Escolar</h3>
                      <p className="text-sm text-white/40 max-w-md mx-auto italic font-medium">
                        Executa análise preditiva de risco de evasão para identificar estudantes críticos.
                      </p>
                    </div>
                    <Button onClick={startPredictive} className="h-14 px-12 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase tracking-widest shadow-lg group-hover:shadow-indigo-500/20 transition-all gap-3 overflow-hidden relative active:scale-95">
                      Iniciar Previsão <ArrowRight className="h-4 w-4" />
                      <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20 animate-slide-right" />
                    </Button>
                  </div>
                )}
                {isPredictiveLoading && (
                  <div className="flex justify-center items-center py-20">
                    <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
                  </div>
                )}
                {predictiveResult && !isPredictiveLoading && (
                  <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6 py-10">
                    <div className="p-6 rounded-[2rem] bg-white/5 border border-white/10">
                      <h4 className="text-xl font-black mb-2">{predictiveResult.summary}</h4>
                      <pre className="text-sm whitespace-pre-wrap">{JSON.stringify(predictiveResult, null, 2)}</pre>
                    </div>
                  </motion.div>
                )}
              </TabsContent>
          </Tabs>
        </CardContent>

        <Sparkles className="absolute -right-20 -bottom-20 h-96 w-96 text-white/[0.03] group-hover:rotate-12 transition-transform duration-1000 pointer-events-none" />
      </Card>
    </div>
  );
}

function MetricInsight({ label, value, color }: { label: string; value: string; color: "indigo" | "emerald" }) {
  return (
    <div className="p-6 rounded-[2rem] bg-white/5 border border-white/10 text-center group/item hover:bg-white/10 transition-colors">
       <p className="text-[10px] font-black text-white/40 uppercase mb-2 tracking-widest leading-none">{label}</p>
       <p className={cn(
          "text-2xl font-black tracking-tighter leading-none",
          color === "indigo" ? "text-indigo-400" : "text-emerald-400"
       )}>{value}</p>
    </div>
  );
}
