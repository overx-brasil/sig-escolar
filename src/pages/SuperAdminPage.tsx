import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ShieldCheck, HardDrive, Key, Building2, BrainCircuit, CreditCard, Network, FileDown, UploadCloud, ChevronRight, Crown, Globe2, Bell, Newspaper, ExternalLink, MapPin, BarChart3, FileText, HelpCircle, LayoutDashboard, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { ODSProjectMarketplace } from "@/components/esg/ODSProjectMarketplace";
import { notificationGateway, type GazetteAlert } from "@/services/gov/NotificationGateway";
import ComplianceConfrontationCard from "@/components/shared/ComplianceConfrontationCard";
import CredentialVault from "@/components/master/CredentialVault";
import { TeacherAttendanceDashboard } from "@/components/rh/TeacherAttendanceDashboard";
import { SchoolResourcesMap } from "@/components/mapas/SchoolResourcesMap";
import { Users, Landmark } from "lucide-react";

export default function SuperAdminPage() {
  const { profile } = useAuth();
  const isConsultor = profile?.role === "consultor";
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<string>(isConsultor ? "painel-consultor" : "franchises");
  const [showMarketplace, setShowMarketplace] = useState(false);
  const [gazetteAlerts, setGazetteAlerts] = useState<GazetteAlert[]>([]);
  const [loadingGazettes, setLoadingGazettes] = useState(false);

  useEffect(() => {
    const path = location.pathname;
    if (path.includes("knowledge")) setActiveTab("knowledge");
    else if (path.includes("marketplace")) setActiveTab("marketplace");
    else if (path.includes("gazettes") || path.includes("diario")) setActiveTab("gazettes");
    else if (path.includes("credentials") || path.includes("credenciais")) setActiveTab("credentials");
    else if (path.includes("teachers") || path.includes("professores")) setActiveTab("teachers");
    else if (path.includes("resources") || path.includes("recursos")) setActiveTab("resources");
    else if (path.includes("consultores")) setActiveTab("consultores");
    else if (path.includes("billing")) setActiveTab("billing");
    else if (path.includes("meus-municipios")) setActiveTab("meus-municipios");
    else if (path.includes("implantacao")) setActiveTab("implantacao");
    else if (path.includes("relatorios")) setActiveTab("relatorios");
    else if (path.includes("suporte")) setActiveTab("suporte");
    else setActiveTab(isConsultor ? "painel-consultor" : "franchises");
  }, [location.pathname, isConsultor]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    
    const tabToPathMap: Record<string, string> = {
      franchises: "franquias",
      knowledge: "knowledge",
      marketplace: "marketplace",
      gazettes: "diario",
      credentials: "credenciais",
      teachers: "professores",
      resources: "recursos",
      consultores: "consultores",
      billing: "billing",
      "painel-consultor": "",
      "meus-municipios": "meus-municipios",
      "implantacao": "implantacao",
      "relatorios": "relatorios",
      "suporte": "suporte",
    };
    
    navigate(`/super-admin${tabToPathMap[tab] ? '/' + tabToPathMap[tab] : ''}`);
  };

  const [simulatedUpload, setSimulatedUpload] = useState(false);
  const [progress, setProgress] = useState(0);

  const loadGazettes = async () => {
    setLoadingGazettes(true);
    const alerts = await notificationGateway.monitorGazettes("2312205");
    setGazetteAlerts(alerts);
    setLoadingGazettes(false);
  };

  const startEmbeddingProcess = () => {
     setSimulatedUpload(true);
     setProgress(0);
     
     const interval = setInterval(() => {
        setProgress(p => {
           if (p >= 100) {
              clearInterval(interval);
              toast.success("Documento fragmentado em 350 Embeddings Vectoriais e injetado na base do pgvector.");
              setTimeout(() => setSimulatedUpload(false), 2000);
              return 100;
           }
           return p + 25;
        });
     }, 1000);
  };

  const unlockQuotas = () => {
      toast("Abrindo portal de pagamento Asaas/Stripe para emissão de Cotas...");
      setTimeout(() => toast.success("Pagamento MOCK aprovado. +5 Municípios liberados para o Consultor."), 2500);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 pb-12">
      {/* Super Header */}
      {!isConsultor ? (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-slate-950 p-8 rounded-[2rem] text-white shadow-premium relative overflow-hidden">
          <Crown className="absolute -right-4 -bottom-4 h-48 w-48 text-indigo-500 opacity-10 blur-xl" />
          <div className="relative z-10 w-full">
            <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/30 mb-3 text-[10px] font-black uppercase tracking-widest px-4">Modo Deus Habilitado (Super Master)</Badge>
            <div className="flex justify-between items-center w-full">
               <div>
                  <h1 className="text-3xl md:text-4xl font-black tracking-tighter flex items-center gap-3 text-white">
                    <ShieldCheck className="h-10 w-10 text-amber-400" />
                    Console Matriz (B2B SaaS)
                  </h1>
                  <p className="text-slate-400 mt-2 text-sm font-medium max-w-xl">
                     Painel de gerenciamento Multi-Tenant Top-Down. Controle expansões de franquia, consultores comerciais e insira cérebros institucionais absolutos na Máquina de Prosperidade RAG.
                  </p>
               </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-indigo-950 p-8 rounded-[2rem] text-white shadow-premium relative overflow-hidden">
          <MapPin className="absolute -right-4 -bottom-4 h-48 w-48 text-emerald-500 opacity-10 blur-xl" />
          <div className="relative z-10 w-full">
            <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 mb-3 text-[10px] font-black uppercase tracking-widest px-4">Portal do Consultor</Badge>
            <div className="flex justify-between items-center w-full">
               <div>
                  <h1 className="text-3xl md:text-4xl font-black tracking-tighter flex items-center gap-3 text-white">
                    <LayoutDashboard className="h-10 w-10 text-emerald-400" />
                    Painel de Operações
                  </h1>
                  <p className="text-slate-400 mt-2 text-sm font-medium max-w-xl">
                     Acompanhe a implantação, os relatórios e o suporte técnico dos seus municípios parceiros.
                  </p>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Navegação Secundária */}
      <div className="flex gap-3 border-b border-primary/10 pb-4 flex-wrap">
         {!isConsultor && (
           <>
         <Button 
            variant={activeTab === "franchises" ? "default" : "outline"} 
            onClick={() => handleTabChange("franchises")}
            className={`rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-sm ${activeTab === "franchises" ? 'bg-indigo-600' : 'border-indigo-100 text-indigo-400'}`}
         >
            <Building2 className="h-4 w-4 mr-2" /> Franquias
         </Button>
         <Button 
            variant={activeTab === "consultores" ? "default" : "outline"} 
            onClick={() => handleTabChange("consultores")}
            className={`rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-sm ${activeTab === "consultores" ? 'bg-cyan-600' : 'border-cyan-100 text-cyan-400'}`}
         >
            <Users className="h-4 w-4 mr-2" /> Consultores
         </Button>
         <Button 
            variant={activeTab === "billing" ? "default" : "outline"} 
            onClick={() => handleTabChange("billing")}
            className={`rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-sm ${activeTab === "billing" ? 'bg-violet-600' : 'border-violet-100 text-violet-400'}`}
         >
            <CreditCard className="h-4 w-4 mr-2" /> Billing
         </Button>
         <Button 
            variant={activeTab === "knowledge" ? "default" : "outline"}
            onClick={() => handleTabChange("knowledge")} 
            className={`rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-sm ${activeTab === "knowledge" ? 'bg-rose-600' : 'border-rose-100 text-rose-400'}`}
         >
            <BrainCircuit className="h-4 w-4 mr-2" /> Alimentação Cerebral (RAG)
         </Button>
         <Button 
            variant={activeTab === "marketplace" ? "default" : "outline"}
            onClick={() => handleTabChange("marketplace")} 
            className={`rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-sm ${activeTab === "marketplace" ? 'bg-emerald-600' : 'border-emerald-100 text-emerald-500'}`}
         >
            <Globe2 className="h-4 w-4 mr-2" /> Marketplace ODS/ESG
         </Button>
         <Button 
            variant={activeTab === "gazettes" ? "default" : "outline"}
            onClick={() => { handleTabChange("gazettes"); if (gazetteAlerts.length === 0) loadGazettes(); }} 
            className={`rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-sm ${activeTab === "gazettes" ? 'bg-amber-600' : 'border-amber-100 text-amber-500'}`}
         >
            <Newspaper className="h-4 w-4 mr-2" /> Monitor D.O.
         </Button>
         <Button 
            variant={activeTab === "credentials" ? "default" : "outline"}
            onClick={() => handleTabChange("credentials")} 
            className={`rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-sm ${activeTab === "credentials" ? 'bg-slate-800' : 'border-slate-100 text-slate-500'}`}
         >
            <Key className="h-4 w-4 mr-2" /> Credenciais APIs
         </Button>
         <Button 
            variant={activeTab === "teachers" ? "default" : "outline"}
            onClick={() => handleTabChange("teachers")} 
            className={`rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-sm ${activeTab === "teachers" ? 'bg-indigo-600' : 'border-indigo-100 text-indigo-500'}`}
         >
            <Users className="h-4 w-4 mr-2" /> RH & Ponto (Mapa)
         </Button>
         <Button 
            variant={activeTab === "resources" ? "default" : "outline"}
            onClick={() => handleTabChange("resources")} 
            className={`rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-sm ${activeTab === "resources" ? 'bg-emerald-600' : 'border-emerald-100 text-emerald-500'}`}
         >
            <Landmark className="h-4 w-4 mr-2" /> Painel Executivo (Recursos)
         </Button>
           </>
         )}

         {isConsultor && (
           <>
             <Button variant={activeTab === "painel-consultor" ? "default" : "outline"} onClick={() => handleTabChange("painel-consultor")} className={`rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-sm ${activeTab === "painel-consultor" ? 'bg-indigo-600' : 'border-indigo-100 text-indigo-400'}`}>
                <LayoutDashboard className="h-4 w-4 mr-2" /> Visão Geral
             </Button>
             <Button variant={activeTab === "meus-municipios" ? "default" : "outline"} onClick={() => handleTabChange("meus-municipios")} className={`rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-sm ${activeTab === "meus-municipios" ? 'bg-emerald-600' : 'border-emerald-100 text-emerald-500'}`}>
                <MapPin className="h-4 w-4 mr-2" /> Meus Municípios
             </Button>
             <Button variant={activeTab === "implantacao" ? "default" : "outline"} onClick={() => handleTabChange("implantacao")} className={`rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-sm ${activeTab === "implantacao" ? 'bg-rose-600' : 'border-rose-100 text-rose-400'}`}>
                <BarChart3 className="h-4 w-4 mr-2" /> Implantação
             </Button>
             <Button variant={activeTab === "relatorios" ? "default" : "outline"} onClick={() => handleTabChange("relatorios")} className={`rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-sm ${activeTab === "relatorios" ? 'bg-amber-600' : 'border-amber-100 text-amber-500'}`}>
                <FileText className="h-4 w-4 mr-2" /> Relatórios
             </Button>
             <Button variant={activeTab === "suporte" ? "default" : "outline"} onClick={() => handleTabChange("suporte")} className={`rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-sm ${activeTab === "suporte" ? 'bg-slate-800' : 'border-slate-100 text-slate-500'}`}>
                <HelpCircle className="h-4 w-4 mr-2" /> Suporte
             </Button>
           </>
         )}
      </div>

      {/* Área: FRANQUIAS E MÚLTIPLAS PREFEITURAS */}
      {activeTab === "franchises" && !isConsultor && (
         <div className="space-y-6 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
               <Card className="border-indigo-100/50 shadow-sm bg-indigo-50/50">
                  <CardHeader className="pb-2">
                     <CardDescription className="text-[10px] uppercase font-black tracking-widest text-indigo-500/70 flex justify-between items-center">Consultores Ativos <Network className="h-3 w-3"/></CardDescription>
                     <CardTitle className="text-3xl font-black text-indigo-950">14</CardTitle>
                  </CardHeader>
               </Card>
               <Card className="border-emerald-100/50 shadow-sm bg-emerald-50/50">
                  <CardHeader className="pb-2">
                     <CardDescription className="text-[10px] uppercase font-black tracking-widest text-emerald-600/70 flex justify-between items-center">Receita Corrente MRR <CreditCard className="h-3 w-3"/></CardDescription>
                     <CardTitle className="text-3xl font-black text-emerald-600 mt-1">R$ 145.200</CardTitle>
                  </CardHeader>
               </Card>
            </div>

            <div className="my-8">
               <ComplianceConfrontationCard 
                 title="Demonstrativo de Conformidade"
                 externalStatus="Regular"
                 localStatus="Regular"
                 onResolve={() => {}}
               />
            </div>

            <h2 className="text-lg font-black uppercase text-slate-800 tracking-tight mt-8 mb-4">Líderes de Operação e Cotas B2B</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
               {/* Consultor 1 */}
               <Card className="border-indigo-100 hover:shadow-md transition-shadow overflow-hidden">
                  <div className="p-6 flex flex-col h-full bg-white">
                     <div className="flex justify-between items-start mb-6">
                        <div className="flex items-center gap-4">
                           <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center font-black text-xl">CM</div>
                           <div>
                              <h3 className="text-lg font-black text-indigo-950">Consultoria Matos S.A</h3>
                              <p className="text-xs text-slate-500 font-medium">Franquia ID: fq-9278</p>
                           </div>
                        </div>
                        <Badge className="bg-emerald-50 text-emerald-600 border-none font-black uppercase tracking-widest text-[9px]">Operante</Badge>
                     </div>

                     <div className="space-y-4 mb-6 flex-1">
                        <div>
                           <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                              <span>Cota: Municípios Liberados</span>
                              <span className="text-rose-500">4 / 4 (Esgotado)</span>
                           </div>
                           <Progress value={100} className="h-2 [&>div]:bg-rose-500" />
                        </div>
                        <div>
                           <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                              <span>Cota de Execução de IA (JEPA)</span>
                              <span>21.400 / 50.000 requisições</span>
                           </div>
                           <Progress value={42} className="h-2 [&>div]:bg-indigo-500" />
                        </div>
                     </div>

                     <Button onClick={unlockQuotas} className="w-full h-12 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black uppercase tracking-widest text-xs border border-indigo-200">
                        <CreditCard className="h-4 w-4 mr-2" /> Vender Upgrade de Cota via PIX
                     </Button>
                  </div>
               </Card>

               {/* Consultor 2 */}
               <Card className="border-slate-100 hover:shadow-md transition-shadow overflow-hidden opacity-80">
                  <div className="p-6 flex flex-col h-full bg-slate-50">
                     <div className="flex justify-between items-start mb-6">
                        <div className="flex items-center gap-4">
                           <div className="w-14 h-14 bg-slate-200 text-slate-500 rounded-2xl flex items-center justify-center font-black text-xl">GR</div>
                           <div>
                              <h3 className="text-lg font-black text-slate-700">GovernTech Nordeste</h3>
                              <p className="text-xs text-slate-500 font-medium">Franquia ID: fq-1102</p>
                           </div>
                        </div>
                        <Badge className="bg-amber-50 text-amber-600 border-none font-black uppercase tracking-widest text-[9px]">Em Implantação</Badge>
                     </div>

                     <div className="space-y-4 mb-6 flex-1">
                        <div>
                           <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                              <span>Cota: Municípios Liberados</span>
                              <span>1 / 10 Disponíveis</span>
                           </div>
                           <Progress value={10} className="h-2 [&>div]:bg-emerald-500" />
                        </div>
                     </div>
                     <Button variant="outline" className="w-full h-12 font-black uppercase tracking-widest text-xs border-slate-300 text-slate-600 cursor-not-allowed">
                        Com base livre
                     </Button>
                  </div>
               </Card>
            </div>
         </div>
      )}

      {/* Área: ALIMENTAÇÃO RAG (KNOWLEDGE BASE) */}
      {activeTab === "knowledge" && (
         <div className="space-y-6 animate-in fade-in duration-500">
            <div className="bg-rose-50 border border-border/50 p-6 rounded-3xl">
               <h3 className="text-lg font-black text-rose-900 flex items-center gap-2 uppercase tracking-tight"><HardDrive className="h-5 w-5 text-rose-600" /> Banco de Embeddings (JEPA)</h3>
               <p className="text-sm font-medium text-rose-700/80 mt-1">Carregue manuais do FNDE, resoluções normativas e apostilas de gestão. O Back-end usará o <strong>pgvector</strong> do Supabase para transformar o texto em representações matemáticas para nutrir a inteligência Preditiva (Lei 11) de todo o Brasil.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
               <div className="bg-white border rounded-3xl p-6 shadow-sm">
                  <h4 className="font-black text-sm uppercase tracking-widest text-slate-800 mb-4">Adição Oficial na Base</h4>
                  
                  <div className="space-y-4">
                     <div>
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Título da Norma/Manual</label>
                        <Input placeholder="Ex: Cartilha PDDE Campo 2026.pdf" className="h-12 bg-slate-50 border-slate-200" />
                     </div>
                     
                     <div className={`w-full h-40 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center transition-colors ${simulatedUpload ? 'border-rose-500 bg-rose-50' : 'border-rose-200 bg-rose-50/30 hover:border-rose-400 cursor-pointer'}`}>
                        {simulatedUpload ? (
                           <div className="w-full px-12 text-center">
                              <Network className="h-8 w-8 mx-auto text-rose-500 animate-pulse mb-3" />
                              <Progress value={progress} className="h-2 [&>div]:bg-rose-500" />
                              <p className="text-xs font-black text-rose-700 uppercase tracking-widest mt-3">Vetorizando e Injetando... {progress}%</p>
                           </div>
                        ) : (
                           <>
                              <UploadCloud className="h-10 w-10 text-rose-300 mb-2" />
                              <span className="text-sm font-bold text-slate-600">Arraste o PDF do MEC/FNDE para extração vetorial</span>
                           </>
                        )}
                     </div>

                     <Button disabled={simulatedUpload} onClick={startEmbeddingProcess} className={`w-full h-14 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black text-xs tracking-widest uppercase shadow-xl shadow-rose-900/20`}>
                        <Key className="h-4 w-4 mr-2" /> Atualizar Sinapses Nacionais
                     </Button>
                  </div>
               </div>

               <div className="bg-slate-950 rounded-3xl p-6 shadow-xl relative overflow-hidden flex flex-col">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl" />
                  <h4 className="font-black text-sm uppercase tracking-widest text-indigo-400 mb-4 relative z-10 flex items-center gap-2"><Network className="h-4 w-4"/> Memória Viva Ativa (pgvector)</h4>
                  
                  <div className="flex-1 space-y-3 relative z-10 overflow-y-auto max-h-[300px]">
                     <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
                        <div className="flex justify-between items-start">
                           <h5 className="text-sm font-bold text-white">Manual FUNDEB 2026.pdf</h5>
                           <Badge className="bg-emerald-500/20 text-emerald-400 border-none text-[9px] uppercase tracking-widest">1,402 Embeddings</Badge>
                        </div>
                        <p className="text-xs text-slate-400 mt-2 font-medium truncate">Hash: a8f9cde24b... • Ativo desde Fev/26</p>
                     </div>
                     <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
                        <div className="flex justify-between items-start">
                           <h5 className="text-sm font-bold text-white">Metas ODS Cingapura.pdf</h5>
                           <Badge className="bg-emerald-500/20 text-emerald-400 border-none text-[9px] uppercase tracking-widest">840 Embeddings</Badge>
                        </div>
                        <p className="text-xs text-slate-400 mt-2 font-medium truncate">Hash: b221fda90a... • Ativo desde Mar/26</p>
                     </div>
                     <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
                        <div className="flex justify-between items-start">
                           <h5 className="text-sm font-bold text-white">Cartilha_Inclusao_MEC.pdf</h5>
                           <Badge className="bg-amber-500/20 text-amber-400 border-none text-[9px] uppercase tracking-widest">Processando...</Badge>
                        </div>
                     </div>
                  </div>
               </div>
            </div>
         </div>
      )}

      {/* ABA: MARKETPLACE ODS/ESG */}
      {activeTab === "marketplace" && (
        <div className="animate-in fade-in duration-500 space-y-6">
          <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-3xl flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black text-emerald-900 uppercase tracking-tight flex items-center gap-2">
                <Globe2 className="h-5 w-5 text-emerald-600" /> Biblioteca de Projetos ODS/ESG
              </h3>
              <p className="text-sm text-emerald-700 mt-1 max-w-xl">
                Gerencie os projetos de prateleira disponíveis para seus consultores. Edite templates, defina valores e gere dossiês oficiais mimetizados prontos para o FNDE/MEC.
              </p>
            </div>
            <Button
              onClick={() => setShowMarketplace(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase text-xs tracking-widest px-8 h-12 rounded-xl shadow-xl shadow-emerald-900/20"
            >
              <Globe2 className="h-4 w-4 mr-2" /> Abrir Marketplace
            </Button>
          </div>
        </div>
      )}

      {/* ABA: MONITOR D.O. */}
      {activeTab === "gazettes" && (
        <div className="animate-in fade-in duration-500 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black text-amber-900 uppercase tracking-tight flex items-center gap-2">
                <Newspaper className="h-5 w-5 text-amber-600" /> Monitor do Diário Oficial
              </h3>
              <p className="text-sm text-amber-700">Querido Diário (OKBR) · Atualização em tempo real · Alertas WhatsApp</p>
            </div>
            <Button onClick={loadGazettes} disabled={loadingGazettes} className="bg-amber-600 hover:bg-amber-700 text-white font-black text-xs uppercase tracking-widest h-10 rounded-xl">
              {loadingGazettes ? "Escaneando D.O..." : "Atualizar Agora"}
            </Button>
          </div>

          <div className="space-y-3">
            {loadingGazettes && (
              <div className="h-24 flex items-center justify-center">
                <div className="flex items-center gap-3 text-amber-600">
                  <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs font-black uppercase tracking-widest animate-pulse">Escaneando Diários Oficiais...</span>
                </div>
              </div>
            )}
            {!loadingGazettes && gazetteAlerts.map((alert) => (
              <div key={alert.id} className={`p-5 rounded-2xl border-l-4 flex items-start justify-between gap-4 ${
                alert.severity === "opportunity" ? "bg-emerald-50 border-emerald-500" :
                alert.severity === "urgent" ? "bg-red-50 border-red-500" :
                "bg-slate-50 border-slate-300"
              }`}>
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    {alert.severity === "opportunity" && <Badge className="bg-emerald-100 text-emerald-700 border-none text-[9px] font-black uppercase">🏆 Oportunidade</Badge>}
                    {alert.severity === "urgent" && <Badge className="bg-red-100 text-red-700 border-none text-[9px] font-black uppercase">🚨 Urgente</Badge>}
                    {alert.severity === "info" && <Badge className="bg-slate-100 text-slate-600 border-none text-[9px] font-black uppercase">📰 Informativo</Badge>}
                    <span className="text-[10px] text-slate-400 font-bold">{alert.date}</span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{alert.summary}</p>
                  <div className="flex gap-1 flex-wrap mt-2">
                    {alert.keywords.map(k => (
                      <Badge key={k} variant="outline" className="text-[8px] font-black uppercase bg-white">{k}</Badge>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button size="sm" variant="outline" className="h-8 font-black text-[9px] uppercase border-amber-200 text-amber-700"
                    onClick={() => toast.success("Alerta enviado via WhatsApp para o Master.")}
                  >
                    <Bell className="h-3 w-3 mr-1" /> Alertar
                  </Button>
                  <Button size="sm" variant="outline" className="h-8 font-black text-[9px] uppercase" asChild>
                    <a href={alert.link} target="_blank" rel="noreferrer">
                      <ExternalLink className="h-3 w-3 mr-1" /> Abrir
                    </a>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA: CREDENCIAIS */}
      {activeTab === "credentials" && (
        <div className="animate-in fade-in duration-500">
          <CredentialVault open={true} onOpenChange={() => {}} />
        </div>
      )}

      {/* ABA: RH E PROFESSORES */}
      {activeTab === "teachers" && (
        <div className="animate-in fade-in duration-500">
          <TeacherAttendanceDashboard />
        </div>
      )}

      {/* ABA: MAPA DE RECURSOS ESCOLARES */}
      {activeTab === "resources" && (
        <div className="animate-in fade-in duration-500">
          <SchoolResourcesMap />
        </div>
      )}

      {/* ABA: CONSULTORES */}
      {!isConsultor && activeTab === "consultores" && (
        <div className="space-y-6 animate-in fade-in duration-500">
           <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Gestão de Consultores</h3>
              <Button className="bg-cyan-600 hover:bg-cyan-700 text-white font-black text-xs uppercase tracking-widest h-10 rounded-xl">
                 <Users className="h-4 w-4 mr-2" /> Novo Consultor
              </Button>
           </div>

           <Card className="border-slate-100 overflow-hidden">
              <div className="overflow-x-auto">
                 <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-100">
                       <tr>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Consultor</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Região</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Municípios</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Status</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Performance</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500 text-right">Ações</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                       {[
                          { name: "Carlos Matos", email: "carlos@matos.com", region: "Sudeste", munis: 4, status: "Ativo", perf: 92 },
                          { name: "Ana Beatriz", email: "ana.b@govtech.com", region: "Nordeste", munis: 1, status: "Atenção", perf: 65 },
                          { name: "Ricardo Silva", email: "ricardo@sul.com", region: "Sul", munis: 8, status: "Ativo", perf: 98 },
                          { name: "Juliana Costa", email: "j.costa@tech.com", region: "Centro-Oeste", munis: 2, status: "Inativo", perf: 0 },
                       ].map((consultor, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                             <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                   <div className="w-8 h-8 rounded-lg bg-cyan-100 text-cyan-600 flex items-center justify-center font-black text-xs">
                                      {consultor.name[0]}
                                   </div>
                                   <div>
                                      <p className="text-sm font-black text-slate-800">{consultor.name}</p>
                                      <p className="text-[10px] font-bold text-slate-400">{consultor.email}</p>
                                   </div>
                                </div>
                             </td>
                             <td className="px-6 py-4">
                                <Badge variant="outline" className="text-[9px] font-black uppercase border-slate-200 text-slate-500">{consultor.region}</Badge>
                             </td>
                             <td className="px-6 py-4">
                                <span className="text-sm font-black text-slate-700">{consultor.munis}</span>
                             </td>
                             <td className="px-6 py-4">
                                <Badge className={`border-none font-black uppercase text-[9px] ${
                                   consultor.status === 'Ativo' ? 'bg-emerald-50 text-emerald-600' :
                                   consultor.status === 'Atenção' ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-400'
                                }`}>
                                   {consultor.status}
                                </Badge>
                             </td>
                             <td className="px-6 py-4">
                                <div className="flex items-center gap-2">
                                   <Progress value={consultor.perf} className="h-1.5 w-24 [&>div]:bg-cyan-500" />
                                   <span className="text-[10px] font-black text-slate-500">{consultor.perf}%</span>
                                </div>
                             </td>
                             <td className="px-6 py-4 text-right">
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-400 hover:text-cyan-600">
                                   <ExternalLink className="h-4 w-4" />
                                </Button>
                             </td>
                          </tr>
                       ))}
                    </tbody>
                 </table>
              </div>
           </Card>
        </div>
      )}

      {/* ABA: BILLING */}
      {!isConsultor && activeTab === "billing" && (
        <div className="space-y-6 animate-in fade-in duration-500">
           <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Faturamento & Cobrança</h3>
              <div className="flex gap-2">
                 <Button variant="outline" className="border-slate-200 font-black text-xs uppercase tracking-widest h-10 rounded-xl">
                    <FileDown className="h-4 w-4 mr-2" /> Exportar Relatório
                 </Button>
                 <Button className="bg-violet-600 hover:bg-violet-700 text-white font-black text-xs uppercase tracking-widest h-10 rounded-xl">
                    Configurações Asaas
                 </Button>
              </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="bg-violet-50 border-violet-100">
                 <CardHeader className="pb-2">
                    <CardDescription className="text-[10px] uppercase font-black tracking-widest text-violet-600/70">MRR (Recorrência Mensal)</CardDescription>
                    <CardTitle className="text-3xl font-black text-violet-950">R$ 145.200</CardTitle>
                 </CardHeader>
                 <CardContent>
                    <div className="flex items-center gap-1 text-emerald-600 font-black text-xs">
                       <Sparkles className="h-3 w-3" /> +12% vs mês anterior
                    </div>
                 </CardContent>
              </Card>
              <Card className="bg-emerald-50 border-emerald-100">
                 <CardHeader className="pb-2">
                    <CardDescription className="text-[10px] uppercase font-black tracking-widest text-emerald-600/70">Inadimplência</CardDescription>
                    <CardTitle className="text-3xl font-black text-emerald-950">1.4%</CardTitle>
                 </CardHeader>
                 <CardContent>
                    <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Abaixo da meta (3.0%)</div>
                 </CardContent>
              </Card>
              <Card className="bg-indigo-50 border-indigo-100">
                 <CardHeader className="pb-2">
                    <CardDescription className="text-[10px] uppercase font-black tracking-widest text-indigo-600/70">CAC Médio</CardDescription>
                    <CardTitle className="text-3xl font-black text-indigo-950">R$ 1.240</CardTitle>
                 </CardHeader>
                 <CardContent>
                    <div className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Payback em 2.4 meses</div>
                 </CardContent>
              </Card>
           </div>

           <Card className="border-slate-100 p-8">
              <h4 className="text-sm font-black uppercase tracking-widest text-slate-800 mb-6 flex items-center gap-2">
                 <CreditCard className="h-4 w-4 text-violet-600" /> Fluxo de Caixa Recente
              </h4>
              <div className="h-64 flex items-end gap-2 pb-4">
                 {[45, 52, 48, 61, 55, 70, 68, 75, 82, 80, 85, 95].map((val, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
                       <div className="w-full bg-violet-100 rounded-t-lg group-hover:bg-violet-500 transition-all cursor-pointer relative" style={{ height: `${val}%` }}>
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[8px] font-black px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                             R$ {val}k
                          </div>
                       </div>
                       <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">{['J','F','M','A','M','J','J','A','S','O','N','D'][i]}</span>
                    </div>
                 ))}
              </div>
           </Card>
        </div>
      )}

      {/* TABS DO CONSULTOR */}
      {isConsultor && activeTab === "painel-consultor" && (
         <div className="space-y-6 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
               <Card className="border-indigo-100/50 shadow-sm bg-indigo-50/50">
                  <CardHeader className="pb-2">
                     <CardDescription className="text-[10px] uppercase font-black tracking-widest text-indigo-500/70 flex justify-between items-center">Municípios Operantes <MapPin className="h-3 w-3"/></CardDescription>
                     <CardTitle className="text-3xl font-black text-indigo-950">4</CardTitle>
                  </CardHeader>
               </Card>
               <Card className="border-emerald-100/50 shadow-sm bg-emerald-50/50">
                  <CardHeader className="pb-2">
                     <CardDescription className="text-[10px] uppercase font-black tracking-widest text-emerald-600/70 flex justify-between items-center">Taxa de Adoção <BarChart3 className="h-3 w-3"/></CardDescription>
                     <CardTitle className="text-3xl font-black text-emerald-600 mt-1">92%</CardTitle>
                  </CardHeader>
               </Card>
               <Card className="border-amber-100/50 shadow-sm bg-amber-50/50">
                  <CardHeader className="pb-2">
                     <CardDescription className="text-[10px] uppercase font-black tracking-widest text-amber-600/70 flex justify-between items-center">Tickets de Suporte <HelpCircle className="h-3 w-3"/></CardDescription>
                     <CardTitle className="text-3xl font-black text-amber-600 mt-1">12 abertos</CardTitle>
                  </CardHeader>
               </Card>
            </div>
            
            <div className="bg-white border rounded-3xl p-6 shadow-sm">
               <h3 className="text-lg font-black text-slate-800 mb-4">Bem-vindo, Consultor</h3>
               <p className="text-slate-500 text-sm">Selecione uma das guias acima para gerenciar a implantação e acompanhar seus municípios.</p>
            </div>
         </div>
      )}

      {isConsultor && activeTab === "meus-municipios" && (
        <div className="space-y-6 animate-in fade-in duration-500">
           <div className="flex justify-between items-center mb-2">
              <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Municípios Sob Gestão</h3>
              <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest h-10 rounded-xl">
                 <Building2 className="h-4 w-4 mr-2" /> Adicionar Município
              </Button>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                 { name: "Sertãozinho do Oeste", state: "SP", schools: 42, students: 12400, health: 94, status: "Operante", color: "emerald" },
                 { name: "Nova Esperança", state: "PR", schools: 18, students: 5200, health: 88, status: "Operante", color: "emerald" },
                 { name: "Vila Real", state: "MG", schools: 25, students: 8100, health: 72, status: "Implantando", color: "amber" },
                 { name: "Porto Seguro", state: "BA", schools: 56, students: 18900, health: 91, status: "Operante", color: "emerald" },
              ].map((muni, idx) => (
                 <Card key={idx} className="border-slate-100 hover:shadow-xl transition-all duration-300 group overflow-hidden">
                    <div className={`h-2 w-full bg-${muni.color}-500`} />
                    <CardHeader className="pb-2">
                       <div className="flex justify-between items-start">
                          <div>
                             <CardTitle className="text-lg font-black text-slate-800 group-hover:text-indigo-600 transition-colors">{muni.name}</CardTitle>
                             <CardDescription className="text-xs font-bold text-slate-400">{muni.state} • Brasil</CardDescription>
                          </div>
                          <Badge className={`bg-${muni.color}-50 text-${muni.color}-600 border-none font-black uppercase text-[9px] tracking-widest`}>
                             {muni.status}
                          </Badge>
                       </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                       <div className="grid grid-cols-2 gap-4 py-2 border-y border-slate-50">
                          <div>
                             <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Escolas</p>
                             <p className="text-sm font-black text-slate-700">{muni.schools}</p>
                          </div>
                          <div>
                             <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Alunos</p>
                             <p className="text-sm font-black text-slate-700">{muni.students.toLocaleString()}</p>
                          </div>
                       </div>
                       
                       <div className="space-y-1">
                          <div className="flex justify-between items-center">
                             <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Saúde de Dados</span>
                             <span className={`text-xs font-black text-${muni.color}-600`}>{muni.health}%</span>
                          </div>
                          <Progress value={muni.health} className={`h-1.5 [&>div]:bg-${muni.color}-500`} />
                       </div>
                       
                       <Button variant="outline" className="w-full h-10 font-black uppercase text-[10px] tracking-widest border-slate-200 text-slate-600 group-hover:bg-indigo-50 group-hover:text-indigo-600 group-hover:border-indigo-100 transition-all">
                          Acessar Prefeitura <ChevronRight className="h-3 w-3 ml-2" />
                       </Button>
                    </CardContent>
                 </Card>
              ))}
           </div>
        </div>
      )}

      {isConsultor && activeTab === "implantacao" && (
        <div className="space-y-6 animate-in fade-in duration-500">
           <div className="bg-white border rounded-[2rem] p-8 shadow-sm relative overflow-hidden">
              <div className="relative z-10">
                 <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight mb-2">Checklist de Implantação</h3>
                 <p className="text-slate-500 text-sm max-w-2xl mb-8">Acompanhe o progresso técnico e pedagógico dos novos municípios que estão entrando na rede SigEscolar.</p>
                 
                 <div className="space-y-8">
                    {[
                       { muni: "Vila Real", step: "Carga de Dados", progress: 65, tasks: ["Importação de Alunos", "Vínculo de Turmas", "Configuração de Calendário"] },
                       { muni: "Monte Alto (Novo)", step: "Configuração Inicial", progress: 20, tasks: ["Criação de Tenants", "Setup de DNS", "Treinamento Master"] },
                    ].map((item, idx) => (
                       <div key={idx} className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
                          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                             <div>
                                <h4 className="text-lg font-black text-slate-800">{item.muni}</h4>
                                <p className="text-xs font-bold text-indigo-500 uppercase tracking-widest">{item.step}</p>
                             </div>
                             <div className="text-right">
                                <span className="text-2xl font-black text-indigo-600">{item.progress}%</span>
                                <Progress value={item.progress} className="w-40 h-2 mt-1 [&>div]:bg-indigo-600" />
                             </div>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                             {item.tasks.map((task, tidx) => (
                                <div key={tidx} className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200">
                                   <div className={`w-5 h-5 rounded-full flex items-center justify-center ${tidx === 0 && idx === 0 ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-300'}`}>
                                      {tidx === 0 && idx === 0 ? <ShieldCheck className="h-3 w-3" /> : <div className="w-2 h-2 bg-slate-300 rounded-full" />}
                                   </div>
                                   <span className={`text-[11px] font-black uppercase tracking-tight ${tidx === 0 && idx === 0 ? 'text-slate-800' : 'text-slate-400'}`}>{task}</span>
                                </div>
                             ))}
                          </div>
                       </div>
                    ))}
                 </div>
              </div>
           </div>
        </div>
      )}

      {isConsultor && activeTab === "relatorios" && (
        <div className="space-y-6 animate-in fade-in duration-500">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-slate-100">
                 <CardHeader>
                    <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-500">Performance de Adoção</CardTitle>
                 </CardHeader>
                 <CardContent className="h-64 flex items-center justify-center">
                    <div className="text-center">
                       <BarChart3 className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                       <p className="text-xs font-bold text-slate-400 uppercase">Gráfico de Crescimento (Mock)</p>
                    </div>
                 </CardContent>
              </Card>
              <Card className="border-slate-100">
                 <CardHeader>
                    <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-500">Uso de Recursos Federais</CardTitle>
                 </CardHeader>
                 <CardContent className="h-64 flex items-center justify-center">
                    <div className="text-center">
                       <CreditCard className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                       <p className="text-xs font-bold text-slate-400 uppercase">Eficiência de Repasses (Mock)</p>
                    </div>
                 </CardContent>
              </Card>
           </div>
        </div>
      )}

      {isConsultor && activeTab === "suporte" && (
        <div className="space-y-6 animate-in fade-in duration-500">
           <div className="bg-white border rounded-[2rem] p-8 shadow-sm">
              <div className="flex justify-between items-center mb-8">
                 <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Chamados de Suporte</h3>
                 <Button variant="outline" className="border-slate-200 font-black text-xs uppercase tracking-widest">Ver Histórico</Button>
              </div>
              
              <div className="space-y-4">
                 {[
                    { id: "TKT-9281", muni: "Sertãozinho", subject: "Erro na exportação do Censo Escolar", priority: "Alta", status: "Aberto", time: "2h atrás" },
                    { id: "TKT-9275", muni: "Nova Esperança", subject: "Dúvida sobre fechamento de notas", priority: "Média", status: "Em Atendimento", time: "5h atrás" },
                    { id: "TKT-9260", muni: "Vila Real", subject: "Lentidão no carregamento do mapa", priority: "Baixa", status: "Resolvido", time: "1 dia atrás" },
                 ].map((tkt, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 rounded-2xl border border-slate-50 hover:bg-slate-50 transition-colors">
                       <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-[10px] ${tkt.status === 'Resolvido' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                             {tkt.id.split("-")[1]}
                          </div>
                          <div>
                             <h4 className="text-sm font-black text-slate-800">{tkt.subject}</h4>
                             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{tkt.muni} • {tkt.time}</p>
                          </div>
                       </div>
                       <Badge className={`border-none font-black uppercase text-[8px] tracking-widest ${tkt.priority === 'Alta' ? 'bg-red-50 text-red-600' : tkt.priority === 'Média' ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-500'}`}>
                          {tkt.priority}
                       </Badge>
                    </div>
                 ))}
              </div>
              
              <Button className="w-full mt-8 h-12 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-xs tracking-widest rounded-xl">
                 Abrir Novo Chamado com a Matriz
              </Button>
           </div>
        </div>
      )}

      {/* MARKETPLACE MODAL */}
      <ODSProjectMarketplace open={showMarketplace} onOpenChange={setShowMarketplace} />
    </div>
  );
}
