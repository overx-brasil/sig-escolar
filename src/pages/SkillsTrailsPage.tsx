import { PageTransition } from "@/components/ui/page-transition";
import { Sparkles, Trophy, Brain, Target, Star, Filter, Flame, Clock, PlayCircle, GraduationCap, Medal, Zap, Shield } from "lucide-react";
import { SkillTrilhaCard } from "@/components/skills/SkillTrilhaCard";
import { BadgeShowcase } from "@/components/skills/BadgeShowcase";
import { useSkillProgress } from "@/hooks/useSkillProgress";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";

const CATEGORIAS_OFICIAIS = [
  { id: 'todas', label: 'Todas as Trilhas', icon: Sparkles },
  { id: 'socioemocional', label: 'Socioemocional', icon: Brain },
  { id: 'comunicacao', label: 'Comunicação', icon: Target },
  { id: 'pensamento_critico', label: 'Pensamento Crítico', icon: Zap },
  { id: 'colaboracao', label: 'Colaboração', icon: GraduationCap },
  { id: 'cidadania', label: 'Cidadania', icon: Shield },
  { id: 'criatividade', label: 'Criatividade', icon: Star },
  { id: 'digital', label: 'Digital', icon: PlayCircle },
];

export default function SkillsTrailsPage() {
  const { progress, isLoading } = useSkillProgress();
  const [activeCategory, setActiveCategory] = useState('todas');

  return (
    <PageTransition>
      <div className="p-6 md:p-10 space-y-12 max-w-7xl mx-auto pb-24 font-sans text-slate-950">
        
        {/* Superior Gamification Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-primary animate-sparkle" />
              <span className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">Passaporte de Habilidades</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-black text-slate-950 tracking-tighter leading-[0.9]">
              Ecossistema de <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-indigo-600 to-primary animate-gradient-x">
                Competências
              </span>
            </h1>
            <p className="text-slate-500 text-sm max-w-lg font-medium leading-relaxed italic">
              Desenvolva habilidades do século 21 conectadas à BNCC e à metodologia CASEL através de missões gamificadas.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-6 rounded-[2rem] bg-white border border-primary/5 shadow-soft flex flex-col justify-center items-center text-center gap-2 hover:bg-slate-50 transition-all">
              <div className="w-12 h-12 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-500 mb-2">
                <Flame className="h-6 w-6" />
              </div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sequência</p>
              <p className="text-3xl font-black text-slate-950 tracking-tighter">12 <span className="text-sm text-slate-300">dias</span></p>
            </div>
            <div className="p-6 rounded-[2rem] bg-white border border-primary/5 shadow-soft flex flex-col justify-center items-center text-center gap-2 hover:bg-slate-50 transition-all relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center text-yellow-500 mb-2 relative z-10">
                <Trophy className="h-6 w-6" />
              </div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest relative z-10">Nível 5</p>
              <p className="text-3xl font-black text-slate-950 tracking-tighter relative z-10">1.4k <span className="text-sm text-slate-300">XP</span></p>
            </div>
          </div>
        </div>

        {/* Continue Learning - Active Trail */}
        <div className="relative p-8 md:p-10 rounded-[3rem] bg-gradient-to-r from-primary/5 to-indigo-600/5 border border-primary/10 backdrop-blur-xl overflow-hidden group cursor-pointer shadow-premium">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[100px] opacity-20 group-hover:opacity-30 transition-opacity translate-x-1/3 -translate-y-1/3" />
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <BadgeShowcase badges={[{ id: '1', name: '', description: '', icon_type: 'fast', rarity: 'epic', unlocked_at: 'now' }]} />
                <span className="text-[10px] font-black text-primary uppercase tracking-widest bg-primary/10 px-3 py-1 rounded-full">Retomar Missão</span>
              </div>
              <div>
                <h2 className="text-3xl font-black text-slate-950 tracking-tighter">Comunicação Não-Violenta</h2>
                <p className="text-slate-500 font-medium text-sm mt-1 italic">Série Socioemocional • Módulo 2 de 5</p>
              </div>
              <div className="flex items-center gap-6 pt-2">
                <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-widest">
                  <Clock className="h-4 w-4 text-primary" /> ~ 15 min
                </div>
                <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-widest">
                  <Star className="h-4 w-4 text-yellow-500" /> +50 XP
                </div>
              </div>
            </div>
            
            <div className="shrink-0 flex flex-col items-center gap-4">
              <div className="relative w-24 h-24">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" className="stroke-slate-100 fill-none" strokeWidth="8" />
                  <circle cx="50" cy="50" r="40" className="stroke-primary fill-none transition-all duration-1000 ease-out" strokeWidth="8" strokeDasharray="251.2" strokeDashoffset="100.48" strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-black text-slate-950">60%</span>
                </div>
              </div>
              <Button className="w-full bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-primary/20">
                Continuar Agora
              </Button>
            </div>
          </div>
        </div>

        {/* Categories Tab Bar */}
        <div className="relative">
          <div className="flex gap-3 overflow-x-auto pb-4 pt-2 scrollbar-hide snap-x">
            {CATEGORIAS_OFICIAIS.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.id;
              return (
                <button 
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`snap-center flex items-center gap-2 px-6 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap border ${
                    isActive 
                      ? "bg-primary text-white border-transparent shadow-xl shadow-primary/20 scale-105" 
                      : "bg-white text-slate-400 border-primary/5 hover:bg-slate-50 hover:text-primary shadow-soft"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'text-white' : ''}`} />
                  {cat.label}
                </button>
              );
            })}
          </div>
          <div className="absolute right-0 top-0 bottom-4 w-24 bg-gradient-to-l from-white to-transparent pointer-events-none" />
        </div>

        {/* Curated Videos Section (Microlearning) */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-slate-950 tracking-tighter uppercase flex items-center gap-3">
              <PlayCircle className="text-rose-500" /> Microlearning Rápido
            </h2>
            <button className="text-[10px] font-black text-slate-400 hover:text-primary uppercase tracking-widest transition-colors">Ver todos</button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((v) => (
              <div key={v} className="group relative rounded-[2rem] overflow-hidden bg-white border border-primary/5 shadow-soft cursor-pointer hover:shadow-premium transition-all">
                <div className="aspect-video bg-slate-100 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 to-transparent z-10 opacity-80" />
                  <img src={`https://picsum.photos/seed/${v+20}/600/400`} alt="Thumbnail" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  <div className="absolute inset-0 z-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-14 h-14 rounded-full bg-primary/90 flex items-center justify-center text-white backdrop-blur-md shadow-2xl">
                      <PlayCircle className="h-6 w-6" />
                    </div>
                  </div>
                  <div className="absolute bottom-4 left-4 z-20">
                    <span className="px-2 py-1 bg-black/50 backdrop-blur-md rounded-md text-[9px] font-bold text-white uppercase tracking-widest border border-white/10">05:20</span>
                  </div>
                </div>
                <div className="p-5">
                  <p className="text-[9px] font-black text-primary uppercase tracking-widest mb-1">Pensamento Crítico</p>
                  <h3 className="text-sm font-bold text-slate-950 leading-snug line-clamp-2 group-hover:text-primary transition-colors">Como identificar vieses em notícias e redes sociais</h3>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Trail Catalog Grid */}
        <div className="space-y-6 pt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-slate-950 tracking-tighter uppercase">Catálogo de Missões</h2>
            <Button variant="outline" size="sm" className="h-9 rounded-xl border-primary/10 bg-white text-slate-400 text-[9px] uppercase tracking-widest shadow-soft">
              <Filter className="h-3 w-3 mr-2" /> Nível Acadêmico
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {isLoading ? (
              [1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-80 rounded-[2rem] bg-slate-50 border border-primary/5 shadow-soft" />)
            ) : (
              progress?.map((p) => (
                <SkillTrilhaCard
                  key={p.id}
                  title={p.skill.name}
                  category={p.skill.category}
                  progress={p.score}
                  level={p.level}
                  icon={p.skill.category === 'Socioemocional' ? Brain : Target}
                  color={p.score === 100 ? "emerald-500" : "primary"}
                />
              ))
            )}
          </div>
        </div>

        {/* Full Badges / Gamification Profile Section */}
        <div className="p-8 md:p-10 rounded-[3rem] bg-white border border-primary/10 shadow-premium space-y-10 mt-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center text-white shadow-xl shadow-orange-500/20">
                <Medal className="h-7 w-7" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-slate-950 tracking-tighter uppercase">Minhas Conquistas</h2>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1 italic">12 de 45 Badges Desbloqueados</p>
              </div>
            </div>
            <button className="px-5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-primary/5 text-[10px] font-black text-slate-600 uppercase tracking-widest transition-all shadow-soft">Ver Coleção Completa</button>
          </div>

          <BadgeShowcase 
            badges={[
              { id: '1', name: 'Primeiros Passos', description: 'Concluiu a primeira trilha', icon_type: 'explorer', rarity: 'common', unlocked_at: '2026-04-20' },
              { id: '2', name: 'Mestre Socioemocional', description: 'Nível 10 em Autogestão', icon_type: 'master', rarity: 'legendary' },
              { id: '3', name: 'Veloz', description: 'Completou trilha em 24h', icon_type: 'fast', rarity: 'rare', unlocked_at: '2026-04-25' },
              { id: '4', name: 'Defensor Digital', description: 'Concluiu Trilha de Segurança', icon_type: 'security', rarity: 'epic' },
              { id: '5', name: 'Colaborador Ativo', description: 'Ajudou 5 colegas', icon_type: 'veteran', rarity: 'rare', unlocked_at: '2026-05-01' },
            ]} 
          />
        </div>

      </div>
    </PageTransition>
  );
}
