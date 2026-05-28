import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  useDashboardStats,
  useAttendanceStats,
  useEvasionRate } from "@/hooks/useDashboardData";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Users, Building2, TrendingUp, Sparkles, CalendarDays, 
  ShieldCheck, LayoutDashboard, Database, ArrowRight,
  Clock, CheckCircle2, AlertTriangle, AlertCircle, PieChart as LineChart, Target, Fingerprint, Globe, Leaf, Atom,
  FileVideo, Presentation, Crown, Shield, Scale,
  FileText, Banknote, Landmark, Award,
  Rocket, Zap, Infinity as InfinityIcon, Activity, Newspaper, 
  RefreshCcw as IterationIcon, Zap as ZapIcon 
} from "lucide-react";
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, 
  Tooltip as RechartsTooltip, Cell, PieChart, Pie,
  Radar, RadarChart, PolarGrid,
  PolarAngleAxis } from "recharts";
import { futureRoadmap } from "@/config/futureRoadmap";
import { marketIntelligenceService } from "@/services/market/marketIntelligenceService";

import { gammaApiService } from "@/services/ai/gammaApiService";
import { perigonService } from "@/services/ai/perigonService";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { PageTransition } from "@/components/ui/page-transition";
import { TooltipProvider, Tooltip as UITooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { MetricKPICard } from "@/components/dashboard/MetricKPICard";
import { govPlatformsService } from "@/services/gov/govPlatformsService";
import ClimateAlertWidget from "@/components/dashboard/ClimateAlertWidget";
import PnaePassivoMonitorWidget from "@/components/gov/PnaePassivoMonitorWidget";
import BbGestaoAgilExportButton from "@/components/gov/BbGestaoAgilExportButton";
import { GovBrSignatureSimulator } from "@/components/gov/GovBrSignatureSimulator";
import { useGodModeStore } from "@/stores/useGodModeStore";

const freqDays = [
  { dia: "Seg", pct: 92 },
  { dia: "Ter", pct: 88 },
  { dia: "Qua", pct: 95 },
  { dia: "Qui", pct: 87 },
  { dia: "Sex", pct: 91 },
];

const donutData = [
  { name: "Aprovados", value: 71, color: "#10B981" },
  { name: "Recuperação", value: 18, color: "#F59E0B" },
  { name: "Reprovados", value: 7, color: "#EF4444" },
  { name: "Transferidos", value: 4, color: "#6366F1" },
];

const municipalSkillData = [
  { subject: 'Liderança', A: 85, fullMark: 100 },
  { subject: 'Comunicação', A: 92, fullMark: 100 },
  { subject: 'Empatia', A: 78, fullMark: 100 },
  { subject: 'Resiliência', A: 88, fullMark: 100 },
  { subject: 'Colaboração', A: 95, fullMark: 100 },
  { subject: 'Inovação', A: 72, fullMark: 100 },
];

const kanbanCards = {
  todo: [
    { title: "Homologar LDO 2027 — Eixo Educação", tag: "ESTRATÉGICO", tagColor: "bg-amber-500/10 text-amber-600", due: "4 dias", avatars: ["SQ"] },
    { title: "Auditoria FNDE: Preparar Documentação PNAE", tag: "COMPLIANCE", tagColor: "bg-rose-500/10 text-rose-600", due: "6 dias", avatars: ["AL"] },
  ],
  progress: [
    { title: "Expansão de Creches: Licitação em Curso", tag: "OBRAS", tagColor: "bg-blue-500/10 text-blue-600", due: "12 dias", avatars: ["AS", "PT"] },
    { title: "Relatório Quadrimestral TCM-BA", tag: "FISCAL", tagColor: "bg-emerald-500/10 text-emerald-600", due: "Hoje", avatars: ["SQ"] },
  ],
  done: [
    { title: "Repasse FUNDEB: Parcela 04/2026", tag: "FINANCEIRO", tagColor: "bg-emerald-500/10 text-emerald-600", due: "Concluído", avatars: ["MR"] },
  ],
};

function AvatarStack({ initials }: { initials: string[] }) {
  return (
    <div className="flex -space-x-2">
      {initials.map((ini, i) => (
        <div key={i} className="h-6 w-6 rounded-full border-2 border-white bg-primary/10 text-[9px] font-bold text-primary flex items-center justify-center">
          {ini}
        </div>
      ))}
    </div>
  );
}

export default function AltaGestaoPage() {
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();
  const { profile } = useAuth();
  const { modules } = useGodModeStore();
  
  const { data: stats } = useDashboardStats(currentYear);
  const { data: attendance } = useAttendanceStats(currentYear);
  const { data: evasion } = useEvasionRate(currentYear);

  const [isPresentationMode, setIsPresentationMode] = useState(false);

  const togglePresentation = () => {
    if (!isPresentationMode) {
      document.documentElement.requestFullscreen().catch(e => {
        console.error("Fullscreen error", e);
      });
    } else {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      }
    }
    setIsPresentationMode(!isPresentationMode);
  };

  const avgFrequency = attendance?.avgFrequency ?? 91;
  const totalStudents = stats?.totalStudents ?? 14382;
  const activeSchools = stats?.activeSchools ?? 23;
  const studentsAtRisk = evasion?.evaded ?? 47;

  // INTEGRAÇÃO PERIGON: Global Market Pulse para Liderança
  const { data: perigonBriefing, isLoading: loadingBriefing } = useQuery({
    queryKey: ["perigon-briefing"],
    queryFn: () => perigonService.fetchEducationalBriefing()
  });

  const [isGeneratingGamma, setIsGeneratingGamma] = useState(false);

  const handleGammaExport = async () => {
    setIsGeneratingGamma(true);
    toast.info("Iniciando geração de apresentação via Gamma AI...", {
      description: "Traduzindo dados de Qualidade Letiva para o conselho de classe.",
    });
    
    try {
      const response = await gammaApiService.generatePresentation(
        "Relatório de Qualidade Letiva — Santa Quitéria 2026", 
        10
      );
      toast.success("Apresentação Gamma Concluída!", {
        description: "O documento de 'Alta Fidelidade' está pronto para visualização.",
        action: {
          label: "Ver Slides",
          onClick: () => window.open(response.gammaUrl, "_blank"),
        },
      });
    } catch (error) {
      toast.error("Erro ao conectar com Gamma API");
    } finally {
      setIsGeneratingGamma(false);
    }
  };

  return (
    <PageTransition>
      <div className="space-y-10 pb-12 animate-in fade-in duration-700 max-w-[1600px] mx-auto">
        
        {/* Sala de Situação — Exclusive Strategic Header */}
        <div className="bg-slate-950 rounded-[3.5rem] p-10 text-white relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 mx-4 md:mx-0 transition-all duration-500 hover:shadow-2xl border border-amber-500/10">
           <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-primary/5 to-transparent pointer-events-none" />
           <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-slate-950 shadow-[0_0_50px_rgba(245,158,11,0.4)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <Crown className="h-10 w-10" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Sala de Gestão
                 </Badge>
                 <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
                 <Badge className="bg-white/5 text-white/60 border-white/10 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2">
                    <Shield className="h-3 w-3" /> Acesso Restrito
                 </Badge>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-white">
                 Painel de <span className="text-amber-400 italic">Decisões da Cidade</span>
              </h1>
              <p className="text-sm text-white/50 font-medium max-w-2xl leading-relaxed italic">
                 Visão completa para Prefeitos e Secretários — Resumo das escolas, contas em dia e proteção contra problemas oficiais.
              </p>
           </div>

           <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
              <Button onClick={() => navigate("/malha-fina-preventiva")} className="h-12 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-2xl px-6 font-black text-[10px] uppercase tracking-widest shadow-xl">
                <Shield className="h-4 w-4 mr-2" /> Proteger Contas (FNDE)
              </Button>
              <BbGestaoAgilExportButton programa="PNAE" malhaFinaScore={85} />
           </div>
           
           <Crown className="absolute -right-20 -bottom-20 h-80 w-80 text-amber-500/[0.03] group-hover:rotate-12 transition-transform duration-1000" />
        </div>

        {/* Acompanhamento dos Órgãos de Controle */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 px-4 md:px-0">
          {[
            { organ: "FNDE", status: "Conformidade", risk: "Baixo", color: "emerald", detail: "Malha Fina: 0 irregularidades", icon: ShieldCheck },
            { organ: "TCM-BA", status: "Prestação em Dia", risk: "Médio", color: "amber", detail: "Prazo: 15/06/2026", icon: Scale },
            { organ: "CGU", status: "Sem Pendências", risk: "Baixo", color: "emerald", detail: "Última auditoria: 03/2026", icon: FileText },
          ].map((item, i) => (
            <Card key={i} className={cn("glass-card rounded-[2.5rem] p-8 border-l-4 hover:shadow-premium transition-all group cursor-pointer",
              item.color === "emerald" ? "border-l-emerald-500" : "border-l-amber-500"
            )}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center",
                    item.color === "emerald" ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"
                  )}>
                    <item.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black uppercase tracking-tight">{item.organ}</h4>
                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">{item.status}</p>
                  </div>
                </div>
                <Badge className={cn("border-none rounded-full px-3 py-1 text-[8px] font-black uppercase tracking-widest",
                  item.color === "emerald" ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"
                )}>Risco {item.risk}</Badge>
              </div>
              <p className="text-[10px] font-bold text-muted-foreground italic">{item.detail}</p>
            </Card>
          ))}
        </div>

        {/* Global KPI Scroller */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 px-4 md:px-0">
           <MetricKPICard
              value={`${avgFrequency}%`}
              label="Presença nas Escolas"
              icon={CheckCircle2}
              trend={{ value: 0.8, isPositive: true }}
              color="emerald"
           />
           <MetricKPICard
              value={totalStudents.toLocaleString("pt-BR")}
              label="Alunos Estudando"
              icon={Users}
              trend={{ value: 2.4, isPositive: true }}
              color="indigo"
           />
           <MetricKPICard
              value={String(studentsAtRisk)}
              label="Risco de Abandono"
              icon={AlertTriangle}
              trend={{ value: 12, isPositive: true }}
              color="rose"
           />
           <MetricKPICard
              value="842"
              label="Diplomas Entregues"
              icon={Award}
              trend={{ value: 15, isPositive: true }}
              color="amber"
           />
           <MetricKPICard
              value="78%"
              label="Execução FUNDEB 2026"
              icon={LineChart}
              trend={{ value: 1.2, isPositive: true }}
              color="slate"
           />
        </div>

        {/* Módulo Quark SIG — Inteligência de Habilidades (LEI XI) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 px-4 md:px-0">
           <Card className="lg:col-span-7 rounded-[3.5rem] border-none bg-white shadow-premium p-10 overflow-hidden relative group">
              <div className="relative z-10">
                 <div className="flex items-center justify-between mb-10">
                    <div className="space-y-1">
                       <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase flex items-center gap-3">
                          <Atom className="h-8 w-8 text-indigo-500 animate-spin-slow" /> Talentos e Habilidades dos Alunos
                       </h3>
                       <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest italic">Resumo do que nossos alunos estão aprendendo de melhor</p>
                    </div>
                    <Badge className="bg-indigo-500/10 text-indigo-600 border-none px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">
                       ODS 4 & 8
                    </Badge>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
                    <div className="h-72 w-full">
                       <ResponsiveContainer width="100%" height="100%">
                          <RadarChart cx="50%" cy="50%" outerRadius="80%" data={municipalSkillData}>
                             <PolarGrid stroke="#f1f5f9" />
                             <PolarAngleAxis dataKey="subject" tick={{ fontSize: 9, fontWeight: 900, fill: '#64748b' }} />
                             <Radar
                                name="Rede"
                                dataKey="A"
                                stroke="#6366F1"
                                fill="#6366F1"
                                fillOpacity={0.15}
                                strokeWidth={3}
                             />
                          </RadarChart>
                       </ResponsiveContainer>
                    </div>

                    <div className="space-y-6">
                       <div className="p-6 rounded-[2rem] bg-slate-50 border border-slate-100 group-hover:bg-indigo-50/50 transition-colors">
                          <div className="flex items-center justify-between mb-2">
                             <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Engajamento em Trilhas</span>
                             <span className="text-sm font-black text-indigo-600">42%</span>
                          </div>
                          <Progress value={42} className="h-2 bg-slate-200" />
                          <p className="text-[10px] font-bold text-slate-400 mt-3 italic">6.040 alunos ativos no ambiente digital</p>
                       </div>
                       
                       <div className="grid grid-cols-2 gap-4">
                          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100">
                             <p className="text-[8px] font-black text-emerald-600 uppercase mb-1">Top Skill</p>
                             <p className="text-xs font-black text-slate-950 uppercase">Colaboração</p>
                          </div>
                          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100">
                             <p className="text-[8px] font-black text-amber-600 uppercase mb-1">Impacto IDEB</p>
                             <p className="text-xs font-black text-slate-950 uppercase">+0.4 est.</p>
                          </div>
                       </div>
                    </div>
                 </div>
              </div>
              <Sparkles className="absolute -right-10 -bottom-10 h-64 w-64 text-indigo-500/[0.02] group-hover:rotate-45 transition-transform duration-1000" />
           </Card>

           <Card className="lg:col-span-5 rounded-[3.5rem] border-none bg-slate-950 text-white p-10 overflow-hidden relative group">
              <div className="relative z-10 h-full flex flex-col">
                 <div className="flex items-center justify-between mb-10">
                    <div className="w-16 h-16 rounded-[2rem] bg-white/5 text-amber-400 flex items-center justify-center shadow-inner">
                       <Target className="h-8 w-8" />
                    </div>
                    <Badge className="bg-amber-500/20 text-amber-400 border-none px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">
                       World Model AI
                    </Badge>
                 </div>
                 <h3 className="text-2xl font-black tracking-tighter uppercase mb-4 leading-none">
                    Análise Preditiva de <span className="text-amber-400 italic">Talentos</span>
                 </h3>
                 <p className="text-sm text-white/50 font-medium italic mb-8 leading-relaxed">
                    A IA projeta que Brumado terá o maior índice de competências de liderança da região até 2027, impulsionado pela adesão massiva às Trilhas de Soft Skills.
                 </p>
                 <div className="mt-auto space-y-4">
                    <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/10">
                       <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Certificados/Mês</span>
                       <span className="text-lg font-black text-white">+124</span>
                    </div>
                    <Button onClick={() => navigate("/console-matriz")} className="w-full h-14 bg-white text-slate-950 hover:bg-slate-100 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl gap-3">
                       <Fingerprint className="h-4 w-4" /> Conferir Certificados
                    </Button>
                 </div>
              </div>
              <Activity className="absolute -right-20 -bottom-20 h-80 w-80 text-white/[0.02] group-hover:scale-110 transition-transform duration-1000" />
           </Card>
        </div>

        {/* High Management Action Center Lúcid Art */}
         <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10 px-4 md:px-0">
            <Card className="rounded-[3.5rem] border-none bg-white shadow-premium p-10 group overflow-hidden relative">
               <div className="relative z-10 flex flex-col h-full">
                  <div className="flex items-center justify-between mb-10">
                     <div className="w-16 h-16 rounded-[2rem] bg-primary/5 text-primary flex items-center justify-center shadow-inner">
                        <Crown className="h-8 w-8" />
                     </div>
                     <Badge className="bg-emerald-500/10 text-emerald-600 border-none px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest">
                        Poder Executivo
                     </Badge>
                  </div>
                  <h3 className="text-3xl font-black text-slate-950 tracking-tighter uppercase mb-6 leading-none">
                     Central de Assinaturas <span className="text-primary italic">Federadas</span>
                  </h3>
                  <div className="space-y-6 flex-1">
                     <GovBrSignatureSimulator reportName="Prestação de Contas PNAE 2026" />
                     <GovBrSignatureSimulator reportName="Dossiê de Transparência TCM/BA" />
                  </div>
               </div>
               <Landmark className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.02] group-hover:rotate-12 transition-transform duration-1000" />
            </Card>

            <Card className="rounded-[3.5rem] border-none bg-slate-950 text-white p-10 group overflow-hidden relative shadow-2xl">
               <div className="relative z-10">
                  <div className="flex items-center justify-between mb-10">
                     <div className="w-16 h-16 rounded-[2rem] bg-white/5 text-primary flex items-center justify-center shadow-inner">
                        <Presentation className="h-8 w-8" />
                     </div>
                     <Badge className="bg-white/10 text-white border-none px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest animate-pulse">
                        Ao Vivo
                     </Badge>
                  </div>
                  <h1 className="text-3xl font-black text-white tracking-tighter uppercase mb-4 leading-none">
                     Modo <span className="text-primary italic">Palestra Imersiva</span>
                  </h1>
                  <p className="text-sm text-white/50 font-medium italic mb-10 max-w-sm leading-relaxed">
                     Apresente os indicadores estratégicos de Brumado em tela cheia com interface de alta definição para reuniões de conselho.
                  </p>
                  <Button 
                    onClick={togglePresentation}
                    className="w-full h-16 bg-primary hover:bg-primary/90 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-primary/20 transition-all active:scale-95 gap-4"
                  >
                     <FileVideo className="h-5 w-5" /> Iniciar Apresentação 4K
                  </Button>
               </div>
               <ZapIcon className="absolute -right-20 -bottom-20 h-80 w-80 text-white/[0.02] group-hover:scale-110 transition-transform duration-1000" />
            </Card>
         </div>

        {/* Execução Orçamentária Consolidada */}
        <div className="px-4 md:px-0">
          <Card className="glass-card rounded-[3.5rem] p-10 relative overflow-hidden border border-primary/5">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-10">
              <div className="space-y-1">
                <h3 className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
                  <Banknote className="h-8 w-8 text-amber-500" /> Execução Orçamentária Consolidada
                </h3>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest italic">Consolidado de Repasses e Empenhos Federais 2026</p>
              </div>
              <div className="flex items-center gap-4">
                 <Badge className="bg-emerald-500/10 text-emerald-600 border-none px-4 py-1.5 text-[9px] font-black uppercase tracking-widest">Saldo Total: R$ 4.2M</Badge>
                 <Button variant="outline" className="h-10 rounded-xl border-primary/10 text-[9px] font-black uppercase tracking-widest px-6">Ver Detalhes</Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8">
              {[
                { name: "FUNDEB", total: 12500000, executed: 9750000, pct: 78, color: "bg-indigo-500" },
                { name: "PNAE (Merenda)", total: 2400000, executed: 1920000, pct: 80, color: "bg-emerald-500" },
                { name: "PDDE (Educação)", total: 850000, executed: 425000, pct: 50, color: "bg-amber-500" },
                { name: "PNATE (Transporte)", total: 1100000, executed: 660000, pct: 60, color: "bg-blue-500" },
              ].map((prog, i) => (
                <div key={i} className="space-y-4 p-6 rounded-3xl bg-white/50 border border-primary/5 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black text-foreground uppercase tracking-tighter">{prog.name}</span>
                    <span className="text-[10px] font-black text-muted-foreground">{prog.pct}%</span>
                  </div>
                  <Progress value={prog.pct} className="h-2 bg-slate-100" />
                  <div className="flex justify-between items-end">
                    <div className="flex flex-col">
                      <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">Empenhado</span>
                      <span className="text-sm font-black text-foreground">R$ {(prog.executed / 1000000).toFixed(1)}M</span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">Total Anual</span>
                      <span className="text-sm font-black text-muted-foreground/60">R$ {(prog.total / 1000000).toFixed(1)}M</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Analytics Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 px-4 md:px-0">
           {/* Weekly Frequency Chart */}
            <Card className="lg:col-span-8 glass-card rounded-[3.5rem] p-10 overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-10">
                 <div className="space-y-1">
                    <h3 className="text-2xl font-black text-foreground tracking-tighter uppercase">Análise Dimensional de Presença</h3>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest italic">Consolidado semanal georeferenciado</p>
                 </div>
                 <div className="flex bg-white/40 p-1.5 rounded-2xl border border-primary/10 shadow-sm h-12">
                    {["Semana", "Mês", "Ano"].map((t, idx) => (
                       <button key={t} className={cn(
                          "px-6 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                          idx === 0 ? "bg-slate-950 text-white shadow-lg" : "text-slate-600 hover:text-slate-950 hover:bg-white"
                       )}>{t}</button>
                    ))}
                 </div>
              </div>
              
              <div className="h-80 w-full">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={freqDays} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
                       <defs>
                          <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                             <stop offset="0%" stopColor="#10B981" stopOpacity={1} />
                             <stop offset="100%" stopColor="#10B981" stopOpacity={0.6} />
                          </linearGradient>
                       </defs>
                       <XAxis dataKey="dia" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#64748B' }} dy={10} />
                       <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#64748B' }} dx={-10} domain={[80, 100]} />
                       <RechartsTooltip cursor={{ fill: 'rgba(0,0,0,0.02)', radius: 16 }} />
                       <Bar dataKey="pct" radius={[12, 12, 12, 12]} barSize={45}>
                          {freqDays.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index === 2 ? "url(#barGradient)" : "#E2E8F0"} />
                          ))}
                       </Bar>
                    </BarChart>
                 </ResponsiveContainer>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-10 pt-10 border-t border-primary/5">
                 {[
                    { label: "Pico de Assiduidade", value: "Quarta-feira", icon: Target, color: "text-emerald-500" },
                    { label: "Alertas Transacionais", value: "Quinta-feira", icon: Clock, color: "text-rose-500" },
                    { label: "KPI Global", value: "91.2%", icon: ShieldCheck, color: "text-primary" },
                    { label: "Unidades Alvo", value: "2", icon: AlertTriangle, color: "text-amber-500" }
                 ].map((metric, i) => (
                    <div key={i} className="space-y-2">
                       <div className="flex items-center gap-2">
                          <metric.icon className={cn("h-4 w-4", metric.color)} />
                          <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{metric.label}</span>
                       </div>
                       <p className="text-lg font-black text-foreground tracking-tight leading-none">{metric.value}</p>
                    </div>
                 ))}
              </div>
           </Card>

           {/* Results Donut Chart */}
            <Card className="lg:col-span-4 glass-card rounded-[3.5rem] p-10 overflow-hidden relative group">
              <h3 className="text-2xl font-black text-foreground tracking-tighter uppercase mb-2">Qualidade Letiva</h3>
              <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mb-10 italic">Resultados Acadêmicos 2026</p>
              
              <div className="h-64 w-full relative">
                 <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                       <Pie data={donutData} innerRadius={70} outerRadius={100} paddingAngle={8} dataKey="value" stroke="none" cornerRadius={15}>
                          {donutData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                       </Pie>
                    </PieChart>
                 </ResponsiveContainer>
                 <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-4xl font-black text-foreground tracking-tighter leading-none">71%</span>
                    <Badge className="bg-emerald-500/10 text-emerald-600 border-none px-2 py-0 text-[8px] font-black mt-2">ALVO MEC 2026</Badge>
                 </div>
              </div>
              
              <div className="space-y-4 mt-10">
                 {donutData.map((d, i) => (
                    <div key={i} className="flex items-center justify-between p-4 rounded-3xl bg-white/50 border border-transparent hover:border-primary/10 hover:bg-white transition-all shadow-sm">
                       <div className="flex items-center gap-4">
                          <div className="w-4 h-4 rounded-full" style={{ backgroundColor: d.color }} />
                          <span className="text-xs font-black text-muted-foreground uppercase tracking-widest">{d.name}</span>
                       </div>
                       <span className="text-sm font-black text-foreground">{d.value}%</span>
                    </div>
                 ))}
              </div>

              {profile?.role === "desenvolvedor" && (
                 <div className="mt-8 pt-8 border-t border-primary/5">
                    <Button 
                      onClick={handleGammaExport}
                      disabled={isGeneratingGamma}
                      className="w-full h-14 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl flex items-center justify-center gap-3 group/gamma"
                    >
                      {isGeneratingGamma ? (
                        <div className="h-4 w-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <Presentation className="h-4 w-4 group-hover/gamma:scale-110 transition-transform" />
                          Gerar Apresentação Gamma AI
                        </>
                      )}
                    </Button>
                    <p className="text-[8px] font-black text-center mt-3 text-purple-600/40 uppercase tracking-widest italic">Conselho de Classe Automático (Value Added Service)</p>
                 </div>
              )}
           </Card>

           {/* Kanban Activity */}
            <Card className="lg:col-span-8 glass-card rounded-[3.5rem] p-10">
              <div className="flex items-center justify-between mb-10">
                 <div className="space-y-1">
                     <h3 className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
                        <CalendarDays className="h-8 w-8 text-amber-500" /> Fluxo de Decisões Estratégicas
                     </h3>
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest italic">Processos de Governança em Fluxo</p>
                 </div>
                 <Button className="h-12 bg-slate-950 text-white hover:bg-slate-800 rounded-2xl px-8 font-black text-[10px] uppercase tracking-widest shadow-xl">
                    Nova Task
                 </Button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                 {([
                    { title: "Backlog", cards: kanbanCards.todo, color: "bg-slate-300" },
                    { title: "Execução", cards: kanbanCards.progress, color: "bg-primary" },
                    { title: "Homologado", cards: kanbanCards.done, color: "bg-emerald-500" },
                 ] as const).map((col, i) => (
                    <div key={i} className="space-y-6">
                       <div className="flex items-center gap-3 px-3">
                          <div className={cn("w-2.5 h-2.5 rounded-full shadow-sm", col.color)} />
                          <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{col.title}</span>
                          <Badge variant="outline" className="bg-white text-[9px] border-primary/10 ml-auto h-5 px-1.5 font-black uppercase">{col.cards.length}</Badge>
                       </div>
                       <div className="space-y-4">
                          {col.cards.map((c, j) => (
                             <div key={j} className="p-6 rounded-[2rem] bg-white shadow-premium border border-primary/5 group hover:-translate-y-2 hover:shadow-xl transition-all cursor-pointer relative overflow-hidden">
                                <Badge className={cn("mb-4 border-none rounded-full px-3 py-1 text-[8px] font-black uppercase tracking-widest", c.tagColor)}>
                                   {c.tag}
                                </Badge>
                                <p className="text-sm font-black text-foreground tracking-tight leading-snug mb-6">{c.title}</p>
                                <div className="flex items-center justify-between">
                                   <AvatarStack initials={c.avatars} />
                                   <div className="flex items-center gap-1.5 text-[9px] font-black text-muted-foreground/70 uppercase tracking-widest">
                                      <Clock className="h-3.5 w-3.5" /> {c.due}
                                   </div>
                                </div>
                             </div>
                          ))}
                       </div>
                    </div>
                 ))}
              </div>
           </Card>

           {/* Active Search & ESG Side Panel */}
           <div className="lg:col-span-4 space-y-8">
              <Card className="border-none bg-slate-950 text-white rounded-[3rem] shadow-2xl p-10 relative overflow-hidden group">
                 <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/10 via-transparent to-transparent pointer-events-none" />
                 <div className="flex items-center justify-between mb-8 relative z-10">
                    <h3 className="text-xl font-black tracking-tighter uppercase flex items-center gap-3">
                       <Leaf className="h-6 w-6 text-emerald-400" /> Ativos ESG
                    </h3>
                    <button onClick={() => navigate("/esg")} className="text-[9px] font-black text-emerald-400 uppercase tracking-widest hover:underline">Monitor v2.0</button>
                 </div>
                 
                 <div className="space-y-6 relative z-10">
                    <div className="p-6 rounded-[2rem] bg-white/5 border border-white/10 hover:bg-white/10 transition-all">
                       <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">Banco de Carbono Estimado</span>
                       <p className="text-3xl font-black text-emerald-400 tracking-tighter">12.5 <span className="text-sm font-bold text-white/20 uppercase">tCO2e</span></p>
                    </div>
                    <div className="p-6 rounded-[2rem] bg-white/5 border border-white/10 hover:bg-white/10 transition-all">
                       <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">Consumo Hídrico (Rede)</span>
                       <p className="text-3xl font-black text-blue-400 tracking-tighter">940 <span className="text-sm font-bold text-white/20 uppercase">m³ / mês</span></p>
                    </div>
                 </div>
                 <Button className="w-full h-12 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] mt-8 shadow-xl relative z-10 transition-all active:scale-95">
                    Homologar Relatório 2026
                 </Button>
                 <Globe className="absolute -right-20 -bottom-20 h-80 w-80 text-white/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
              </Card>

              <Card className="border-none bg-rose-500/5 border border-rose-500/10 rounded-[3rem] shadow-premium p-10">
                 <div className="flex items-center gap-4 mb-8">
                    <div className="w-12 h-12 rounded-2xl bg-rose-500 text-white flex items-center justify-center shadow-lg">
                       <AlertCircle className="h-6 w-6" />
                    </div>
                    <div>
                       <h4 className="text-sm font-black text-rose-700 dark:text-rose-300 uppercase tracking-tighter">Evasão Crítica</h4>
                       <p className="text-[9px] font-black text-rose-600 uppercase tracking-widest">Busca Ativa Pendente</p>
                    </div>
                 </div>
                 <div className="space-y-4">
                    {[1,2,3].map(i => (
                       <div key={i} className="flex items-center justify-between p-4 rounded-3xl bg-white border border-rose-500/10 hover:border-rose-500 transition-all cursor-pointer group">
                          <span className="text-xs font-black text-foreground uppercase group-hover:text-rose-600 transition-colors">Solicitação #{i}490</span>
                          <ArrowRight className="h-4 w-4 text-rose-300 group-hover:translate-x-1 transition-transform" />
                       </div>
                    ))}
                 </div>
              </Card>

              <ClimateAlertWidget />
              <PnaePassivoMonitorWidget />

              {/* Market Pulse Integrado — Versão Lúcid */}
              <Card className="glass-card rounded-[3rem] p-10 relative overflow-hidden group">
                 <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/10 via-transparent to-transparent pointer-events-none" />
                 
                 <div className="flex items-center justify-between mb-8 relative z-10">
                    <div className="flex items-center gap-4">
                       <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-[0_0_15px_rgba(99,102,241,0.3)]">
                          <Globe className="h-6 w-6 animate-pulse" />
                       </div>
                       <div>
                          <h4 className="text-sm font-black text-slate-950 uppercase tracking-tighter flex items-center gap-2">
                            Global Market Pulse <Badge className="bg-indigo-500/10 text-indigo-600 border-none px-2 py-0 text-[8px] font-black uppercase tracking-widest">PERIGON AI</Badge>
                          </h4>
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest italic">Inteligência Estratégica</p>
                       </div>
                    </div>
                 </div>

                 <div className="space-y-4 relative z-10">
                   {loadingBriefing ? (
                     <div className="space-y-4">
                       <div className="h-24 bg-primary/5 rounded-3xl animate-pulse" />
                       <div className="h-24 bg-primary/5 rounded-3xl animate-pulse" />
                     </div>
                   ) : (
                     perigonBriefing?.sources.map((news) => (
                       <div key={news.id} className="p-5 rounded-[2rem] bg-white border border-primary/5 hover:border-primary/20 hover:shadow-lg transition-all cursor-pointer group/news">
                          <div className="flex flex-wrap gap-2 mb-3">
                            {news.insightParams.map(tag => (
                              <Badge key={tag} className="bg-primary/5 text-primary border-none px-2 py-0.5 text-[8px] font-black uppercase tracking-widest rounded-full">{tag}</Badge>
                            ))}
                          </div>
                          <h5 className="text-xs font-black text-slate-950 tracking-tight leading-snug mb-2 group-hover/news:text-primary transition-colors">{news.title}</h5>
                          <p className="text-[10px] text-slate-500 font-medium leading-relaxed italic line-clamp-2">{news.summary}</p>
                       </div>
                     ))
                   )}
                 </div>
              </Card>
           </div>
        </div>

        {/* Gov.br Ecosystem Integration Panel */}
        <div className="px-4 md:px-0 space-y-8">
           <Card className="border-none bg-white/70 backdrop-blur-md rounded-[3rem] shadow-premium p-10 border border-primary/5 overflow-hidden">
              <div className="flex items-center justify-between mb-10">
                 <div className="space-y-1">
                    <h3 className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
                       <Globe className="h-7 w-7 text-primary" /> Ecossistema Gov.br
                    </h3>
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest italic">
                       Plataformas Digitais Federais Integradas — {govPlatformsService.getIntegrationStats().coveragePercent}% de cobertura
                    </p>
                 </div>
                 <div className="flex items-center gap-4">
                    {[
                       { label: "Integradas", count: govPlatformsService.getIntegrationStats().integrated, color: "bg-emerald-500" },
                       { label: "Parcial", count: govPlatformsService.getIntegrationStats().partial, color: "bg-amber-500" },
                       { label: "Planejadas", count: govPlatformsService.getIntegrationStats().planned, color: "bg-slate-300" },
                    ].map((s, i) => (
                       <div key={i} className="flex items-center gap-2">
                          <div className={cn("w-2.5 h-2.5 rounded-full", s.color)} />
                          <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">{s.label}: {s.count}</span>
                       </div>
                    ))}
                 </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                 {govPlatformsService.getAllPlatforms()
                   .filter(plat => plat.id !== "quip-network" || modules.quip)
                   .map((plat) => (
                    <div key={plat.id} className="p-6 rounded-[2rem] bg-white border border-primary/5 shadow-sm hover:shadow-premium hover:-translate-y-1 transition-all cursor-pointer group relative overflow-hidden">
                       <div className="flex items-start justify-between mb-4">
                          <Badge className={cn("border-none rounded-full px-3 py-1 text-[8px] font-black uppercase tracking-widest",
                             plat.status === "INTEGRADA" ? "bg-emerald-500/10 text-emerald-600" :
                             plat.status === "PARCIAL" ? "bg-amber-500/10 text-amber-600" :
                             plat.status === "PLANEJADA" ? "bg-slate-200 text-slate-500" :
                             "bg-blue-500/10 text-blue-600"
                          )}>{plat.status}</Badge>
                          <Badge className="bg-primary/5 text-primary/60 border-none rounded-full px-2 text-[7px] font-black uppercase tracking-widest">{plat.category}</Badge>
                       </div>
                       <h4 className="text-sm font-black text-foreground uppercase tracking-tight mb-1 group-hover:text-primary transition-colors">{plat.shortName}</h4>
                       <p className="text-[9px] text-muted-foreground font-bold leading-relaxed line-clamp-2 italic">{plat.useCaseInSigEscolar}</p>
                       {plat.authMethod && (
                          <div className="mt-3 flex items-center gap-2">
                             {plat.id === "quip-network" ? (
                                <Atom className="h-3 w-3 text-purple-500 animate-spin" style={{ animationDuration: '8s' }} />
                             ) : (
                                <ShieldCheck className="h-3 w-3 text-muted-foreground/30" />
                             )}
                             <span className="text-[8px] font-black text-muted-foreground/70 uppercase tracking-widest">{plat.authMethod}</span>
                             {plat.id === "quip-network" && (
                                <Badge className="bg-purple-500/10 text-purple-600 border-none text-[7px] rounded-full px-2 font-black">PÓS-QUÂNTICO</Badge>
                             )}
                          </div>
                       )}
                    </div>
                 ))}
              </div>
           </Card>
        </div>

         {/* AI Market Pulse & Signals (Dev Only) — Versão Lúcid */}
          {profile?.role === "desenvolvedor" && (
            <div className="px-4 md:px-0 grid grid-cols-1 lg:grid-cols-12 gap-8 mt-12 animate-in slide-in-from-left-10 duration-1000">
              <Card className="lg:col-span-8 glass-vibrant rounded-[3.5rem] p-10 relative overflow-hidden group border border-emerald-500/10">
                 <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-transparent pointer-events-none" />
                 <div className="flex items-center justify-between mb-12 relative z-10">
                    <div>
                       <h3 className="text-2xl font-black tracking-tighter uppercase flex items-center gap-4 text-emerald-950">
                          <Activity className="h-8 w-8 text-emerald-500 animate-pulse" /> 
                          AI Market Pulse <span className="text-emerald-500/30">Signals</span>
                       </h3>
                       <p className="text-[10px] font-black text-emerald-600/40 uppercase tracking-[0.3em] mt-2 italic">Real-time Ingestion: Perigon News Intelligence</p>
                    </div>
                    <div className="flex bg-white/60 p-1 rounded-2xl border border-emerald-500/10 shadow-sm">
                       <span className="px-4 py-1.5 text-[9px] font-black uppercase text-emerald-600 tracking-tighter flex items-center gap-2">
                         <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Status: active_ingestion_v2
                       </span>
                    </div>
                 </div>
                 
                 <div className="space-y-6 relative z-10">
                    {marketIntelligenceService.getSignals().map((signal) => (
                       <div key={signal.id} className="p-8 rounded-[2.5rem] bg-white border border-emerald-500/5 hover:border-emerald-500/20 hover:shadow-xl transition-all flex flex-col md:flex-row gap-8 group/s">
                          <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm border border-emerald-500/10",
                             signal.source === "Perigon" ? "bg-blue-500/10 text-blue-600" :
                             signal.source === "ApyHub" ? "bg-purple-500/10 text-purple-600" :
                             "bg-amber-500/10 text-amber-600"
                          )}>
                             {signal.source === "Perigon" ? <Newspaper className="h-7 w-7" /> : <ZapIcon className="h-7 w-7" />}
                          </div>
                          <div className="flex-1 space-y-3">
                             <div className="flex items-center justify-between">
                                <Badge className="bg-emerald-500/5 border-none text-[8px] font-black uppercase text-emerald-600 px-3 py-0.5 rounded-full">{signal.category}</Badge>
                                <span className="text-[9px] font-bold text-slate-300 uppercase tracking-[0.2em] italic capitalize">{new Date(signal.timestamp).toLocaleTimeString("pt-BR")}</span>
                             </div>
                             <h4 className="text-sm font-black uppercase tracking-tight group-hover/s:text-emerald-600 transition-colors leading-tight text-slate-950">{signal.title}</h4>
                             <p className="text-[11px] text-slate-500 italic leading-relaxed border-l-2 border-emerald-500/10 pl-4 font-sans">{signal.summary}</p>
                             <div className="pt-4 flex items-center gap-4">
                                <div className="h-1.5 flex-1 bg-slate-100 rounded-full overflow-hidden">
                                   <div className="h-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]" style={{ width: `${signal.impactScore*10}%` }} />
                                </div>
                                <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Global Impact Score: {signal.impactScore}/10</span>
                             </div>
                          </div>
                       </div>
                    ))}
                 </div>
              </Card>

              <Card className="lg:col-span-4 glass-card rounded-[3.5rem] p-10 relative overflow-hidden group">
                 <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 via-transparent to-transparent pointer-events-none" />
                 <h3 className="text-xl font-black tracking-tighter uppercase mb-2 flex items-center gap-4 text-slate-950">
                    <TrendingUp className="h-7 w-7 text-primary" /> AI Self-tuning
                 </h3>
                 <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] mb-12 italic leading-snug">Market-Driven Strategic Adjustments</p>
                 
                 <div className="space-y-6 relative z-10">
                    {marketIntelligenceService.getRecommendedRoadmapAdjustments().map((adj, i) => (
                       <div key={i} className="p-8 rounded-[2.5rem] bg-white border border-primary/5 hover:border-primary/20 transition-all group/a relative hover:shadow-lg">
                          <div className="absolute -top-3 -right-2 bg-primary text-white text-[7px] font-black px-4 py-1.5 rounded-full shadow-xl opacity-0 group-hover/a:opacity-100 transition-all translate-y-2 group-hover/a:translate-y-0 uppercase tracking-widest">Auto-Tuning Applied</div>
                          <div className="flex items-center justify-between mb-4">
                             <span className={cn("text-[8px] font-black uppercase px-3 py-1 rounded-full tracking-widest shadow-sm",
                                adj.priority === "Alta" ? "bg-rose-500/10 text-rose-600" : "bg-amber-500/10 text-amber-600"
                             )}>Priority: {adj.priority}</span>
                          </div>
                          <h4 className="text-xs font-black uppercase tracking-tight mb-4 group-hover/a:text-primary transition-colors leading-tight text-slate-950">{adj.task}</h4>
                          <p className="text-[10px] text-slate-500 italic leading-relaxed border-l-2 border-primary/20 pl-4 font-sans">"{adj.reason}"</p>
                       </div>
                    ))}
                 </div>
                 
                 <Button className="w-full h-14 bg-primary hover:bg-primary/90 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-[0.2em] mt-12 shadow-primary/20 transition-all flex items-center justify-center gap-4 group/b shadow-xl">
                    <IterationIcon className="h-4 w-4 group-hover/b:rotate-180 transition-transform duration-700" /> Recalibrate Global Strategy
                 </Button>
              </Card>
            </div>
          )}

         {/* Future Quantum Roadmap (Dev Only) */}
         {profile?.role === "desenvolvedor" && (
          <div className="px-4 md:px-0 space-y-8 mt-12 animate-in slide-in-from-bottom-10 duration-1000">
             <Card className="border-none bg-slate-900 text-white rounded-[3rem] shadow-2xl p-10 relative overflow-hidden border border-white/5">
                <div className="absolute inset-0 bg-gradient-to-tr from-purple-600/10 via-transparent to-transparent pointer-events-none" />
                
                <div className="flex items-center justify-between mb-12 relative z-10 font-sans">
                   <div className="space-y-1">
                      <h3 className="text-3xl font-black tracking-tighter uppercase flex items-center gap-4">
                         <Rocket className="h-9 w-9 text-purple-400 animate-bounce" /> 
                         Future Quantum Roadmap <span className="text-purple-500/50">2026-2030</span>
                      </h3>
                      <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] italic">
                         Acesso Exclusivo: Core Development & Strategic Vision
                      </p>
                   </div>
                   <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30 rounded-full px-6 py-2 text-[10px] font-black tracking-widest uppercase flex items-center gap-2">
                      <Zap className="h-3.5 w-3.5 fill-current" /> DEV-SPECIFIC VIEW
                   </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 relative z-10">
                   {futureRoadmap.map((item, i) => (
                      <div key={i} className="p-8 rounded-[2.5rem] bg-white/5 border border-white/10 hover:bg-white/10 transition-all group/item flex flex-col justify-between h-full hover:border-purple-500/30">
                         <div>
                            <div className="flex items-center justify-between mb-6">
                               <div className="space-y-0.5">
                                  <span className="text-[10px] font-black text-purple-400 uppercase tracking-widest">{item.year} — {item.quarter}</span>
                               </div>
                               <Badge className={cn("border-none text-[8px] font-black tracking-tighter rounded-full px-3 py-1 uppercase",
                                  item.status === "completed" ? "bg-emerald-500/20 text-emerald-400" :
                                  item.status === "in-progress" ? "bg-amber-500/20 text-amber-400" :
                                  item.status === "planned" ? "bg-blue-500/20 text-blue-400" :
                                  "bg-white/10 text-white/40"
                               )}>
                                  {item.status}
                               </Badge>
                            </div>
                            <h4 className="text-sm font-black uppercase tracking-tight mb-3 group-hover/item:text-purple-400 transition-colors leading-tight">{item.title}</h4>
                            <p className="text-[11px] text-white/50 font-medium leading-relaxed italic mb-6">{item.description}</p>
                         </div>
                         <div className="flex flex-wrap gap-1.5 mt-auto">
                            {item.tags.map(tag => (
                               <span key={tag} className="text-[7px] font-black text-white/20 uppercase tracking-widest border border-white/5 px-2 py-1 rounded-lg bg-white/5">{tag}</span>
                            ))}
                         </div>
                      </div>
                   ))}
                </div>
                
                <div className="mt-12 pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-center gap-8 opacity-60">
                   <div className="flex items-center gap-3">
                      <div className="h-2.5 w-2.5 rounded-full bg-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.8)] animate-pulse" />
                      <span className="text-[9px] font-black text-white/50 tracking-widest uppercase underline decoration-purple-500/30 underline-offset-4">Quantum Readiness Level: 4/10</span>
                   </div>
                   <div className="hidden md:block h-4 w-px bg-white/10" />
                   <div className="flex items-center gap-3">
                      <InfinityIcon className="h-4 w-4 text-white/30" />
                      <span className="text-[9px] font-black text-white/50 tracking-widest uppercase">SigEscolar Infinity Engine v2.0-Alpha</span>
                   </div>
                   <div className="hidden md:block h-4 w-px bg-white/10" />
                   <div className="flex items-center gap-3">
                      <Database className="h-3.5 w-3.5 text-white/30" />
                      <span className="text-[9px] font-black text-white/50 tracking-widest uppercase italic font-sans">Source: TQI Quantum Trends 2026</span>
                   </div>
                </div>
                
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-[0.02]">
                   <Rocket className="h-[40rem] w-[40rem] rotate-12" />
                </div>
             </Card>
          </div>
        )}

        {/* Cognitive Footer — Versão Lúcid */}
        <div className="glass-vibrant p-12 rounded-[4.5rem] flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-2xl mt-4 mx-4 md:mx-0">
           <div className="w-28 h-28 rounded-[2.5rem] bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-primary/20 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Atom className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Sincronicidade Governamental <span className="text-primary">+ Quantum</span></h3>
              <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                 "O SigEscolar v2.0 integra {govPlatformsService.getIntegrationStats().totalPlatforms} plataformas — do Gov.br ao Quip Network (computação quântica D-Wave). Assinaturas WOTS+ pós-quânticas protegem certificados ESG. Otimização QUBO resolve rotas de transporte e alocação FUNDEB em tempo ótimo. Um governo inteligente é um governo resistente ao futuro."
              </p>
              <div className="flex flex-wrap gap-3 justify-center md:justify-start mt-4">
                 <Badge className="bg-primary/5 text-primary border-primary/10 rounded-full px-4 py-1.5 text-[8px] font-black uppercase tracking-widest"><Atom className="h-3 w-3 mr-1.5" /> Quip WOTS+</Badge>
                 <Badge className="bg-emerald-500/5 text-emerald-600 border-emerald-500/10 rounded-full px-4 py-1.5 text-[8px] font-black uppercase tracking-widest"><Leaf className="h-3 w-3 mr-1.5" /> Carbon On-Chain</Badge>
                 <Badge className="bg-blue-500/5 text-blue-600 border-blue-500/10 rounded-full px-4 py-1.5 text-[8px] font-black uppercase tracking-widest"><ShieldCheck className="h-3 w-3 mr-1.5" /> 128-bit PQ Security</Badge>
              </div>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-[0.02] pointer-events-none">
              <LayoutDashboard className="h-64 w-64 text-primary group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>

      {/* Presentation Overlay Lúcid Art */}
      {isPresentationMode && (
        <div className="fixed inset-0 z-[999] bg-slate-950 flex flex-col p-12 overflow-y-auto animate-in fade-in duration-700 font-sans">
           <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:40px_40px]" />
           
           <div className="relative z-10 flex items-center justify-between mb-20 border-b border-white/5 pb-8">
              <div className="flex items-center gap-6">
                 <div className="w-16 h-16 rounded-[1.5rem] bg-primary flex items-center justify-center text-white shadow-2xl">
                    <Crown className="h-8 w-8" />
                 </div>
                 <div>
                    <h2 className="text-4xl font-black text-white tracking-tighter uppercase leading-none mb-2">Brumado: <span className="text-primary italic">Dashboard de Gestão</span></h2>
                    <div className="flex items-center gap-3">
                       <Badge className="bg-primary/10 text-primary border-none px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">Acesso Executivo</Badge>
                       <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Modo Palestra v2.0</span>
                    </div>
                 </div>
              </div>
              <Button 
                variant="outline" 
                onClick={togglePresentation}
                className="h-14 px-8 border-white/10 bg-white/5 text-white hover:bg-white/10 rounded-2xl font-black text-[10px] uppercase tracking-widest gap-3"
              >
                 <ArrowRight className="h-4 w-4 rotate-180" /> Sair da Apresentação
              </Button>
           </div>

           <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
              <PresentationKPICard value={totalStudents.toLocaleString()} label="Estudantes Ativos" icon={Users} color="text-indigo-400" />
              <PresentationKPICard value={activeSchools.toString()} label="Unidades Escolares" icon={Building2} color="text-amber-400" />
              <PresentationKPICard value={`${avgFrequency}%`} label="Assiduidade Global" icon={TrendingUp} color="text-emerald-400" />
              <PresentationKPICard value="78%" label="Execução FUNDEB" icon={LineChart} color="text-primary" />
           </div>

           <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
              <Card className="lg:col-span-8 bg-white/5 border-white/5 rounded-[3rem] p-12 backdrop-blur-3xl">
                 <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-12 flex items-center gap-4">
                    <Activity className="h-8 w-8 text-emerald-400" /> Fluxo Semanal de Presença
                 </h3>
                 <div className="h-96 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                       <BarChart data={freqDays}>
                          <XAxis dataKey="dia" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 900, fill: '#64748b' }} dy={10} />
                          <YAxis hide domain={[80, 100]} />
                          <Bar dataKey="pct" radius={[12, 12, 12, 12]} fill="hsl(var(--primary))" barSize={60} />
                       </BarChart>
                    </ResponsiveContainer>
                 </div>
              </Card>

              <Card className="lg:col-span-4 bg-white/5 border-white/5 rounded-[3rem] p-12 backdrop-blur-3xl flex flex-col items-center justify-center text-center">
                 <h3 className="text-xl font-black text-white uppercase tracking-tighter mb-8 italic">Atingimento de Metas</h3>
                 <div className="relative h-64 w-64">
                    <svg viewBox="0 0 36 36" className="h-64 w-64 -rotate-90">
                       <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="3" />
                       <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="hsl(var(--primary))" strokeWidth="3" strokeDasharray="71, 100" strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                       <span className="text-6xl font-black text-white tracking-tighter">71%</span>
                       <span className="text-[10px] font-black text-white/40 uppercase tracking-widest mt-2">Educação Básica</span>
                    </div>
                 </div>
              </Card>
           </div>
           
           <div className="mt-auto pt-12 border-t border-white/5 flex items-center justify-between text-white/20">
              <p className="text-[10px] font-black uppercase tracking-[0.4em]">SigEscolar v2.0 • Saneamento e Governança</p>
              <div className="flex items-center gap-4">
                 <Globe className="h-4 w-4" />
                 <span className="text-[10px] font-black uppercase tracking-widest">Brumado - Bahia - Brasil</span>
              </div>
           </div>
        </div>
      )}
    </PageTransition>
  );
}

function PresentationKPICard({ value, label, icon: Icon, color }: any) {
  return (
    <Card className="bg-white/5 border-white/5 rounded-[2.5rem] p-8 backdrop-blur-3xl group hover:bg-white/10 transition-all">
       <div className="flex items-center gap-6">
          <div className={cn("w-16 h-16 rounded-[1.5rem] bg-white/5 flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform", color)}>
             <Icon className="h-8 w-8" />
          </div>
          <div>
             <h4 className="text-4xl font-black text-white tracking-tighter leading-none mb-1">{value}</h4>
             <p className="text-[10px] font-black text-white/30 uppercase tracking-widest italic">{label}</p>
          </div>
       </div>
    </Card>
  );
}
