import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, TrendingUp, Download, Heart, Sparkles, Scale, LayoutDashboard, Database, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import InclusionMetricsTab from "@/components/inclusao/InclusionMetricsTab";
import InclusionProfileTab from "@/components/inclusao/InclusionProfileTab";
import PEITab from "@/components/inclusao/PEITab";
import InclusionProgressTab from "@/components/inclusao/InclusionProgressTab";

import InclusionReportsTab from "@/components/inclusao/InclusionReportsTab";
import AIReportGenerator from "@/components/inclusao/AIReportGenerator";
import InclusionLegislationTab from "@/components/inclusao/InclusionLegislationTab";
import { PageTransition } from "@/components/ui/page-transition";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { GammaAIButton } from "@/components/ui/GammaAIButton";

const InclusaoPage = () => {
  const [activeTab, setActiveTab] = useState("painel");

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">
        
        {/* Lúcid Art Header */}
        <div className="glass-vibrant rounded-[3.5rem] p-10 text-slate-950 relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-rose-500/10 transition-all duration-500 hover:shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-br from-rose-600/5 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-gradient-to-br from-rose-500 to-rose-600 flex items-center justify-center text-white shadow-[0_0_50px_rgba(225,29,72,0.2)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <Heart className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-rose-500/10 text-rose-600 border-rose-500/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Cuidado Especial
              </Badge>
              <span className="h-1.5 w-1.5 rounded-full bg-rose-200" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Escola para Todos</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
              Educação Inclusiva <span className="text-rose-500 italic">& AEE</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic text-balance">
              Gestão especializada de PcD, Planos de Ensino Individualizado (PEI) e evolução pedagógica da rede municipal.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
            <div className="px-8 py-5 rounded-[2rem] bg-white border border-rose-500/10 backdrop-blur-xl text-center shadow-sm group-hover:border-rose-500/30 transition-all">
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Cuidado com a Igualdade</p>
              <div className="flex items-center gap-2 text-emerald-600 font-black uppercase text-xs tracking-widest leading-none">
                <ShieldCheck className="h-4 w-4" /> Direito Garantido
              </div>
            </div>
            <GammaAIButton 
              prompt="Relatório de Educação Inclusiva e AEE - Santa Quitéria. Análise de perfis PcD, evolução dos Planos de Ensino Individualizado (PEI) e indicadores de equidade pedagógica da rede SMED."
              buttonText="Inclusão AI"
              variant="outline"
              className="text-rose-600 border-rose-500/20 hover:bg-rose-500/10 rounded-2xl h-14 px-8"
            />
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-rose-500/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Navigation Core Station */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-10">
          <div className="flex bg-white/60 backdrop-blur-md p-1.5 rounded-[2.5rem] border border-primary/10 shadow-premium w-full lg:w-fit overflow-x-auto">
            <TabsList className="bg-transparent h-12 gap-1.5 min-w-max">
              <TabsTrigger value="painel" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                 <LayoutDashboard className="h-4 w-4" /> Resumo do Apoio
              </TabsTrigger>
              <TabsTrigger value="perfis" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Heart className="h-4 w-4" /> Nossos Alunos Especiais
              </TabsTrigger>
              <TabsTrigger value="pei" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <FileText className="h-4 w-4" /> Plano de Ensino (PEI)
              </TabsTrigger>
              <TabsTrigger value="acompanhamento" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <TrendingUp className="h-4 w-4" /> Como estão Crescendo
              </TabsTrigger>
              <TabsTrigger value="relatorios" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Download className="h-4 w-4" /> Documentos de Apoio
              </TabsTrigger>
              <TabsTrigger value="laudos-ia" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Sparkles className="h-4 w-4 text-amber-500" /> Ajuda da Inteligência (IA)
              </TabsTrigger>
              <TabsTrigger value="legislacao" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Scale className="h-4 w-4" /> Leis e Regras
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <TabsContent value="painel" className="focus-visible:outline-none"><InclusionMetricsTab /></TabsContent>
            <TabsContent value="perfis" className="focus-visible:outline-none"><InclusionProfileTab /></TabsContent>
            <TabsContent value="pei" className="focus-visible:outline-none"><PEITab /></TabsContent>
            <TabsContent value="acompanhamento" className="focus-visible:outline-none"><InclusionProgressTab /></TabsContent>
            <TabsContent value="relatorios" className="focus-visible:outline-none"><InclusionReportsTab /></TabsContent>
            <TabsContent value="laudos-ia" className="focus-visible:outline-none"><AIReportGenerator /></TabsContent>
            <TabsContent value="legislacao" className="focus-visible:outline-none"><InclusionLegislationTab /></TabsContent>
          </div>
        </Tabs>

        {/* Strategic Footer Insight */}
        <div className="glass-vibrant p-12 rounded-[4.5rem] flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-2xl">
           <div className="w-28 h-28 rounded-[2.5rem] bg-gradient-to-br from-rose-500 to-rose-600 flex items-center justify-center text-white shadow-xl shadow-rose-500/20 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Scale className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Alegria de Ver Todos Aprendendo</h3>
              <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                 "A verdadeira inclusão ocorre quando o sistema se adapta à diversidade dos alunos, e não o contrário. Este painel garante que cada aluno com necessidade especial tenha um plano individualizado e acompanhado por dados, cumprindo nossa missão de equidade educacional."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-[0.02] pointer-events-none">
              <Database className="h-64 w-64 text-primary group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>
    </PageTransition>
  );
};

export default InclusaoPage;

