import { Button } from "@/components/ui/button";
import { Play, Clock } from "lucide-react";

interface ContinueWatchingBannerProps {
  lesson: {
    id: string;
    title: string;
    thumbnail_url?: string | null;
    duration_minutes?: number | null;
    classes?: { name: string } | null;
    subjects?: { name: string } | null;
    teachers?: { full_name: string } | null;
  } | null;
  watchedSeconds: number;
  onContinue: () => void;
}

export default function ContinueWatchingBanner({ lesson, watchedSeconds, onContinue }: ContinueWatchingBannerProps) {
  if (!lesson) return null;

  const totalSeconds = (lesson.duration_minutes || 0) * 60;
  const progress = totalSeconds > 0 ? Math.min(Math.round((watchedSeconds / totalSeconds) * 100), 100) : 0;

  return (
    <div
      className="relative rounded-xl overflow-hidden min-h-[140px] flex items-center cursor-pointer group"
      onClick={onContinue}
    >
      {/* Background */}
      {lesson.thumbnail_url ? (
        <img
          src={lesson.thumbnail_url}
          alt=""
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-r from-primary to-primary/60" />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />

      {/* Content */}
      <div className="relative z-10 flex items-center justify-between gap-4 flex-wrap w-full px-6 py-5">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-red-400 uppercase tracking-wider">Continuar assistindo</p>
          <h3 className="text-xl font-bold text-white">{lesson.title}</h3>
          <div className="flex items-center gap-3 text-sm text-white/60">
            {(lesson as any).subjects?.name && <span>{(lesson as any).subjects.name}</span>}
            {(lesson as any).classes?.name && <span>• {(lesson as any).classes.name}</span>}
            {lesson.duration_minutes && (
              <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {lesson.duration_minutes} min</span>
            )}
          </div>
          {progress > 0 && (
            <div className="flex items-center gap-2 mt-2">
              <div className="h-1 w-56 bg-white/20 rounded-full overflow-hidden">
                <div className="h-full bg-red-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
              </div>
              <span className="text-xs text-white/60">{progress}%</span>
            </div>
          )}
        </div>
        <Button
          onClick={(e) => { e.stopPropagation(); onContinue(); }}
          size="lg"
          className="gap-2 bg-white text-black hover:bg-white/90 font-bold shadow-xl"
        >
          <Play className="h-5 w-5 fill-current" /> Continuar
        </Button>
      </div>

      {/* Bottom progress bar */}
      {progress > 0 && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10">
          <div className="h-full bg-red-500" style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  );
}
