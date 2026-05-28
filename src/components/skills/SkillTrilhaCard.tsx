import { cn } from "@/lib/utils";
import { Sparkles, ArrowRight, ShieldCheck, Trophy } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface SkillTrilhaCardProps {
  title: string;
  category: string;
  progress: number;
  level: number;
  icon?: any;
  color?: string;
  onClick?: () => void;
}

export function SkillTrilhaCard({ 
  title, 
  category, 
  progress, 
  level, 
  icon: Icon = Sparkles,
  color = "primary",
  onClick 
}: SkillTrilhaCardProps) {
  return (
    <div 
      onClick={onClick}
      className={cn(
        "group relative p-6 rounded-[2rem] bg-white border border-primary/5 shadow-soft transition-all duration-500 cursor-pointer",
        "hover:bg-slate-50 hover:border-primary/20 hover:-translate-y-1 hover:shadow-premium"
      )}
    >
      {/* Background Glow */}
      <div className={cn(
        "absolute -top-10 -right-10 w-32 h-32 blur-[60px] opacity-0 group-hover:opacity-10 transition-opacity rounded-full",
        `bg-${color}`
      )} />

      <div className="flex items-start justify-between mb-8">
        <div className={cn(
          "w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500 group-hover:scale-110",
          `bg-${color}/10 text-${color}`
        )}>
          <Icon className="h-7 w-7" />
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-black/5">
          <Trophy className="h-3 w-3 text-yellow-500" />
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Nível {level}</span>
        </div>
      </div>

      <div className="space-y-2 mb-6">
        <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">{category}</p>
        <h3 className="text-xl font-black text-slate-950 tracking-tighter leading-tight group-hover:text-primary transition-colors">
          {title}
        </h3>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          <span>Progresso da Trilha</span>
          <span className="text-slate-600">{progress}%</span>
        </div>
        <Progress value={progress} className="h-1.5 bg-slate-100" />
      </div>

      <div className="mt-8 flex items-center justify-between pt-6 border-t border-slate-100">
        <div className="flex -space-x-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="w-6 h-6 rounded-full border-2 border-white bg-slate-200 flex items-center justify-center">
              <ShieldCheck className="h-3 w-3 text-slate-400" />
            </div>
          ))}
        </div>
        <button className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-primary transition-all">
          Continuar <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
