import { Play, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface LessonThumbnailCardProps {
  lesson: {
    id: string;
    title: string;
    thumbnail_url?: string | null;
    duration_minutes?: number | null;
    is_published?: boolean | null;
    created_at?: string | null;
    classes?: { name: string } | null;
    subjects?: { name: string } | null;
    teachers?: { full_name: string } | null;
  };
  progress?: number; // 0-100
  onClick: () => void;
}

export default function LessonThumbnailCard({ lesson, progress, onClick }: LessonThumbnailCardProps) {
  const isNew = lesson.created_at
    ? (Date.now() - new Date(lesson.created_at).getTime()) < 7 * 24 * 60 * 60 * 1000
    : false;

  return (
    <div
      className="group relative flex-shrink-0 w-[260px] md:w-[300px] cursor-pointer rounded-lg overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 hover:z-10"
      onClick={onClick}
    >
      {/* Thumbnail */}
      <div className="relative aspect-video bg-gradient-to-br from-slate-800 to-slate-700 overflow-hidden">
        {lesson.thumbnail_url ? (
          <img
            src={lesson.thumbnail_url}
            alt={lesson.title}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/60 to-primary/30">
            <Play className="h-10 w-10 text-white/30" />
          </div>
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

        {/* Play button overlay on hover */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="bg-white/90 rounded-full p-3 shadow-xl transform group-hover:scale-110 transition-transform">
            <Play className="h-6 w-6 text-primary fill-primary" />
          </div>
        </div>

        {/* Badges */}
        <div className="absolute top-2 left-2 flex gap-1.5">
          {isNew && (
            <Badge className="bg-red-600 text-white border-0 text-[10px] font-bold px-1.5 py-0.5 uppercase">
              Novo
            </Badge>
          )}
          {!lesson.is_published && (
            <Badge className="bg-muted text-muted-foreground border-0 text-[10px] px-1.5 py-0.5">
              Rascunho
            </Badge>
          )}
        </div>

        {/* Duration */}
        {lesson.duration_minutes && (
          <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">
            <Clock className="h-2.5 w-2.5" />
            {lesson.duration_minutes} min
          </div>
        )}

        {/* Title on image */}
        <div className="absolute bottom-2 left-2 right-2">
          <h4 className="text-white text-sm font-semibold line-clamp-2 drop-shadow-lg leading-tight">
            {lesson.title}
          </h4>
          <p className="text-white/60 text-[11px] mt-0.5 truncate">
            {(lesson as any).teachers?.full_name || (lesson as any).subjects?.name || ""}
          </p>
        </div>

        {/* Progress bar at bottom */}
        {progress !== undefined && progress > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            <div
              className="h-full bg-red-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
