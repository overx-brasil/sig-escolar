import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, FolderPlus } from "lucide-react";
import HeroBanner from "./HeroBanner";
import ContinueWatchingBanner from "./ContinueWatchingBanner";
import LessonCarousel from "./LessonCarousel";
import ModuleFormDialog from "./ModuleFormDialog";
import LessonFormDialog from "./LessonFormDialog";
import { Skeleton } from "@/components/ui/skeleton";

interface LessonCatalogTabProps {
  canManage: boolean;
  onSelectLesson: (lesson: any) => void;
  classes: any[];
  subjects: any[];
  teachers: any[];
}

export default function LessonCatalogTab({ canManage, onSelectLesson, classes, subjects, teachers }: LessonCatalogTabProps) {
  const [moduleDialogOpen, setModuleDialogOpen] = useState(false);
  const [lessonDialogOpen, setLessonDialogOpen] = useState(false);
  const [editModule, setEditModule] = useState<any>(null);
  const [editLesson, setEditLesson] = useState<any>(null);
  const [filterClass, setFilterClass] = useState("all");
  const [filterSubject, setFilterSubject] = useState("all");

  const { data: modules, isLoading: loadingModules } = useQuery({
    queryKey: ["lesson-modules"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lesson_modules")
        .select("*, classes(name), subjects(name), teachers(full_name)")
        .order("display_order");
      if (error) throw error;
      return data;
    },
  });

  const { data: lessons } = useQuery({
    queryKey: ["remote-lessons"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("remote_lessons")
        .select("*, classes(name, schools(name)), subjects(name), teachers(full_name)")
        .order("display_order");
      if (error) throw error;
      return data;
    },
  });

  const { data: progress } = useQuery({
    queryKey: ["lesson-progress-all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("lesson_progress").select("*");
      if (error) throw error;
      return data;
    },
  });

  // Progress map
  const progressMap: Record<string, { status: string; watched_seconds: number }> = {};
  progress?.forEach(p => {
    progressMap[p.lesson_id] = { status: p.status || "not_started", watched_seconds: p.watched_seconds || 0 };
  });

  // Continue watching
  const lastInProgress = progress
    ?.filter(p => p.status === "in_progress")
    .sort((a, b) => new Date(b.last_accessed_at || 0).getTime() - new Date(a.last_accessed_at || 0).getTime())[0];
  const continueLesson = lastInProgress ? lessons?.find(l => l.id === lastInProgress.lesson_id) : null;

  // Hero: featured lesson (most recent published, or first module's first lesson)
  const featuredLesson = lessons?.find(l => l.is_published) || lessons?.[0] || null;

  // Group lessons by module
  const lessonsByModule = (moduleId: string) => lessons?.filter(l => l.module_id === moduleId) || [];
  const unmoduleLessons = lessons?.filter(l => !l.module_id) || [];

  const filtered = (list: any[]) => list.filter(m => {
    if (filterClass !== "all" && m.class_id !== filterClass) return false;
    if (filterSubject !== "all" && m.subject_id !== filterSubject) return false;
    return true;
  });

  if (loadingModules) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-[400px] rounded-2xl" />
        <Skeleton className="h-8 w-48" />
        <div className="flex gap-3">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-[170px] w-[300px] rounded-lg flex-shrink-0" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 -mx-2 md:-mx-4">
      {/* Hero Banner */}
      <div className="px-2 md:px-4">
        <HeroBanner lesson={featuredLesson} onPlay={onSelectLesson} />
      </div>

      {/* Management bar */}
      <div className="flex items-center justify-between flex-wrap gap-3 px-2 md:px-4">
        <div className="flex gap-2 flex-wrap">
          <Select value={filterClass} onValueChange={setFilterClass}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Todas as turmas" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as turmas</SelectItem>
              {classes?.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterSubject} onValueChange={setFilterSubject}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Todas as disciplinas" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as disciplinas</SelectItem>
              {subjects?.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {canManage && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { setEditModule(null); setModuleDialogOpen(true); }} className="gap-2">
              <FolderPlus className="h-4 w-4" /> Novo Módulo
            </Button>
            <Button onClick={() => { setEditLesson(null); setLessonDialogOpen(true); }} className="gap-2">
              <Plus className="h-4 w-4" /> Nova Aula
            </Button>
          </div>
        )}
      </div>

      {/* Continue Watching */}
      {continueLesson && (
        <div className="px-2 md:px-4">
          <ContinueWatchingBanner
            lesson={continueLesson}
            watchedSeconds={lastInProgress?.watched_seconds || 0}
            onContinue={() => onSelectLesson(continueLesson)}
          />
        </div>
      )}

      {/* Module carousels */}
      {filtered(modules || []).map(mod => {
        const modLessons = filtered(lessonsByModule(mod.id));
        if (!modLessons.length) return null;
        return (
          <div key={mod.id} className="px-2 md:px-4">
            <LessonCarousel
              title={mod.title}
              lessons={modLessons}
              progress={progressMap}
              onSelectLesson={onSelectLesson}
            />
          </div>
        );
      })}

      {/* Unmoduled lessons */}
      {filtered(unmoduleLessons).length > 0 && (
        <div className="px-2 md:px-4">
          <LessonCarousel
            title="Aulas Avulsas"
            lessons={filtered(unmoduleLessons)}
            progress={progressMap}
            onSelectLesson={onSelectLesson}
          />
        </div>
      )}

      {/* Empty state */}
      {(modules?.length === 0 && unmoduleLessons.length === 0) && (
        <div className="text-center py-20 text-muted-foreground px-4">
          <div className="mx-auto w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-4">
            <Plus className="h-8 w-8 opacity-40" />
          </div>
          <p className="text-lg font-medium">Nenhum conteúdo disponível</p>
          {canManage && <p className="text-sm mt-1">Crie um módulo ou aula para começar</p>}
        </div>
      )}

      {/* Dialogs */}
      {moduleDialogOpen && (
        <ModuleFormDialog
          open={moduleDialogOpen}
          onOpenChange={setModuleDialogOpen}
          editModule={editModule}
          classes={classes}
          subjects={subjects}
          teachers={teachers}
        />
      )}
      {lessonDialogOpen && (
        <LessonFormDialog
          open={lessonDialogOpen}
          onOpenChange={setLessonDialogOpen}
          editLesson={editLesson}
          modules={modules || []}
          classes={classes}
          subjects={subjects}
          teachers={teachers}
        />
      )}
    </div>
  );
}
