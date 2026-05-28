import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";
import { PageTransition } from "@/components/ui/page-transition";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, GraduationCap, Video, LayoutDashboard, Sparkles, ArrowLeft, ShieldCheck, HelpCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import LessonCatalogTab from "@/components/aulas-remotas/LessonCatalogTab";
import LessonPlayerView from "@/components/aulas-remotas/LessonPlayerView";
import LessonProgressTab from "@/components/aulas-remotas/LessonProgressTab";
import LessonTeacherDashboardTab from "@/components/aulas-remotas/LessonTeacherDashboardTab";

export default function RemoteLessonsPage() {
  const { profile } = useAuth();
  const { canCreate: canCreatePerm, canEdit: canEditPerm } = usePermissions();
  const canManage = canCreatePerm("aulas_remotas") || canEditPerm("aulas_remotas");
  const [selectedLesson, setSelectedLesson] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("catalogo");

  const { data: classes } = useQuery({
    queryKey: ["classes-for-lessons"],
    queryFn: async () => {
      const { data } = await supabase.from("classes").select("id, name, schools(name)").eq("is_active", true).order("name");
      return data || [];
    },
  });

  const { data: subjects } = useQuery({
    queryKey: ["subjects-for-lessons"],
    queryFn: async () => {
      const { data } = await supabase.from("subjects").select("id, name").eq("is_active", true).order("name");
      return data || [];
    },
  });

  const { data: teachers } = useQuery({
    queryKey: ["teachers-for-lessons"],
    queryFn: async () => {
      const { data } = await supabase.from("teachers").select("id, full_name").eq("is_active", true).order("full_name");
      return data || [];
    },
  });

  // If a lesson is selected, show player view
  if (selectedLesson) {
    return (
      <PageTransition>
        <div className="space-y-6 animate-in zoom-in-95 duration-500 max-w-6xl mx-auto pb-20">
          <div className="flex items-center justify-between mb-2">
             <Button 
               variant="ghost" 
               onClick={() => setSelectedLesson(null)} 
               className="h-10 gap-2 rounded-xl text-muted-foreground hover:text-primary hover:bg-primary/5 px-2 transition-all"
             >
                <ArrowLeft className="h-4 w-4" /> Voltar ao Acervo
             </Button>
             <Badge className="bg-primary/10 text-primary border-none rounded-full h-5 px-3 text-[10px] font-black uppercase tracking-widest leading-none">
                Assistindo Aula
             </Badge>
          </div>
          
          <div className="rounded-[2.5rem] border border-primary/10 shadow-premium bg-white/70 backdrop-blur-md overflow-hidden">
            <LessonPlayerView
              lesson={selectedLesson}
              onBack={() => setSelectedLesson(null)}
              canManage={canManage}
            />
          </div>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="space-y-6 animate-in fade-in duration-500">
        {/* Superior Header Lucid Art */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-2">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
               <Video className="h-6 w-6 text-primary" /> Acervo Digital & Aula On-line
            </h1>
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-muted-foreground">
                Biblioteca multimídia e ambiente de ensino imersivo
              </p>
              <Badge className="bg-primary/5 text-primary border-none rounded-full px-2 py-0 h-5 text-[10px] font-black uppercase tracking-widest shadow-inner">
                 {subjects?.length || 0} Matérias
              </Badge>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
             <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-2xl border border-primary/5 shadow-premium">
                <button className="p-2.5 hover:bg-white rounded-xl transition-all text-primary/60 hover:text-primary active:scale-95 shadow-sm hover:shadow-md">
                   <HelpCircle className="h-5 w-5" />
                </button>
             </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-8">
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[1.5rem] border border-primary/5 shadow-soft w-fit">
            <TabsList className="bg-transparent h-11 gap-1">
              <TabsTrigger value="catalogo" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <BookOpen className="h-3.5 w-3.5 mr-2" /> Acervo Digital
              </TabsTrigger>
              <TabsTrigger value="progresso" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <GraduationCap className="h-3.5 w-3.5 mr-2" /> Meu Evolutivo
              </TabsTrigger>
              {canManage && (
                <TabsTrigger value="dashboard" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                  <LayoutDashboard className="h-3.5 w-3.5 mr-2" /> Observatório
                </TabsTrigger>
              )}
            </TabsList>
          </div>

          <div className="mt-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <TabsContent value="catalogo">
              <LessonCatalogTab
                canManage={canManage}
                onSelectLesson={(lesson) => setSelectedLesson(lesson)}
                classes={classes || []}
                subjects={subjects || []}
                teachers={teachers || []}
              />
            </TabsContent>

            <TabsContent value="progresso">
              <div className="space-y-6">
                 {/* Premium Info Banner */}
                 <div className="p-8 rounded-[2.5rem] bg-gradient-to-br from-primary/5 to-indigo-600/5 border border-primary/10 flex flex-col md:flex-row items-center gap-8 relative overflow-hidden group">
                    <div className="absolute right-[-2%] bottom-[-10%] opacity-5 group-hover:rotate-6 transition-transform">
                       <Sparkles className="h-32 w-32" />
                    </div>
                    <div className="w-16 h-16 rounded-[2rem] bg-white flex items-center justify-center text-primary shadow-xl border border-primary/10 shrink-0">
                       <ShieldCheck className="h-8 w-8" />
                    </div>
                    <div className="space-y-1 relative z-10 text-center md:text-left">
                       <h3 className="text-lg font-black text-foreground tracking-tight">Como funciona a sua presença?</h3>
                       <p className="text-xs text-muted-foreground font-medium max-w-2xl leading-relaxed">
                          Não se preocupe com chamada! Assim que você termina de assistir a uma aula na tela, o sistema avisa o seu professor que você estava presente e anota automaticamente no diário de classe.
                       </p>
                    </div>
                 </div>
                 
                 <LessonProgressTab />
              </div>
            </TabsContent>

            {canManage && (
              <TabsContent value="dashboard">
                <LessonTeacherDashboardTab />
              </TabsContent>
            )}
          </div>
        </Tabs>
      </div>
    </PageTransition>
  );
}
