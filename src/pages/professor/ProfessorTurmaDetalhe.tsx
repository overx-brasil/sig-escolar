import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { PageTransition } from "@/components/ui/page-transition";
import { useSignedPhotoUrls } from "@/hooks/useSignedPhotoUrl";

export default function ProfessorTurmaDetalhe() {
  const { classId } = useParams();
  const navigate = useNavigate();

  const { data: classInfo } = useQuery({
    queryKey: ["class-info", classId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("classes")
        .select("name, grade, shift")
        .eq("id", classId!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!classId,
  });

  const { data: students, isLoading } = useQuery({
    queryKey: ["turma-students", classId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enrollments")
        .select("student_id, students(id, full_name, photo_url)")
        .eq("class_id", classId!)
        .eq("status", "Matriculado")
        .order("sort_order");
      if (error) throw error;
      return data?.map((e: any) => e.students).filter(Boolean) || [];
    },
    enabled: !!classId,
  });

  const signedPhotos = useSignedPhotoUrls(students?.map((s: any) => s.photo_url) || []);

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  return (
    <PageTransition>
    <div className="px-4 py-4 space-y-4">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </button>

      {classInfo && (
        <div>
          <h1 className="text-xl font-bold">{classInfo.name}</h1>
          <p className="text-sm text-muted-foreground">{classInfo.grade} — {classInfo.shift}</p>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : (
        <div className="space-y-2">
          {students?.map((student: any) => (
            <Card
              key={student.id}
              className="cursor-pointer hover:shadow-md transition-shadow active:scale-[0.98]"
              onClick={() => navigate(`/professor/aluno/${student.id}`)}
            >
              <CardContent className="flex items-center gap-3 p-3">
                <Avatar className="h-11 w-11 border-2 border-border">
                  {signedPhotos[student.photo_url] && <AvatarImage src={signedPhotos[student.photo_url]} />}
                  <AvatarFallback className="text-xs font-bold bg-primary/10 text-primary">
                    {getInitials(student.full_name)}
                  </AvatarFallback>
                </Avatar>
                <p className="flex-1 font-medium text-sm">{student.full_name}</p>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {students?.length === 0 && (
        <p className="text-center text-muted-foreground py-8">Nenhum aluno nesta turma.</p>
      )}
    </div>
    </PageTransition>
  );
}
