import { useState } from "react";
import { Shield, LayoutDashboard, Database, FileText, AlertTriangle, Ticket, GraduationCap, Globe, Zap, ShieldCheck, History, Sparkles } from "lucide-react";
import { SpotLgpdLogsTab } from "@/components/lgpd/SpotLgpdLogsTab";
import { Badge } from "@/components/ui/badge";
import { SpotWorldEmbed } from "@/components/spot/SpotWorldEmbed";
import { SpotGovernanceStatus } from "@/components/spot/SpotHubSelector";
import { QuipSecurityPanel } from "@/experimental/quip/components/QuipSecurityPanel";
import { QuipDisclaimer } from "@/components/ui/quip-disclaimer";
import { QuantumCredentialCard } from "@/experimental/quip/components/QuantumCredentialCard";
import { QuantumAttackSimulator } from "@/experimental/quip/components/QuantumAttackSimulator";
import { useGodModeStore } from "@/stores/useGodModeStore";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LgpdComplianceDashboard } from "@/components/lgpd/LgpdComplianceDashboard";
import { LgpdDataMappingTab } from "@/components/lgpd/LgpdDataMappingTab";
import { LgpdActivitiesTab } from "@/components/lgpd/LgpdActivitiesTab";
import { LgpdIncidentsTab } from "@/components/lgpd/LgpdIncidentsTab";
import LgpdTicketsTab from "@/components/configuracoes/LgpdTicketsTab";
import { PageTransition } from "@/components/ui/page-transition";

