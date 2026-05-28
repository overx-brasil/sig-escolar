import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  GraduationCap, BookOpen, ShieldCheck, Sparkles,
  Database, Globe, Lightbulb, Award
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { GammaAIButton } from "@/components/ui/GammaAIButton";
import { KnowledgeBaseTab } from "@/components/central-ensino/KnowledgeBaseTab";
import { LearningGuidesTab } from "@/components/central-ensino/LearningGuidesTab";
import { ComplianceDashboard } from "@/components/central-ensino/ComplianceDashboard";
import { PageTransition } from "@/components/ui/page-transition";

export default function CentralEnsinoPage() {
  const [activeTab, setActiveTab] = useState("conformidade");

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">

        {/* White-First Header */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <GraduationCap className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
              <Badge className="bg-indigo-100 text-indigo-600 border-indigo-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Conformidade Pedagógica
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <Badge className="bg-emerald-50 text-emerald-600 bg-opacity-10 border-emerald-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-1">
                <Award className="h-3 w-3" /> BNCC 2024
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Base Normativa MEC</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
              Central de <span className="text-indigo-600 italic">Ensino & Normativas</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
              Guias de aprendizagem, base legal e painel de conformidade pedagógica com a BNCC e normativas do MEC.
            </p>
          </div>

          <div className="flex items-center gap-4 relative z-10">
            <div className="px-8 py-5 rounded-[2rem] bg-slate-50 border border-slate-100 backdrop-blur-xl text-center shadow-sm group-hover:border-indigo-500/30 transition-all">
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Base Curricular</p>
              <div className="flex items-center gap-2 text-indigo-600 font-black uppercase text-xs tracking-widest">
                <Globe className="h-4 w-4" /> Atualizada
              </div>
            </div>
            <GammaAIButton
              prompt="Relatório de Conformidade Curricular e Pedagógica — BNCC 2024. Análise de cobertura das competências, lacunas identificadas e plano de formação continuada para Santa Quitéria CE."
              buttonText="Relatório Curricular"
              variant="outline"
              className="text-slate-600 border-slate-200 hover:bg-slate-50 shadow-sm"
            />
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-10">
          <div className="flex bg-white/70 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto">
            <TabsList className="bg-transparent h-12 gap-1.5 min-w-max">
              <TabsTrigger value="conformidade" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <ShieldCheck className="h-4 w-4" /> Painel de Conformidade
              </TabsTrigger>
              <TabsTrigger value="legislacao" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <BookOpen className="h-4 w-4" /> Base Legal & Normativas
              </TabsTrigger>
              <TabsTrigger value="guias" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Lightbulb className="h-4 w-4" /> Guias de Orientação
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <TabsContent value="conformidade" className="focus-visible:outline-none">
              <ComplianceDashboard />
            </TabsContent>
            <TabsContent value="legislacao" className="focus-visible:outline-none">
              <KnowledgeBaseTab />
            </TabsContent>
            <TabsContent value="guias" className="focus-visible:outline-none">
              <LearningGuidesTab />
            </TabsContent>
          </div>
        </Tabs>

        {/* Strategic Footer */}
        <div className="p-12 rounded-[4rem] bg-white border border-primary/10 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-premium">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
          <div className="w-28 h-28 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-premium border border-indigo-600/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
            <Database className="h-12 w-12 animate-pulse" />
          </div>
          <div className="space-y-4 relative z-10 text-center md:text-left">
            <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Inteligência Curricular</h3>
            <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
              "A Central de Ensino do SigEscolar v2.0 representa a convergência entre a tecnologia educacional e as políticas públicas de qualidade. Com acesso unificado às normativas do MEC, BNCC e diretrizes estaduais, os gestores de Santa Quitéria tomam decisões pedagógicas fundamentadas em dados e legislação atualizada."
            </p>
          </div>
          <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
            <GraduationCap className="h-64 w-64 text-indigo-600 group-hover:scale-110 transition-transform duration-1000" />
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
