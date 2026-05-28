import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Video, ChevronLeft, GraduationCap, Laptop } from "lucide-react";
import { toast } from "sonner";
import { SpotWorldEmbed } from "@/components/spot/SpotWorldEmbed";
import { SpotGovernanceStatus } from "@/components/spot/SpotHubSelector";

interface LessonPlayerViewProps {
  lesson: any;
  onBack: () => void;
  canManage: boolean;
}

export default function LessonPlayerView({ lesson, onBack, canManage }: LessonPlayerViewProps) {
  const qc = useQueryClient();
  const [marking, setMarking] = useState(false);

  // Get module lessons for navigation
  const { data: moduleLessons } = useQuery({
    queryKey: ["module-lessons", lesson.module_id],
    queryFn: async () => {
      if (!lesson.module_id) return [];
      const { data } = await supabase
        .from("remote_lessons")
        .select("id, title, display_order")
        .eq("module_id", lesson.module_id)
        .order("display_order");
      return data || [];
    },
    enabled: !!lesson.module_id,
  });

  // Get progress for this lesson
  const { data: myProgress } = useQuery({
    queryKey: ["lesson-progress", lesson.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("lesson_progress")
        .select("*")
        .eq("lesson_id", lesson.id);
      return data?.[0] || null;
    },
  });

  const currentIndex = moduleLessons?.findIndex(l => l.id === lesson.id) ?? -1;
  const prevLesson = currentIndex > 0 ? moduleLessons?.[currentIndex - 1] : null;
  const nextLesson = currentIndex >= 0 && currentIndex < (moduleLessons?.length || 0) - 1 ? moduleLessons?.[currentIndex + 1] : null;
  const moduleProgress = moduleLessons ? `${currentIndex + 1} de ${moduleLessons.length}` : null;

  // Track access
  useEffect(() => {
    const trackAccess = async () => {
      const { data: existing } = await supabase
        .from("lesson_progress")
        .select("id")
        .eq("lesson_id", lesson.id)
        .maybeSingle();

      if (existing) {
        await supabase.from("lesson_progress").update({
          last_accessed_at: new Date().toISOString(),
          status: "in_progress",
        }).eq("id", existing.id);
      }
    };
    trackAccess();
  }, [lesson.id]);

  const markCompleted = async () => {
    setMarking(true);
    const { data: existing } = await supabase
      .from("lesson_progress")
      .select("id")
      .eq("lesson_id", lesson.id)
      .maybeSingle();

    if (existing) {
      await supabase.from("lesson_progress").update({
        status: "completed",
        completed_at: new Date().toISOString(),
      }).eq("id", existing.id);
    } else {
      await supabase.from("lesson_progress").insert({
        lesson_id: lesson.id,
        student_id: lesson.id, // placeholder — real student_id would come from context
        status: "completed",
        completed_at: new Date().toISOString(),
      });
    }
    toast.success("Aula marcada como concluída!");
    qc.invalidateQueries({ queryKey: ["lesson-progress"] });
    setMarking(false);
  };

  const getEmbedUrl = (url: string) => {
    const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    return null;
  };

  const embedUrl = lesson.video_url ? getEmbedUrl(lesson.video_url) : null;
  const isCompleted = myProgress?.status === "completed";
  const [isImmersiveMode, setIsImmersiveMode] = useState(false);

  // Mock World ID for Beta - Em produção, viria do banco de dados (spot_entities)
  const spotWorldId = (lesson as any).spot_world_id || "demo-classroom-123";

  return (
    <div className="space-y-4">
      {/* Top nav */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <Button variant="ghost" onClick={onBack} className="gap-2">
          <ChevronLeft className="h-4 w-4" /> Voltar ao Catálogo
        </Button>
        {moduleProgress && (
          <Badge variant="outline" className="text-sm">Aula {moduleProgress}</Badge>
        )}
      </div>

      {/* Module progress bar */}
      {moduleLessons && moduleLessons.length > 1 && (
        <Progress value={((currentIndex + 1) / moduleLessons.length) * 100} className="h-2" />
      )}

      {/* Video Player or Immersive World */}
      {isImmersiveMode ? (
        <div className="space-y-4">
          <SpotWorldEmbed 
            worldId={spotWorldId} 
            title={`Aula Imersiva: ${lesson.title}`} 
          />
          <SpotGovernanceStatus />
        </div>
      ) : embedUrl ? (
        <div className="aspect-video rounded-xl overflow-hidden border shadow-lg bg-black">
          <iframe
            src={embedUrl}
            title={lesson.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full"
          />
        </div>
      ) : lesson.video_url ? (
        <div className="aspect-video rounded-xl overflow-hidden border bg-muted flex items-center justify-center">
          <a href={lesson.video_url} target="_blank" rel="noopener noreferrer" className="text-primary flex items-center gap-2 text-lg">
            <Video className="h-8 w-8" /> Abrir vídeo externamente
          </a>
        </div>
      ) : null}

      {/* Lesson Info */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold">{lesson.title}</h1>
            <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground flex-wrap">
              {(lesson as any).teachers?.full_name && <span>{(lesson as any).teachers.full_name}</span>}
              {(lesson as any).subjects?.name && <span>• {(lesson as any).subjects.name}</span>}
              {(lesson as any).classes?.name && <span>• {(lesson as any).classes.name}</span>}
              {lesson.duration_minutes && (
                <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {lesson.duration_minutes} min</span>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Button 
              variant={isImmersiveMode ? "default" : "outline"} 
              className={cn("gap-2 h-12", isImmersiveMode ? "bg-indigo-600 hover:bg-indigo-700" : "border-indigo-200 text-indigo-700")}
              onClick={() => setIsImmersiveMode(!isImmersiveMode)}
            >
              {isImmersiveMode ? <Laptop className="h-4 w-4" /> : <GraduationCap className="h-4 w-4" />}
              {isImmersiveMode ? "Modo Tradicional" : "Modo Imersivo (Beta)"}
            </Button>

            {isCompleted ? (
              <Badge className="bg-success text-success-foreground gap-1 h-12 px-4 text-sm font-semibold">
                <CheckCircle2 className="h-5 w-5" /> Concluída
              </Badge>
            ) : (
              <Button onClick={markCompleted} disabled={marking} variant="outline" className="gap-2 h-12">
                <CheckCircle2 className="h-4 w-4" /> Marcar como Concluída
              </Button>
            )}
          </div>
        </div>

        {/* Content */}
        {lesson.content && (
          <div className="prose prose-sm max-w-none whitespace-pre-wrap bg-muted/30 rounded-lg p-6 border">
            {lesson.content}
          </div>
        )}
      </div>

      {/* Navigation */}
      {moduleLessons && moduleLessons.length > 1 && (
        <div className="flex items-center justify-between pt-4 border-t">
          <Button
            variant="outline"
            disabled={!prevLesson}
            onClick={() => prevLesson && onBack()}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" /> Anterior
          </Button>
          <Button
            disabled={!nextLesson}
            onClick={() => nextLesson && onBack()}
            className="gap-2"
          >
            Próxima <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
