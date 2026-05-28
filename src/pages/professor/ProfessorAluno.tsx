import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTeacherGamification } from "@/hooks/useTeacherGamification";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Send } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { PageTransition } from "@/components/ui/page-transition";
import { useSignedPhotoUrl } from "@/hooks/useSignedPhotoUrl";

const CATEGORIES = [
  { value: "Comportamento", emoji: "🧠", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" },
  { value: "Aprendizagem", emoji: "📚", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300" },
  { value: "Participação", emoji: "🙋", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300" },
  { value: "Destaque", emoji: "⭐", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300" },
  { value: "Alerta", emoji: "⚠️", color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300" },
];

export default function ProfessorAluno() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { addPoints } = useTeacherGamification();
  const queryClient = useQueryClient();

  const [observation, setObservation] = useState("");
  const [category, setCategory] = useState("Comportamento");


  const { data: student, isLoading } = useQuery({
    queryKey: ["professor-aluno", studentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("students")
        .select("id, full_name, photo_url, birth_date, guardian_name, guardian_phone")
        .eq("id", studentId!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!studentId,
  });

  const signedPhotoUrl = useSignedPhotoUrl(student?.photo_url);

  const { data: observations } = useQuery({
    queryKey: ["student-observations", studentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("student_observations")
        .select("*")
        .eq("student_id", studentId!)
        .eq("teacher_id", profile!.id)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
    enabled: !!studentId && !!profile?.id,
  });

  // Get a class_id for this student (first active enrollment)
  const { data: enrollmentClass } = useQuery({
    queryKey: ["student-enrollment-class", studentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enrollments")
        .select("class_id")
        .eq("student_id", studentId!)
        .eq("status", "Matriculado")
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data?.class_id;
    },
    enabled: !!studentId,
  });

  const submitObservation = useMutation({
    mutationFn: async () => {
      if (!observation.trim() || !enrollmentClass) return;
      const { error } = await supabase.from("student_observations").insert({
        student_id: studentId!,
        teacher_id: profile!.id,
        class_id: enrollmentClass,
        observation: observation.trim(),
        category,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setObservation("");
      queryClient.invalidateQueries({ queryKey: ["student-observations", studentId] });
      addPoints({ points: 5, action: "observacao" });
      toast.success("Observação registrada!");
    },
    onError: () => toast.error("Erro ao salvar observação"),
  });

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  if (isLoading) {
    return (
      <div className="px-4 py-4 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  if (!student) return null;

  return (
    <PageTransition>
    <div className="px-4 py-4 space-y-4">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </button>

      {/* Student Profile Header */}
      <div className="flex flex-col items-center gap-3 py-4">
        <Avatar className="h-20 w-20 border-4 border-primary/20 shadow-lg">
          {signedPhotoUrl && <AvatarImage src={signedPhotoUrl} />}
          <AvatarFallback className="text-xl font-bold bg-primary/10 text-primary">
            {getInitials(student.full_name)}
          </AvatarFallback>
        </Avatar>
        <div className="text-center">
          <h1 className="text-lg font-bold">{student.full_name}</h1>
          {student.guardian_name && (
            <p className="text-xs text-muted-foreground">Responsável: {student.guardian_name}</p>
          )}
        </div>
      </div>

      {/* New Observation */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <p className="text-sm font-semibold">Nova observação</p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setCategory(cat.value)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all active:scale-95 ${
                  category === cat.value ? cat.color + " ring-2 ring-offset-1 ring-current" : "bg-muted text-muted-foreground"
                }`}
              >
                {cat.emoji} {cat.value}
              </button>
            ))}
          </div>
          <Textarea
            value={observation}
            onChange={(e) => setObservation(e.target.value)}
            placeholder="Escreva sua observação sobre o aluno..."
            className="min-h-[80px] text-sm"
          />
          <Button
            onClick={() => submitObservation.mutate()}
            disabled={!observation.trim() || submitObservation.isPending || !enrollmentClass}
            className="w-full"
            size="sm"
          >
            <Send className="h-4 w-4 mr-1" /> Enviar
          </Button>
        </CardContent>
      </Card>

      {/* Observations Timeline */}
      <div className="space-y-3">
        <p className="text-sm font-semibold">Histórico de observações</p>
        {observations?.length === 0 && (
          <p className="text-center text-muted-foreground text-sm py-4">Nenhuma observação ainda.</p>
        )}
        {observations?.map((obs) => {
          const cat = CATEGORIES.find((c) => c.value === obs.category);
          return (
            <Card key={obs.id} className="overflow-hidden">
              <CardContent className="p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <Badge className={cat?.color || "bg-muted"} variant="secondary">
                    {cat?.emoji} {obs.category}
                  </Badge>
                  <span className="text-[10px] text-muted-foreground">
                    {format(new Date(obs.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                  </span>
                </div>
                <p className="text-sm leading-relaxed">{obs.observation}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
    </PageTransition>
  );
}
