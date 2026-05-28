import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UniformCatalog } from "@/components/fardamento/UniformCatalog";
import { UniformStock } from "@/components/fardamento/UniformStock";
import { UniformDistribution } from "@/components/fardamento/UniformDistribution";
import { UniformReports } from "@/components/fardamento/UniformReports";
import { UniformStudentHistory } from "@/components/fardamento/UniformStudentHistory";
import { UniformExchanges } from "@/components/fardamento/UniformExchanges";
import { UniformDashboard } from "@/components/fardamento/UniformDashboard";
import { PageTransition } from "@/components/ui/page-transition";
import { GammaAIButton } from "@/components/ui/GammaAIButton";
import { Badge } from "@/components/ui/badge";
import {
  Shirt, LayoutDashboard, Package, Sparkles,
  BarChart3, History, RefreshCw, FileText, ShieldCheck
} from "lucide-react";

export default function FardamentoPage() {
  const [activeTab, setActiveTab] = useState("dashboard");

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">

        {/* Quantum White Header */}
        <div className="bg-white/80 backdrop-blur-xl rounded-[3rem] p-10 text-slate-900 shadow-xl relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-slate-200/50">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-amber-600 flex items-center justify-center text-white shadow-[0_20px_50px_rgba(217,119,6,0.2)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <Shirt className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-amber-100 text-amber-600 border-amber-200 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em]">
                Apoio ao Aluno
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-300" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Conformidade FNDE</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-900">
              Gestão de <span className="text-amber-600 italic">Fardamento Escolar</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
              Controle de uniformes, estoque, distribuição e rastreabilidade por aluno conforme diretrizes do FNDE.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
            <div className="px-8 py-5 rounded-[2rem] bg-slate-50 border border-slate-200 text-center shadow-sm group-hover:border-amber-500/30 transition-all">
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Distribuições</p>
              <div className="flex items-center gap-2 text-amber-600 font-black uppercase text-xs tracking-widest leading-none">
                <ShieldCheck className="h-4 w-4" /> Conformes
              </div>
            </div>
            <GammaAIButton
              prompt="Relatório de Gestão de Fardamento Escolar - Santa Quitéria CE. Análise de estoque, distribuição por escola, conformidade FNDE e histórico por aluno."
              buttonText="Relatório AI"
              variant="outline"
              className="text-amber-600 border-amber-200 hover:bg-amber-50"
            />
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-amber-500/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-10">
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto">
            <TabsList className="bg-transparent h-12 gap-1.5 min-w-max">
              <TabsTrigger value="dashboard" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <LayoutDashboard className="h-4 w-4" /> Painel
              </TabsTrigger>
              <TabsTrigger value="catalogo" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <Shirt className="h-4 w-4" /> Catálogo
              </TabsTrigger>
              <TabsTrigger value="estoque" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <Package className="h-4 w-4" /> Estoque
              </TabsTrigger>
              <TabsTrigger value="distribuicao" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <Sparkles className="h-4 w-4" /> Distribuição
              </TabsTrigger>
              <TabsTrigger value="historico" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <History className="h-4 w-4" /> Histórico Aluno
              </TabsTrigger>
              <TabsTrigger value="trocas" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <RefreshCw className="h-4 w-4" /> Trocas
              </TabsTrigger>
              <TabsTrigger value="relatorios" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <BarChart3 className="h-4 w-4" /> Relatórios
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <TabsContent value="dashboard" className="focus-visible:outline-none"><UniformDashboard /></TabsContent>
            <TabsContent value="catalogo" className="focus-visible:outline-none"><UniformCatalog /></TabsContent>
            <TabsContent value="estoque" className="focus-visible:outline-none"><UniformStock /></TabsContent>
            <TabsContent value="distribuicao" className="focus-visible:outline-none"><UniformDistribution /></TabsContent>
            <TabsContent value="historico" className="focus-visible:outline-none"><UniformStudentHistory /></TabsContent>
            <TabsContent value="trocas" className="focus-visible:outline-none"><UniformExchanges /></TabsContent>
            <TabsContent value="relatorios" className="focus-visible:outline-none"><UniformReports /></TabsContent>
          </div>
        </Tabs>

        {/* Strategic White Footer */}
        <div className="p-12 rounded-[4rem] bg-white border border-slate-200 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-xl">
          <div className="w-28 h-28 rounded-[2.5rem] bg-amber-600 flex items-center justify-center text-white shadow-xl border border-amber-600/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
            <FileText className="h-12 w-12 animate-pulse" />
          </div>
          <div className="space-y-4 relative z-10 text-center md:text-left">
            <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase mb-2">Rastreabilidade Total</h3>
            <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
              "O SigEscolar garante que cada peça de uniforme entregue seja rastreada do almoxarifado ao aluno, com registro fotográfico, assinatura digital e controle de devoluções, garantindo total conformidade com as diretrizes do PNAE/FNDE e transparência com os órgãos de controle (TCM/TCE)."
            </p>
          </div>
          <div className="absolute top-0 right-0 p-10 opacity-10 pointer-events-none">
            <Shirt className="h-64 w-64 text-amber-500 group-hover:scale-110 transition-transform duration-1000" />
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
