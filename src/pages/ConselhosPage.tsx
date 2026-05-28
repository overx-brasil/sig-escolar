import { useState } from "react";
import { Landmark, Users, FileText, Building2, Sparkles, ShieldCheck, Database, Scale } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { CouncilBoardsTab } from "@/components/conselhos/CouncilBoardsTab";
import { CouncilMembersTab } from "@/components/conselhos/CouncilMembersTab";
import { CouncilDocumentsTab } from "@/components/conselhos/CouncilDocumentsTab";
import { PageTransition } from "@/components/ui/page-transition";
import { GammaAIButton } from "@/components/ui/GammaAIButton";

export default function ConselhosPage() {
  const [tab, setTab] = useState("conselhos");

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">

        {/* White-First Header */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5">
          <div className="absolute inset-0 bg-gradient-to-br from-sky-500/5 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-sky-600 flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <Landmark className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
              <Badge className="bg-sky-100 text-sky-600 border-sky-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Governança Participativa
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <Badge className="bg-emerald-50 text-emerald-600 bg-opacity-10 border-emerald-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" /> FUNDEB | CAE | CME
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Fiscalização Municipal</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
              Gestão de <span className="text-sky-600 italic">Conselhos Municipais</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
              Governança participativa e fiscalização de conselhos municipais — FUNDEB, CAE, CME e Conselho Tutelar.
            </p>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-4 relative z-10">
            <div className="px-8 py-5 rounded-[2rem] bg-slate-50 border border-slate-100 backdrop-blur-xl text-center shadow-sm group-hover:border-sky-500/30 transition-all">
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Status</p>
              <div className="flex items-center gap-2 text-sky-600 font-black uppercase text-xs tracking-widest">
                <Scale className="h-4 w-4" /> Ativos
              </div>
            </div>
            <GammaAIButton
              prompt="Relatório de Governança Participativa — Conselhos Municipais de Santa Quitéria CE. Análise dos conselhos FUNDEB, CAE, CME: composição, reuniões, deliberações e conformidade legal. Apresentação para conferência municipal de educação."
              buttonText="Slides de Governança"
            />
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Navigation Tabs */}
        <Tabs value={tab} onValueChange={setTab} className="w-full space-y-10">
          <div className="flex bg-white/70 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto">
            <TabsList className="bg-transparent h-12 gap-1.5 min-w-max">
              <TabsTrigger value="conselhos" className="rounded-2xl data-[state=active]:bg-sky-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Building2 className="h-4 w-4" /> Conselhos
              </TabsTrigger>
              <TabsTrigger value="membros" className="rounded-2xl data-[state=active]:bg-sky-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Users className="h-4 w-4" /> Membros
              </TabsTrigger>
              <TabsTrigger value="documentos" className="rounded-2xl data-[state=active]:bg-sky-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <FileText className="h-4 w-4" /> Documentos
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <TabsContent value="conselhos" className="focus-visible:ring-0"><CouncilBoardsTab /></TabsContent>
            <TabsContent value="membros" className="focus-visible:ring-0"><CouncilMembersTab /></TabsContent>
            <TabsContent value="documentos" className="focus-visible:ring-0"><CouncilDocumentsTab /></TabsContent>
          </div>
        </Tabs>

        {/* Strategic Footer */}
        <div className="p-12 rounded-[4rem] bg-white border border-primary/10 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-premium">
          <div className="absolute inset-0 bg-gradient-to-br from-sky-500/5 via-primary/5 to-transparent pointer-events-none" />
          <div className="w-28 h-28 rounded-[2.5rem] bg-sky-600 flex items-center justify-center text-white shadow-premium border border-sky-600/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
            <Database className="h-12 w-12 animate-pulse" />
          </div>
          <div className="space-y-4 relative z-10 text-center md:text-left">
            <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Democracia em Dados</h3>
            <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
              "Os conselhos municipais são pilares da democracy participativa na educação. O SigEscolar v2.0 digitaliza e rastreia cada deliberação, mandato e ata de reunião, assegurando que a prestação de contas com TCM/CE e MEC seja automática e transparente para a sociedade de Santa Quitéria."
            </p>
          </div>
          <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
            <Landmark className="h-64 w-64 text-sky-600 group-hover:scale-110 transition-transform duration-1000" />
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