export default function LgpdCompliancePage() {
  const [tab, setTab] = useState("dashboard");
  const { modules } = useGodModeStore();

  return (
    <PageTransition>
      <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-12">
        {/* Lúcid Art Header Section */}
        <div className="glass-vibrant rounded-[3.5rem] p-10 text-slate-950 relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 mx-4 md:mx-0 transition-all duration-500 hover:shadow-2xl">
           <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white shadow-[0_0_50px_rgba(100,50,255,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <Shield className="h-10 w-10 animate-pulse" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-primary/10 text-primary border-primary/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Governança de Dados
                 </Badge>
                 <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                 <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2 shadow-sm">
                    <ShieldCheck className="h-3 w-3" /> Compliance Ativo
                 </Badge>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 LGPD <span className="text-primary italic">Compliance Hub</span>
              </h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
                 Gestão de Proteção de Dados Pessoais — Lei 13.709/2018. Monitoramento em tempo real de ativos e incidentes municipais.
              </p>
           </div>
           
           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.05] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <Tabs value={tab} onValueChange={setTab} className="w-full space-y-8">
          <div className="overflow-x-auto pb-2 scrollbar-hide flex bg-white/40 backdrop-blur-md p-1.5 rounded-[1.5rem] border border-primary/5 shadow-soft w-fit">
            <TabsList className="bg-transparent h-11 gap-1">
              <TabsTrigger value="dashboard" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <LayoutDashboard className="h-3.5 w-3.5 mr-2" /> Painel
              </TabsTrigger>
              <TabsTrigger value="mapping" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <Database className="h-3.5 w-3.5 mr-2" /> Mapeamento
              </TabsTrigger>
              <TabsTrigger value="activities" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <FileText className="h-3.5 w-3.5 mr-2" /> RIPD
              </TabsTrigger>
              <TabsTrigger value="incidents" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <AlertTriangle className="h-3.5 w-3.5 mr-2" /> Incidentes
              </TabsTrigger>
              <TabsTrigger value="tickets" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <Ticket className="h-3.5 w-3.5 mr-2" /> Solicitações
              </TabsTrigger>
              <TabsTrigger value="spot_logs" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <History className="h-3.5 w-3.5 mr-2" /> Auditoria Spot
              </TabsTrigger>
              <TabsTrigger value="training" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <GraduationCap className="h-3.5 w-3.5 mr-2" /> Capacitação
              </TabsTrigger>
              {modules.quip && (
                <TabsTrigger value="quantum" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all bg-indigo-500/5">
                  <Zap className="h-3.5 w-3.5 mr-2" /> PQC Security
                </TabsTrigger>
              )}
            </TabsList>
          </div>

          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <TabsContent value="dashboard" className="mt-0 focus-visible:outline-none"><LgpdComplianceDashboard /></TabsContent>
            <TabsContent value="mapping" className="mt-0 focus-visible:outline-none"><LgpdDataMappingTab /></TabsContent>
            <TabsContent value="activities" className="mt-0 focus-visible:outline-none"><LgpdActivitiesTab /></TabsContent>
            <TabsContent value="incidents" className="mt-0 focus-visible:outline-none"><LgpdIncidentsTab /></TabsContent>
            <TabsContent value="tickets" className="mt-0 focus-visible:outline-none"><LgpdTicketsTab /></TabsContent>
            <TabsContent value="spot_logs" className="mt-0 focus-visible:outline-none">
              <SpotLgpdLogsTab />
            </TabsContent>
            
            <TabsContent value="training" className="space-y-6 mt-0 focus-visible:outline-none">
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <div className="lg:col-span-3 space-y-4">
                  <SpotWorldEmbed 
                    worldId="lgpd-training-lab" 
                    title="Célula de Treinamento Imersivo LGPD"
                  />
                  <SpotGovernanceStatus />
                </div>
                <div className="space-y-4">
                  <Card className="border-primary/5 shadow-premium">
                    <CardHeader>
                      <CardTitle className="text-sm font-bold flex items-center gap-2">
                        <GraduationCap className="h-4 w-4 text-primary" /> Seu Progresso
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground uppercase font-semibold">Módulo Atual</p>
                        <p className="text-sm font-bold">Segurança da Informação</p>
                      </div>
                      <div className="pt-4 border-t space-y-3">
                        <p className="text-xs font-semibold text-muted-foreground uppercase">Certificações</p>
                        <div className="flex flex-col gap-2">
                          <Button variant="outline" size="sm" className="justify-start opacity-50 cursor-not-allowed rounded-xl">
                            <Shield className="h-3 w-3 mr-2" /> DPO Foundation
                          </Button>
                          <Button variant="outline" size="sm" className="justify-start opacity-50 cursor-not-allowed rounded-xl">
                            <Database className="h-3 w-3 mr-2" /> Gestão de Dados
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-indigo-900 text-white border-none rounded-[2rem] shadow-xl">
                    <CardContent className="p-6 space-y-4">
                      <Globe className="h-10 w-10 opacity-50" />
                      <p className="text-xs font-medium leading-relaxed italic">
                        Participe da simulação ao vivo para ganhar o selo **Privacy Master (Spot)**.
                      </p>
                      <Button variant="secondary" size="sm" className="w-full text-indigo-900 font-black uppercase text-[10px] tracking-widest rounded-xl h-11">
                        Iniciar Simulação
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

             <TabsContent value="quantum" className="space-y-6 mt-0 focus-visible:outline-none">
               <QuipDisclaimer className="mb-6" />
               <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                 <div className="lg:col-span-2">
                   <QuipSecurityPanel />
                 </div>
                 <div className="space-y-6">
                  <div className="space-y-2">
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Protocolo PQC SigEscolar</h3>
                    <QuantumCredentialCard 
                      studentName="ALUNO DEMONSTRAÇÃO QUIP"
                      courseName="Segurança Digital e Governança"
                      issueDate="04/04/2026"
                      type="Diploma"
                      pqcHash="q6e84d32f1a5b9c8d7e6f54321098765432109876543210987654321098765432"
                    />
                  </div>
                  
                  <QuantumAttackSimulator />
                  
                  <Card className="border-indigo-100 bg-indigo-50/30 rounded-[2.5rem]">
                    <CardHeader>
                      <CardTitle className="text-sm font-bold flex items-center gap-2 text-indigo-900 uppercase tracking-tighter">
                        <ShieldCheck className="h-4 w-4" /> Por que "Pós-Quântica"?
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-xs text-indigo-800 space-y-2 leading-relaxed italic">
                      <p>
                        Com o advento dos computadores quânticos, a criptografia tradicional poderá ser quebrada em minutos.
                      </p>
                      <p>
                        O **SigEscolar Beta 2.0** utiliza a rede **Quip** para assinar documentos com algoritmos resistentes a ataques quânticos.
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>

        {/* Institutional Insight Lúcid Art */}
        <div className="p-10 rounded-[3rem] bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent border border-primary/10 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden group shadow-inner">
           <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform">
              <ShieldCheck className="h-10 w-10 animate-sparkle" />
           </div>
           <div className="space-y-1 relative z-10 text-center md:text-left">
              <h3 className="text-xl font-black text-slate-950 tracking-tighter uppercase leading-none mb-2">Soberania de Dados Municipais</h3>
              <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                 A proteção de dados pessoais é um direito fundamental. Este Hub de Compliance centraliza a gestão de riscos e transparência, assegurando que o município de <strong>Brumado</strong> opere no mais alto nível de segurança federada e conformidade jurídica.
              </p>
           </div>
           <Sparkles className="absolute -right-12 -top-12 h-64 w-64 text-primary/5 group-hover:rotate-45 transition-transform duration-1000" />
        </div>
      </div>
    </PageTransition>
  );
}
