import { Button } from "@/components/ui/button";
import { Play, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface HeroBannerProps {
  lesson: {
    id: string;
    title: string;
    description?: string | null;
    thumbnail_url?: string | null;
    duration_minutes?: number | null;
    classes?: { name: string } | null;
    subjects?: { name: string } | null;
    teachers?: { full_name: string } | null;
  } | null;
  onPlay: (lesson: any) => void;
}

export default function HeroBanner({ lesson, onPlay }: HeroBannerProps) {
  if (!lesson) {
    return (
      <div className="relative min-h-[360px] rounded-2xl overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-primary/40 flex items-end p-8">
        <div className="relative z-10 max-w-2xl space-y-3">
          <h1 className="text-4xl font-extrabold text-white tracking-tight">Aulas Remotas</h1>
          <p className="text-lg text-white/70">Sua plataforma de aprendizagem online. Explore módulos, assista aulas e acompanhe seu progresso.</p>
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
      </div>
    );
  }

  return (
    <div className="relative min-h-[400px] rounded-2xl overflow-hidden flex items-end cursor-pointer group" onClick={() => onPlay(lesson)}>
      {/* Background */}
      {lesson.thumbnail_url ? (
        <img
          src={lesson.thumbnail_url}
          alt={lesson.title}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-primary/30 to-slate-800" />
      )}

      {/* Gradient overlays */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent" />

      {/* Content */}
      <div className="relative z-10 p-8 pb-10 max-w-2xl space-y-4">
        <div className="flex items-center gap-2">
          {(lesson as any).subjects?.name && (
            <Badge className="bg-white/20 text-white border-white/20 backdrop-blur-sm text-xs">
              {(lesson as any).subjects.name}
            </Badge>
          )}
          {(lesson as any).classes?.name && (
            <Badge className="bg-white/20 text-white border-white/20 backdrop-blur-sm text-xs">
              {(lesson as any).classes.name}
            </Badge>
          )}
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-tight drop-shadow-lg">
          {lesson.title}
        </h1>

        {lesson.description && (
          <p className="text-sm md:text-base text-white/80 line-clamp-2 max-w-lg">
            {lesson.description}
          </p>
        )}

        <div className="flex items-center gap-2 text-sm text-white/60">
          {(lesson as any).teachers?.full_name && <span>{(lesson as any).teachers.full_name}</span>}
          {lesson.duration_minutes && <span>• {lesson.duration_minutes} min</span>}
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Button
            size="lg"
            className="gap-2 bg-white text-black hover:bg-white/90 font-bold text-base px-8 shadow-xl"
            onClick={(e) => { e.stopPropagation(); onPlay(lesson); }}
          >
            <Play className="h-5 w-5 fill-current" /> Assistir
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="gap-2 border-white/30 text-white hover:bg-white/10 backdrop-blur-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <Info className="h-5 w-5" /> Mais Info
          </Button>
        </div>
      </div>
    </div>
  );
}
