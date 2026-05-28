import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

interface Props {
  assessmentId: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function AssessmentDetailDialog({ assessmentId, open, onOpenChange }: Props) {
  const queryClient = useQueryClient();
  const [selectedQuestion, setSelectedQuestion] = useState("");

  const { data: linked, isLoading: loadingLinked } = useQuery({
    queryKey: ["assessment_questions", assessmentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("assessment_questions")
        .select("*, question_bank(*)")
        .eq("assessment_id", assessmentId)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  const { data: allQuestions } = useQuery({
    queryKey: ["question_bank_all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("question_bank").select("id, question_text, question_type").eq("is_active", true).order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  const linkedIds = new Set((linked ?? []).map((l: any) => l.question_id));
  const available = (allQuestions ?? []).filter((q) => !linkedIds.has(q.id));

  const addMutation = useMutation({
    mutationFn: async (questionId: string) => {
      const nextOrder = (linked?.length ?? 0) + 1;
      const { error } = await supabase.from("assessment_questions").insert({
        assessment_id: assessmentId,
        question_id: questionId,
        sort_order: nextOrder,
        points: 1,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessment_questions", assessmentId] });
      queryClient.invalidateQueries({ queryKey: ["assessments"] });
      setSelectedQuestion("");
      toast.success("Questão adicionada!");
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("assessment_questions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessment_questions", assessmentId] });
      queryClient.invalidateQueries({ queryKey: ["assessments"] });
      toast.success("Questão removida!");
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Questões da Avaliação</DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-2">
          <Select value={selectedQuestion} onValueChange={setSelectedQuestion}>
            <SelectTrigger className="flex-1">
              <SelectValue placeholder="Selecione uma questão para adicionar..." />
            </SelectTrigger>
            <SelectContent>
              {available.map((q) => (
                <SelectItem key={q.id} value={q.id}>
                  <span className="line-clamp-1">{q.question_text.substring(0, 80)}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="icon" disabled={!selectedQuestion || addMutation.isPending} onClick={() => addMutation.mutate(selectedQuestion)}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {loadingLinked ? (
          <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
        ) : (linked ?? []).length === 0 ? (
          <p className="text-center py-8 text-muted-foreground">Nenhuma questão vinculada. Adicione questões do banco acima.</p>
        ) : (
          <div className="space-y-2 mt-2">
            {(linked ?? []).map((aq: any, idx: number) => (
              <Card key={aq.id}>
                <CardContent className="py-3 px-4 flex items-center gap-3">
                  <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
                  <Badge variant="outline" className="shrink-0">{idx + 1}</Badge>
                  <p className="flex-1 text-sm line-clamp-2">{aq.question_bank?.question_text}</p>
                  <Badge variant="secondary" className="shrink-0">{aq.points} pt</Badge>
                  <Button variant="ghost" size="icon" className="shrink-0 text-destructive" onClick={() => removeMutation.mutate(aq.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
            <p className="text-sm text-muted-foreground text-right">
              Total: {(linked ?? []).reduce((sum: number, aq: any) => sum + Number(aq.points || 0), 0)} pontos
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
