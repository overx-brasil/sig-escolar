import React, { useState } from 'react';
import { 
  Trophy, Star, Rocket, Target, 
  Award, Brain, Sparkles,
  Lock, ChevronRight,
  MessageSquare, Zap, Compass,
  Medal, Flame, Layout
} from 'lucide-react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { PageTransition } from "@/components/ui/page-transition";
import { SkillStepPlayer } from "@/components/student/SkillStepPlayer";

import { 
  ResponsiveContainer, Radar, RadarChart, PolarGrid, 
  PolarAngleAxis, PolarRadiusAxis 
} from 'recharts';

export default function SoftSkillsPassportPage() {
  const [activeTab, setActiveTab] = useState("trilhas");
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [activeStep, setActiveStep] = useState<any>(null);

  const mockSteps = [
    {
      id: 'a1b1c1d1',
      tipo: 'video',
      titulo: 'O Despertar do Protagonista',
      conteudo: {
        video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        descricao: 'Neste vídeo, exploramos como pequenos atos de liderança podem mudar o ambiente escolar.'
      },
      xp_valor: 50
    },
    {
      id: 'a3b3c3d3',
      tipo: 'reflexao',
      titulo: 'Sua Visão de Futuro',
      conteudo: {
        pergunta: 'Se você pudesse mudar uma única coisa na sua escola hoje usando tecnologia, o que seria e por quê?',
        min_caracteres: 50
      },
      xp_valor: 100
    },
    {
      id: 'a4b4c4d4',
      tipo: 'quiz',
      titulo: 'Desafios do Líder Digital',
      conteudo: {
        perguntas: [
          {
            enunciado: 'Qual a principal característica de uma liderança empática?',
            alternativas: [
              'Falar mais alto que os outros',
              'Ouvir ativamente e considerar as perspectivas do grupo',
              'Tomar todas as decisões sozinho',
              'Premiar apenas os melhores amigos'
            ],
            correta_idx: 1
          }
        ]
      },
      xp_valor: 100
    }
  ];

  const handleCompleteStep = async (data: any) => {
    console.log("Completando step com dados:", data);
    // Simulação de chamada para Edge Function
    return new Promise((resolve) => setTimeout(resolve, 1500));
  };

  const skillData = [
    { subject: 'Comunicação', A: 120, fullMark: 150 },
    { subject: 'Liderança', A: 98, fullMark: 150 },
    { subject: 'Empatia', A: 86, fullMark: 150 },
    { subject: 'Resiliência', A: 99, fullMark: 150 },
    { subject: 'Trabalho em Equipe', A: 85, fullMark: 150 },
    { subject: 'Inovação', A: 65, fullMark: 150 },
  ];

  const trilhas = [
    { id: 1, name: "Liderança na Prática", status: "Em curso", progress: 65, level: "Intermediário", icon: Target, color: "text-amber-500", bg: "bg-amber-500/10" },
    { id: 2, name: "Comunicação Não-Violenta", status: "Pendente", progress: 0, level: "Iniciante", icon: MessageSquare, color: "text-blue-500", bg: "bg-blue-500/10" },
    { id: 3, name: "IA Generativa no Estudo", status: "Concluído", progress: 100, level: "Avançado", icon: Zap, color: "text-purple-500", bg: "bg-purple-500/10" },
  ];

  const badges = [
    { id: 1, name: "Primeiro Passo", icon: Rocket, color: "text-emerald-500" },
    { id: 2, name: "Explorador de Dados", icon: Compass, color: "text-blue-500" },
    { id: 3, name: "Mestre de Projetos", icon: Layout, color: "text-primary" },
    { id: 4, name: "Colaborador de Ouro", icon: Medal, color: "text-amber-500" },
  ];

  return (
    <PageTransition>
      <div className="space-y-8 animate-in fade-in duration-700 max-w-[1400px] mx-auto pb-12">
        
        {/* Gamified Header */}
        <div className="bg-slate-950 rounded-[3rem] p-10 text-white relative overflow-hidden group border border-white/5 shadow-2xl">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-primary/5 to-transparent pointer-events-none" />
           
           <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
              <div className="relative">
                 <div className="w-24 h-24 rounded-[2.5rem] bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-[0_0_50px_rgba(99,102,241,0.3)] shrink-0 group-hover:scale-105 transition-transform">
                    <Trophy className="h-10 w-10" />
                 </div>
                 <div className="absolute -bottom-2 -right-2 bg-amber-500 text-slate-950 px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest shadow-lg">
                    Level 12
                 </div>
              </div>

              <div className="flex-1 space-y-2 text-center md:text-left">
                 <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
                    <Badge className="bg-emerald-500/20 text-emerald-400 border-none px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">
                       Passport Quark-SIG
                    </Badge>
                    <Badge className="bg-white/5 text-white/60 border-none px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center gap-2">
                       <Flame className="h-3 w-3 text-orange-500" /> 12 Dias de Streak
                    </Badge>
                 </div>
                 <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-white">
                    Passaporte de <span className="italic">Competências</span>
                 </h1>
                 <p className="text-sm text-white/80 font-medium max-w-xl italic">
                    Desenvolva suas soft skills, conquiste micro-certificações e mapeie seu futuro profissional integrando currículo BNCC e gamificação.
                 </p>
              </div>

              <div className="flex items-center gap-6">
                 <div className="text-center px-6 border-r border-white/10">
                    <p className="text-2xl font-black text-white leading-none">2.450</p>
                    <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mt-1">XP Total</p>
                 </div>
                 <div className="text-center px-6">
                    <p className="text-2xl font-black text-white leading-none">08</p>
                    <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mt-1">Certificados</p>
                 </div>
              </div>
           </div>
           
           <Star className="absolute -right-10 -bottom-10 h-64 w-64 text-white/[0.02] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
           {/* Radar Chart Section */}
           <Card className="lg:col-span-5 rounded-[3rem] border-none bg-white shadow-premium p-8 overflow-hidden relative group">
              <div className="relative z-10">
                 <div className="flex items-center justify-between mb-8">
                    <div className="space-y-1">
                       <h3 className="text-xl font-black text-slate-950 tracking-tighter uppercase">Skill Mapping</h3>
                       <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest italic">Análise de Competências Quark v4</p>
                    </div>
                    <Button size="icon" variant="ghost" className="rounded-2xl bg-slate-50 text-primary">
                       <Brain className="h-5 w-5" />
                    </Button>
                 </div>
                 
                 <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                       <RadarChart cx="50%" cy="50%" outerRadius="80%" data={skillData}>
                          <PolarGrid stroke="#f1f5f9" />
                          <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fontWeight: 900, fill: '#64748b' }} />
                          <PolarRadiusAxis angle={30} domain={[0, 150]} tick={false} axisLine={false} />
                          <Radar
                             name="Competências"
                             dataKey="A"
                             stroke="hsl(var(--primary))"
                             fill="hsl(var(--primary))"
                             fillOpacity={0.15}
                             strokeWidth={3}
                          />
                       </RadarChart>
                    </ResponsiveContainer>
                 </div>

                 <div className="grid grid-cols-2 gap-4 mt-8">
                    <div className="p-4 rounded-3xl bg-emerald-50 border border-emerald-100 group-hover:bg-emerald-100 transition-colors">
                       <p className="text-[8px] font-black text-emerald-600 uppercase tracking-widest">Fortaleza Principal</p>
                       <p className="text-sm font-black text-slate-950 uppercase tracking-tight">Comunicação</p>
                    </div>
                    <div className="p-4 rounded-3xl bg-amber-50 border border-amber-100 group-hover:bg-amber-100 transition-colors">
                       <p className="text-[8px] font-black text-amber-600 uppercase tracking-widest">Ponto de Foco</p>
                       <p className="text-sm font-black text-slate-950 uppercase tracking-tight">Inovação</p>
                    </div>
                 </div>
              </div>
           </Card>

           {/* Learning Paths (Trilhas) Section */}
           <Card className="lg:col-span-7 rounded-[3rem] border-none bg-white shadow-premium p-8 flex flex-col">
              <div className="flex items-center justify-between mb-10">
                 <div className="space-y-1">
                    <h3 className="text-xl font-black text-slate-950 tracking-tighter uppercase">Minhas Trilhas</h3>
                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest italic">Jornada de Aprendizagem Gamificada</p>
                 </div>
                 <div className="flex gap-2 bg-slate-50 p-1.5 rounded-2xl">
                    {["Ativas", "Concluídas"].map((t) => (
                       <button 
                         key={t}
                         onClick={() => setActiveTab(t.toLowerCase())}
                         className={cn(
                           "px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all",
                           activeTab === t.toLowerCase() ? "bg-slate-950 text-white shadow-lg" : "text-slate-400 hover:text-slate-600"
                         )}
                       >
                          {t}
                       </button>
                    ))}
                 </div>
              </div>

              <div className="space-y-4 flex-1">
                 {trilhas.map((trilha) => (
                    <div 
                      key={trilha.id} 
                      onClick={() => {
                        setActiveStep(mockSteps[0]);
                        setIsPlayerOpen(true);
                      }}
                      className="p-6 rounded-[2.5rem] border border-primary/5 hover:border-primary/20 hover:bg-slate-50 transition-all group cursor-pointer relative overflow-hidden"
                    >
                       <div className="flex items-center justify-between mb-4 relative z-10">
                          <div className="flex items-center gap-4">
                             <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform", trilha.bg, trilha.color)}>
                                <trilha.icon className="h-6 w-6" />
                             </div>
                             <div>
                                <h4 className="text-sm font-black text-slate-950 uppercase tracking-tight">{trilha.name}</h4>
                                <div className="flex items-center gap-2 mt-1">
                                   <Badge variant="outline" className="text-[8px] font-black uppercase border-primary/10 text-primary/60">{trilha.level}</Badge>
                                   <span className="text-[9px] font-black text-muted-foreground uppercase">{trilha.status}</span>
                                </div>
                             </div>
                          </div>
                          <div className="text-right">
                             <span className="text-lg font-black text-slate-950">{trilha.progress}%</span>
                          </div>
                       </div>
                       <Progress value={trilha.progress} className="h-2 bg-slate-100 relative z-10" />
                       <Sparkles className="absolute -right-4 -bottom-4 h-16 w-16 text-primary/[0.03] group-hover:rotate-12 transition-transform" />
                    </div>
                 ))}
              </div>

              <Button className="w-full h-14 bg-slate-950 text-white rounded-3xl font-black text-[10px] uppercase tracking-[0.2em] mt-8 shadow-xl shadow-slate-950/20 group">
                 Explorar Catálogo de Trilhas <ChevronRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
           </Card>
        </div>

        {/* Micro-certificações Gallery */}
        <div className="space-y-6">
           <div className="flex items-center justify-between px-4">
              <div className="flex items-center gap-4">
                 <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <Award className="h-5 w-5" />
                 </div>
                 <h3 className="text-lg font-black text-slate-950 tracking-tighter uppercase">Minhas Micro-certificações</h3>
              </div>
              <button className="text-[9px] font-black text-primary uppercase tracking-widest hover:underline">Ver Todas</button>
           </div>

           <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6 px-4">
              {badges.map((badge) => (
                 <div key={badge.id} className="aspect-square rounded-[2rem] bg-white shadow-premium p-6 flex flex-col items-center justify-center text-center group hover:-translate-y-2 transition-all border border-transparent hover:border-primary/20">
                    <div className={cn("w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center mb-4 shadow-inner group-hover:rotate-12 transition-transform", badge.color)}>
                       <badge.icon className="h-8 w-8" />
                    </div>
                    <p className="text-[10px] font-black text-slate-950 uppercase tracking-tight leading-tight">{badge.name}</p>
                    <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest mt-2">Emitido em 04/24</p>
                 </div>
              ))}
              <div className="aspect-square rounded-[2rem] bg-slate-50 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center p-6 group cursor-pointer hover:bg-slate-100 transition-colors">
                 <Lock className="h-8 w-8 text-slate-300 group-hover:scale-110 transition-transform mb-2" />
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-tight">Bloqueado</p>
              </div>
           </div>
        </div>

        {/* Action Bottom Section */}
        <Card className="rounded-[3rem] border-none bg-gradient-to-r from-primary to-indigo-600 p-10 text-white overflow-hidden relative shadow-2xl mx-4">
           <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-10">
              <div className="space-y-4 text-center md:text-left">
                 <h3 className="text-3xl font-black tracking-tighter uppercase">Sincronize com a Quark</h3>
                 <p className="text-sm text-white/70 font-medium max-w-xl italic leading-relaxed">
                    Você já conquistou competências em trilhas externas? Importe seus certificados e horas da Plataforma Quark para seu currículo escolar oficial.
                 </p>
              </div>
              <Button className="h-14 px-10 bg-white text-primary hover:bg-slate-100 rounded-3xl font-black text-[11px] uppercase tracking-[0.2em] shadow-2xl transition-all active:scale-95 gap-3">
                 <Compass className="h-5 w-5" /> Conectar via Quark API
              </Button>
           </div>
           <Layout className="absolute -left-10 -bottom-10 h-64 w-64 text-white/[0.05] group-hover:rotate-12 transition-transform duration-1000" />
        </Card>

        {isPlayerOpen && activeStep && (
          <SkillStepPlayer 
            step={activeStep}
            onClose={() => setIsPlayerOpen(false)}
            onComplete={handleCompleteStep}
            isLastStep={false}
          />
        )}
      </div>
    </PageTransition>
  );
}

// Minimalist Apple Icon Placeholder
const _Apple = (props: any) => <Layout {...props} />;
