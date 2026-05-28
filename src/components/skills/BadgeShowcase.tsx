import { cn } from "@/lib/utils";
import { Trophy, Medal, Star, ShieldCheck, Zap } from "lucide-react";

const BADGE_ICONS: Record<string, any> = {
  explorer: Star,
  master: Trophy,
  veteran: Medal,
  security: ShieldCheck,
  fast: Zap
};

interface Badge {
  id: string;
  name: string;
  description: string;
  icon_type: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  unlocked_at?: string;
}

export function BadgeShowcase({ badges }: { badges: Badge[] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
      {badges.map((badge) => {
        const Icon = BADGE_ICONS[badge.icon_type] || Trophy;
        const isLocked = !badge.unlocked_at;

        return (
          <div 
            key={badge.id}
            className={cn(
              "relative p-5 rounded-[2rem] border transition-all duration-500 flex flex-col items-center text-center gap-3 shadow-soft",
              isLocked 
                ? "bg-slate-50 border-black/5 grayscale opacity-40" 
                : "bg-white border-primary/5 hover:border-primary/30 hover:bg-slate-50 hover:-translate-y-1 hover:shadow-premium"
            )}
          >
            <div className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner",
              badge.rarity === 'legendary' ? "bg-yellow-500/10 text-yellow-500" :
              badge.rarity === 'epic' ? "bg-purple-500/10 text-purple-500" :
              badge.rarity === 'rare' ? "bg-blue-500/10 text-blue-500" :
              "bg-primary/10 text-primary"
            )}>
              <Icon className="h-6 w-6" />
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-900 uppercase tracking-tighter truncate w-full max-w-[100px]">
                {badge.name}
              </p>
              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">
                {isLocked ? "Bloqueado" : "Conquistado"}
              </p>
            </div>

            {/* Rarity Indicator */}
            {!isLocked && (
              <div className={cn(
                "absolute top-2 right-2 w-1.5 h-1.5 rounded-full",
                badge.rarity === 'legendary' ? "bg-yellow-500" :
                badge.rarity === 'epic' ? "bg-purple-500" :
                badge.rarity === 'rare' ? "bg-blue-500" :
                "bg-primary"
              )} />
            )}
          </div>
        );
      })}
    </div>
  );
}
