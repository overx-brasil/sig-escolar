import { useAuth } from "@/contexts/AuthContext";
import { useTeacherGamification } from "@/hooks/useTeacherGamification";
import { Card, CardContent } from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Flame, Star, Trophy, Eye, Zap, Sparkles, Target, Award, Rocket, ShieldCheck, ClipboardList } from "lucide-react";
import { PageTransition } from "@/components/ui/page-transition";
import { cn } from "@/lib/utils";

export default function ProfessorConquistas() {
  const { profile } = useAuth();
  const isTeacher = profile?.role === "professor" || profile?.role === "desenvolvedor";
  const { gamification, isLoading, badgeDefinitions, xpProgress, xpToNextLevel } = useTeacherGamification();

  if (!isTeacher) {
    return (
      <div className="p-8 space-y-8 max-w-5xl mx-auto">
        <div className="space-y-2">
           <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase italic flex items-center gap-3">
              <Award className="h-8 w-8 text-primary" /> Conquistas <span className="text-primary">&</span> Gamificação
           </h1>
           <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Painel de visualização administrativa</p>
        </div>

        <Card className="border-none bg-slate-950 text-white rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-transparent pointer-events-none" />
          <CardContent className="p-10 flex flex-col md:flex-row items-center gap-8 relative z-10">
            <div className="h-20 w-20 rounded-[1.5rem] bg-white flex items-center justify-center text-primary shadow-2xl shrink-0 group-hover:rotate-6 transition-transform">
              <Eye className="h-10 w-10 animate-pulse" />
            </div>
            <div className="text-center md:text-left space-y-2">
              <p className="text-xl font-black uppercase tracking-tight">Modo Consultor Estratégico</p>
              <p className="text-sm text-white/50 font-medium leading-relaxed italic max-w-2xl">
                As conquistas e o sistema de progressão por XP são catalisadores da eficiência pedagógica. Aqui você monitora como os docentes estão engajados com as metas do PME e as normas do FNDE.
              </p>
            </div>
          </CardContent>
          <Sparkles className="absolute -right-12 -bottom-12 h-64 w-64 text-white/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </Card>

        <div className="space-y-6">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] px-2 italic">Badges do Ecossistema SIG-C</h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {badgeDefinitions.map((def) => (
              <Card key={def.id} className="border-primary/5 bg-white/50 backdrop-blur-sm rounded-[2rem] hover:shadow-xl transition-all group overflow-hidden">
                <CardContent className="p-6 flex flex-col items-center gap-3 text-center">
                   <div className="w-16 h-16 rounded-2xl bg-slate-50 flex items-center justify-center text-4xl group-hover:scale-110 transition-transform">
                      {def.emoji}
                   </div>
                   <div className="space-y-1">
                      <p className="text-xs font-black text-slate-800 uppercase tracking-tight">{def.name}</p>
                      <p className="text-[9px] text-slate-400 font-bold leading-tight">{def.description}</p>
                   </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-8 space-y-8 max-w-5xl mx-auto">
        <Skeleton className="h-12 w-64 rounded-xl" />
        <Skeleton className="h-64 rounded-[3rem]" />
        <div className="grid grid-cols-2 gap-6">
           <Skeleton className="h-32 rounded-[2rem]" />
           <Skeleton className="h-32 rounded-[2rem]" />
        </div>
      </div>
    );
  }

  const earnedIds = new Set(gamification?.badges?.map((b) => b.id) || []);

  return (
    <PageTransition>
      <div className="p-8 space-y-10 max-w-5xl mx-auto pb-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
           <div className="space-y-2">
              <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic flex items-center gap-3">
                 <Award className="h-10 w-10 text-primary" /> Minha <span className="text-primary italic">Jornada</span>
              </h1>
              <div className="flex items-center gap-3 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] italic">
                 <Zap className="h-3.5 w-3.5 text-primary" /> Evolução SIG-C Ativa
              </div>
           </div>
           
           <div className="flex items-center gap-4 bg-white/50 backdrop-blur-md p-4 rounded-[1.5rem] border border-primary/5 shadow-sm">
              <div className="text-right">
                 <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Minha Ofensiva</p>
                 <p className="text-lg font-black text-orange-500">{gamification?.streak_days || 0} Dias</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center text-orange-500 shadow-sm border border-orange-100">
                 <Flame className="h-7 w-7 animate-pulse" />
              </div>
           </div>
        </div>

        {/* Hero Progress Card */}
        <Card className="border-none bg-slate-950 text-white rounded-[3.5rem] shadow-2xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/30 via-indigo-600/10 to-transparent pointer-events-none" />
          <CardContent className="p-12 space-y-8 relative z-10">
            <div className="flex flex-col md:flex-row items-center justify-between gap-10">
              <div className="space-y-2 text-center md:text-left">
                <Badge className="bg-primary/20 text-primary border-none mb-2 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-widest">Nível de Docência</Badge>
                <div className="flex items-baseline gap-4 justify-center md:justify-start">
                   <h2 className="text-7xl font-black tracking-tighter uppercase">Nível {gamification?.level || 1}</h2>
                   <Rocket className="h-10 w-10 text-primary animate-bounce" />
                </div>
                <p className="text-lg text-white/50 font-medium italic">{gamification?.points || 0} XP acumulados na rede</p>
              </div>
              <div className="w-40 h-40 rounded-[3rem] bg-white p-8 flex items-center justify-center text-primary shadow-[0_0_80px_rgba(100,50,255,0.4)] rotate-3 group-hover:rotate-0 transition-transform duration-700">
                <Trophy className="h-20 w-20" />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between text-[11px] font-black uppercase tracking-[0.2em] text-white/40">
                <span>Progresso Local: {xpProgress} XP</span>
                <span>Faltam {xpToNextLevel} XP para nível {(gamification?.level || 1) + 1}</span>
              </div>
              <div className="h-4 w-full bg-white/5 rounded-full overflow-hidden p-1 border border-white/10 backdrop-blur-xl">
                 <div 
                   className="h-full bg-gradient-to-r from-primary via-indigo-400 to-primary rounded-full transition-all duration-1000 relative overflow-hidden"
                   style={{ width: `${xpProgress}%` }}
                 >
                    <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.2)_50%,transparent_75%)] bg-[length:250%_250%] animate-shimmer" />
                 </div>
              </div>
            </div>
          </CardContent>
          <Sparkles className="absolute -right-20 -bottom-20 h-96 w-96 text-white/[0.04] group-hover:rotate-12 transition-transform duration-1000" />
        </Card>

        {/* Quest Log & Badges */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
           <div className="lg:col-span-2 space-y-6">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-[0.3em] px-2 italic flex items-center gap-2">
                 <Target className="h-4 w-4 text-primary" /> Como obter Reconhecimento
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <QuestCard icon={ClipboardList} label="Chamada Diária" xp="+10" desc="Assiduidade extrema" />
                 <QuestCard icon={Zap} label="Registrar Observação" xp="+05" desc="Foco socioemocional" />
                 <QuestCard icon={Star} label="Lançar Notas" xp="+20" desc="Avaliação em dia" />
                 <QuestCard icon={ShieldCheck} label="Relatório FNDE" xp="+50" desc="Conformidade total" />
              </div>
           </div>

           <div className="space-y-6">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-[0.3em] px-2 italic">Emblemas SME</h3>
              <div className="grid grid-cols-2 gap-4">
                 {badgeDefinitions.map((def) => {
                   const earned = earnedIds.has(def.id);
                   return (
                     <Card key={def.id} className={cn(
                        "group relative rounded-[2rem] border-primary/5 transition-all duration-500 overflow-hidden",
                        earned ? "bg-white shadow-lg scale-105 border-primary/20" : "bg-slate-50/50 opacity-40 grayscale blur-[1px] hover:blur-0 transition-all"
                     )}>
                        <CardContent className="p-5 flex flex-col items-center gap-2 text-center">
                           <div className="text-4xl group-hover:scale-125 transition-transform duration-500 ease-out">
                              {def.emoji}
                           </div>
                           <p className="text-[10px] font-black text-slate-800 uppercase tracking-tight">{def.name}</p>
                           {earned && (
                              <div className="absolute top-2 right-2">
                                 <Star className="h-3 w-3 text-primary fill-primary animate-pulse" />
                              </div>
                           )}
                        </CardContent>
                     </Card>
                   );
                 })}
              </div>
           </div>
        </div>

        {/* Encouraging Footer */}
        <div className="pt-12 text-center">
           <p className="text-sm text-slate-400 font-medium italic max-w-2xl mx-auto leading-relaxed">
              "O professor é a espinha dorsal de qualquer sociedade. Seu engajamento com os dados e ferramentas do SIG-C reflete diretamente na qualidade da educação de Santa Quitéria."
           </p>
        </div>
      </div>
    </PageTransition>
  );
}

function QuestCard({ icon: Icon, label, xp, desc }: any) {
  return (
    <Card className="border-none bg-white/70 backdrop-blur-md rounded-2xl p-5 shadow-sm hover:shadow-md transition-all group border border-primary/5">
       <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all">
             <Icon className="h-5 w-5" />
          </div>
          <div className="flex-1">
             <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-800 leading-none">{label}</span>
                <Badge variant="secondary" className="bg-primary/5 text-primary border-none text-[8px] font-black px-2">{xp} XP</Badge>
             </div>
             <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1 opacity-60">{desc}</p>
          </div>
       </div>
    </Card>
  );
}
