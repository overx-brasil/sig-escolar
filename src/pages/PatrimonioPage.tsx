import { useState } from "react";
import { Package, ArrowLeftRight, TrendingDown, ClipboardList, Wrench, Trash2, Sparkles, Database, ShieldCheck, Search } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AssetInventoryTab } from "@/components/patrimonio/AssetInventoryTab";
import { AssetTransfersTab } from "@/components/patrimonio/AssetTransfersTab";
import { AssetDepreciationTab } from "@/components/patrimonio/AssetDepreciationTab";
import { AssetMaintenanceTab } from "@/components/patrimonio/AssetMaintenanceTab";
import { AssetDisposalTab } from "@/components/patrimonio/AssetDisposalTab";
import { PageTransition } from "@/components/ui/page-transition";
import { Badge } from "@/components/ui/badge";
import { GammaAIButton } from "@/components/ui/GammaAIButton";

export default function PatrimonioPage() {
  const [tab, setTab] = useState("inventario");

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">
        
        {/* White-First Header */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-600/5 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-amber-600 flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <Package className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-amber-100 text-amber-600 border-amber-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Gestão de Ativos
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Auditado 2026</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
              Patrimônio <span className="text-amber-600 italic">Estratégico SME</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic text-balance">
              Gestão de inventário, depreciação e controle de movimentação de bens com rastreabilidade total.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
            <div className="px-8 py-5 rounded-[2rem] bg-slate-50 border border-slate-100 backdrop-blur-xl text-center shadow-sm group-hover:border-amber-500/30 transition-all">
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Status Auditoria</p>
              <div className="flex items-center gap-2 text-emerald-600 font-black uppercase text-xs tracking-widest leading-none">
                <ShieldCheck className="h-4 w-4" /> 100% Auditado
              </div>
            </div>
            <GammaAIButton 
              prompt="Relatório de Gestão Patrimonial e Auditoria de Ativos - Santa Quitéria. Análise de inventário, depreciação, movimentação de bens e conformidade com o balanço contábil municipal."
              buttonText="Patrimônio AI"
              variant="outline"
              className="text-slate-600 border-slate-200 hover:bg-slate-50 shadow-sm"
            />
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-amber-500/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Navigation Core Station */}
        <Tabs value={tab} onValueChange={setTab} className="w-full space-y-10">
          <div className="flex bg-white/70 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto">
            <TabsList className="bg-transparent h-12 gap-1.5">
              <TabsTrigger value="inventario" className="rounded-2xl data-[state=active]:bg-amber-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                 <ClipboardList className="h-4 w-4" /> Inventário Geral
              </TabsTrigger>
              <TabsTrigger value="transferencias" className="rounded-2xl data-[state=active]:bg-amber-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <ArrowLeftRight className="h-4 w-4" /> Movimentação
              </TabsTrigger>
              <TabsTrigger value="manutencoes" className="rounded-2xl data-[state=active]:bg-amber-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Wrench className="h-4 w-4" /> Manutenções
              </TabsTrigger>
              <TabsTrigger value="depreciacao" className="rounded-2xl data-[state=active]:bg-amber-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <TrendingDown className="h-4 w-4" /> Depreciação
              </TabsTrigger>
              <TabsTrigger value="baixas" className="rounded-2xl data-[state=active]:bg-rose-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Trash2 className="h-4 w-4" /> Baixas & Resíduos
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <TabsContent value="inventario" className="focus-visible:outline-none"><AssetInventoryTab /></TabsContent>
            <TabsContent value="transferencias" className="focus-visible:outline-none"><AssetTransfersTab /></TabsContent>
            <TabsContent value="manutencoes" className="focus-visible:outline-none"><AssetMaintenanceTab /></TabsContent>
            <TabsContent value="depreciacao" className="focus-visible:outline-none"><AssetDepreciationTab /></TabsContent>
            <TabsContent value="baixas" className="focus-visible:outline-none"><AssetDisposalTab /></TabsContent>
          </div>
        </Tabs>

        {/* White-First Footer Insight */}
        <div className="p-12 rounded-[4rem] bg-white border border-primary/10 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-premium mt-12">
           <div className="absolute inset-0 bg-gradient-to-br from-amber-600/5 via-primary/5 to-transparent pointer-events-none" />
           <div className="w-28 h-28 rounded-[2.5rem] bg-amber-600 flex items-center justify-center text-white shadow-premium border border-amber-500/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Database className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Integridade Patrimonial</h3>
              <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                 "A gestão de ativos é fundamental para o balanço financeiro municipal. Cada bem tombado é um recurso público sob custódia da educação, e nosso monitor garante que a rastreabilidade e a conservação sejam mantidas com rigor técnico e transparência absoluta."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
              <Search className="h-64 w-64 text-amber-600 group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>
    </PageTransition>
  );
}
