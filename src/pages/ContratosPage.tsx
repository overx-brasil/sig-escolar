import { useState } from "react";
import { FileText, ScrollText, AlertTriangle, Gavel, BarChart3, Shield, Sparkles, Database, Search } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ContractsListTab } from "@/components/contratos/ContractsListTab";
import { BiddingProcessesTab } from "@/components/contratos/BiddingProcessesTab";
import { ContractAlertsTab } from "@/components/contratos/ContractAlertsTab";
import { ContractsDashboardTab } from "@/components/contratos/ContractsDashboardTab";
import { ContractComplianceTab } from "@/components/contratos/ContractComplianceTab";
import { PageTransition } from "@/components/ui/page-transition";
import { Badge } from "@/components/ui/badge";

export default function ContratosPage() {
  const [tab, setTab] = useState("painel");

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">
        
        {/* Quantum Black Header Section */}
        <div className="bg-slate-950 rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-white/5">
           <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-[0_0_50px_rgba(100,50,255,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <Gavel className="h-10 w-10 animate-pulse" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-primary/20 text-primary border-primary/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Governança Fiscal
                 </Badge>
                 <span className="h-1 w-1 rounded-full bg-white/20" />
                 <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Auditado 2026</span>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none">
                 Contratos & <span className="text-primary italic">Licitações SME</span>
              </h1>
              <p className="text-sm text-white/50 font-medium max-w-2xl leading-relaxed italic">
                 Gestão de atas, processos licitatórios e conformidade de fornecedores com transparência pública.
              </p>
           </div>

           <div className="flex items-center gap-6 relative z-10">
              <div className="px-8 py-5 rounded-[2rem] bg-white/5 border border-white/10 backdrop-blur-xl text-center shadow-inner group-hover:border-primary/30 transition-all">
                 <p className="text-[8px] font-black uppercase tracking-[0.2em] text-white/40 mb-1">Status do Ciclo</p>
                 <div className="flex items-center gap-2 text-indigo-400 font-black uppercase text-xs tracking-widest">
                    <Database className="h-4 w-4" /> Dados Sincronizados
                 </div>
              </div>
           </div>
           
           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-white/[0.02] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Navigation Core Station */}
        <Tabs value={tab} onValueChange={setTab} className="w-full space-y-10">
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto">
            <TabsList className="bg-transparent h-12 gap-1.5">
              <TabsTrigger value="painel" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                 <BarChart3 className="h-4 w-4" /> Painel Geral
              </TabsTrigger>
              <TabsTrigger value="contratos" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <FileText className="h-4 w-4" /> Acervo de Contratos
              </TabsTrigger>
              <TabsTrigger value="licitacoes" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <ScrollText className="h-4 w-4" /> Processos Licitatórios
              </TabsTrigger>
              <TabsTrigger value="conformidade" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Shield className="h-4 w-4" /> Auditoria Médica/Técnica
              </TabsTrigger>
              <TabsTrigger value="alertas" className="rounded-2xl data-[state=active]:bg-rose-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <AlertTriangle className="h-4 w-4" /> Alertas Críticos
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <TabsContent value="painel" className="focus-visible:outline-none"><ContractsDashboardTab /></TabsContent>
            <TabsContent value="contratos" className="focus-visible:outline-none"><ContractsListTab /></TabsContent>
            <TabsContent value="licitacoes" className="focus-visible:outline-none"><BiddingProcessesTab /></TabsContent>
            <TabsContent value="conformidade" className="focus-visible:outline-none"><ContractComplianceTab /></TabsContent>
            <TabsContent value="alertas" className="focus-visible:outline-none"><ContractAlertsTab /></TabsContent>
          </div>
        </Tabs>

        {/* Strategic Footer Insight */}
        <div className="p-12 rounded-[4rem] bg-slate-950 border border-white/5 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-2xl">
           <div className="w-28 h-28 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Shield className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-white tracking-tighter uppercase mb-2">Governança Licitatória</h3>
              <p className="text-sm text-white/40 font-medium max-w-4xl leading-relaxed italic">
                 "A transparência total em processos de compras públicas é o pilar da nova administração SME. Este monitor garante rastreabilidade em tempo real, desde o edital até a liquidação final, minimizando riscos jurídicos e maximizando a eficiência de custos."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-20 pointer-events-none">
              <Search className="h-64 w-64 text-indigo-600 group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>
    </PageTransition>
  );
}
