import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Brain, ClipboardList, GitBranch, Award, BookOpen, LayoutDashboard, HeartHandshake, ShieldCheck, Sparkles, Database } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MentalHealthDashboardTab } from "@/components/saude-mental/MentalHealthDashboardTab";
import { MentalHealthScreeningTab } from "@/components/saude-mental/MentalHealthScreeningTab";
import { MentalHealthReferralsTab } from "@/components/saude-mental/MentalHealthReferralsTab";
import { MentalHealthSealTab } from "@/components/saude-mental/MentalHealthSealTab";
import { MentalHealthLegislationTab } from "@/components/saude-mental/MentalHealthLegislationTab";
import { PageTransition } from "@/components/ui/page-transition";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { GammaAIButton } from "@/components/ui/GammaAIButton";

const SaudeMentalPage = () => {
  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">
        
        {/* Quantum White Header */}
        <div className="bg-white/80 backdrop-blur-xl rounded-[3rem] p-10 text-slate-900 shadow-xl relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-slate-200/50">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-[0_20px_50px_rgba(79,70,229,0.2)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <Brain className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-indigo-100 text-indigo-600 border-indigo-200 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em]">
                Saúde & Bem-Estar
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-300" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Monitoramento Ativo</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-900">
              Saúde Mental <span className="text-indigo-600 italic">Integrada</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic text-balance">
              Gestão de triagem socioemocional, rede de apoio e conformidade legal da rede municipal de Santa Quitéria.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
            <div className="px-8 py-5 rounded-[2rem] bg-slate-50 border border-slate-200 text-center shadow-sm group-hover:border-indigo-500/30 transition-all">
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Status Rede</p>
              <div className="flex items-center gap-2 text-emerald-600 font-black uppercase text-xs tracking-widest leading-none">
                <ShieldCheck className="h-4 w-4" /> 100% Protegido
              </div>
            </div>
            <GammaAIButton 
              prompt="Relatório de Saúde Mental Escolar - Santa Quitéria. Análise de triagem socioemocional, rede de encaminhamentos e conformidade com a legislação federal (Lei 13.935/2019)."
              buttonText="Saúde AI"
              variant="outline"
              className="text-indigo-600 border-indigo-200 hover:bg-indigo-50"
            />
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-indigo-500/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Navigation Core Station */}
        <Tabs defaultValue="painel" className="w-full space-y-10">
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto">
            <TabsList className="bg-transparent h-12 gap-1.5">
              <TabsTrigger value="painel" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                 <LayoutDashboard className="h-4 w-4" /> Painel Geral
              </TabsTrigger>
              <TabsTrigger value="triagem" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <ClipboardList className="h-4 w-4" /> Triagem & Escala
              </TabsTrigger>
              <TabsTrigger value="encaminhamentos" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <GitBranch className="h-4 w-4" /> Rede de Apoio
              </TabsTrigger>
              <TabsTrigger value="selo" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Award className="h-4 w-4" /> Certificação
              </TabsTrigger>
              <TabsTrigger value="legislacao" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <BookOpen className="h-4 w-4" /> Base Legal
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <TabsContent value="painel" className="focus-visible:outline-none"><MentalHealthDashboardTab /></TabsContent>
            <TabsContent value="triagem" className="focus-visible:outline-none"><MentalHealthScreeningTab /></TabsContent>
            <TabsContent value="encaminhamentos" className="focus-visible:outline-none"><MentalHealthReferralsTab /></TabsContent>
            <TabsContent value="selo" className="focus-visible:outline-none"><MentalHealthSealTab /></TabsContent>
            <TabsContent value="legislacao" className="focus-visible:outline-none"><MentalHealthLegislationTab /></TabsContent>
          </div>
        </Tabs>

        {/* Strategic White Footer Insight */}
        <div className="p-12 rounded-[4rem] bg-white border border-slate-200 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-xl">
           <div className="w-28 h-28 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-xl border border-indigo-500/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <HeartHandshake className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase mb-2">Cuidado Humanizado & Tecnologia</h3>
              <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                 "A saúde mental nas escolas é a base para o aprendizado efetivo. Ao integrar indicadores socioemocionais com a gestão pedagógica, permitimos uma visão holística do aluno e intervenções precoces, garantindo um ambiente escolar seguro e acolhedor para todos."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-10 pointer-events-none">
              <Database className="h-64 w-64 text-indigo-500 group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>
    </PageTransition>
  );
};

export default SaudeMentalPage;

