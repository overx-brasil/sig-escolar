import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Shield, ShieldCheck, AlertTriangle, Clock,
  Eye, Globe, Heart, Sparkles, Database, FileCheck
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { GammaAIButton } from "@/components/ui/GammaAIButton";
import EcaComplianceDashboard from "@/components/eca-digital/EcaComplianceDashboard";
import EcaRiskClassification from "@/components/eca-digital/EcaRiskClassification";
import EcaAgeVerificationLog from "@/components/eca-digital/EcaAgeVerificationLog";
import EcaPurposeMonitor from "@/components/eca-digital/EcaPurposeMonitor";
import EcaInclusionTab from "@/components/eca-digital/EcaInclusionTab";
import EcaTransparencyTab from "@/components/eca-digital/EcaTransparencyTab";
import { PageTransition } from "@/components/ui/page-transition";

export default function EcaDigitalPage() {
  const [activeTab, setActiveTab] = useState("compliance");

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">

        {/* Quantum White Header */}
        <div className="bg-white/80 backdrop-blur-xl rounded-[3rem] p-10 text-slate-900 shadow-xl relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-slate-200/50">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-violet-600 flex items-center justify-center text-white shadow-[0_20px_50px_rgba(124,58,237,0.2)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <Shield className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
              <Badge className="bg-violet-100 text-violet-600 border-violet-200 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em]">
                Cuidado com as Nossas Crianças
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-300" />
              <Badge className="bg-red-50 text-red-600 border-red-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" /> Lei 15.211/2025
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-300" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Decreto 12.880/2026</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-900">
              ECA Digital — <span className="text-violet-600 italic">Proteção 360°</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
              Conformidade com a legislação de proteção de crianças e adolescentes no ambiente digital escolar.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
            <div className="px-8 py-5 rounded-[2rem] bg-slate-50 border border-slate-200 text-center shadow-sm group-hover:border-violet-500/30 transition-all">
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Proteção Ativa</p>
              <div className="flex items-center gap-2 text-violet-600 font-black uppercase text-xs tracking-widest leading-none">
                <ShieldCheck className="h-4 w-4" /> Ligada
              </div>
            </div>
            <GammaAIButton
              prompt="Relatório de Conformidade ECA Digital — Lei 15.211/2025 e Decreto 12.880/2026. Análise de risco, aferição de idade e monitoramento de finalidade no ambiente escolar digital."
              buttonText="Relatório ECA"
              variant="outline"
              className="text-violet-600 border-violet-200 hover:bg-violet-50"
            />
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-violet-500/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-10">
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto">
            <TabsList className="bg-transparent h-12 gap-1.5 min-w-max">
              <TabsTrigger value="compliance" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <ShieldCheck className="h-4 w-4" /> Proteção Ativa
              </TabsTrigger>
              <TabsTrigger value="risk" className="rounded-2xl data-[state=active]:bg-rose-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <AlertTriangle className="h-4 w-4" /> Atenção aos Riscos
              </TabsTrigger>
              <TabsTrigger value="age-log" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <Clock className="h-4 w-4" /> Confirmação de Idade
              </TabsTrigger>
              <TabsTrigger value="purpose" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <Eye className="h-4 w-4" /> Uso Correto dos Dados
              </TabsTrigger>
              <TabsTrigger value="inclusion" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <Heart className="h-4 w-4" /> Todos Participam
              </TabsTrigger>
              <TabsTrigger value="transparency" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <Globe className="h-4 w-4" /> Tudo às Claras
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <TabsContent value="compliance" className="focus-visible:outline-none"><EcaComplianceDashboard /></TabsContent>
            <TabsContent value="risk" className="focus-visible:outline-none"><EcaRiskClassification /></TabsContent>
            <TabsContent value="age-log" className="focus-visible:outline-none"><EcaAgeVerificationLog /></TabsContent>
            <TabsContent value="purpose" className="focus-visible:outline-none"><EcaPurposeMonitor /></TabsContent>
            <TabsContent value="inclusion" className="focus-visible:outline-none"><EcaInclusionTab /></TabsContent>
            <TabsContent value="transparency" className="focus-visible:outline-none"><EcaTransparencyTab /></TabsContent>
          </div>
        </Tabs>

        {/* Strategic White Footer */}
        <div className="p-12 rounded-[4rem] bg-white border border-slate-200 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-xl">
          <div className="w-28 h-28 rounded-[2.5rem] bg-violet-600 flex items-center justify-center text-white shadow-xl border border-violet-500/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
            <Database className="h-12 w-12 animate-pulse" />
          </div>
          <div className="space-y-4 relative z-10 text-center md:text-left">
            <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase mb-2">Nosso Compromisso com a Segurança</h3>
            <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
              "A Lei 15.211/2025 representa um marco histórico na proteção de crianças no ambiente digital. O SigEscolar implementa automaticamente os controles obrigatórios — verificação de idade, monitoramento de finalidade e rastreabilidade de acesso — garantindo que nenhuma escola do município fique em desconformidade com o novo marco regulatório."
            </p>
          </div>
          <div className="absolute top-0 right-0 p-10 opacity-10 pointer-events-none">
            <FileCheck className="h-64 w-64 text-violet-500 group-hover:scale-110 transition-transform duration-1000" />
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
