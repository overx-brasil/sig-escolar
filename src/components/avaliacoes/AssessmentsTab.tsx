import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, FileQuestion, Clock, Users, Eye, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { AssessmentDetailDialog } from "./AssessmentDetailDialog";

export function AssessmentsTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const schoolId = (profile as any)?.school_id;

  const [form, setForm] = useState({
    title: "",
    description: "",
    assessment_type: "prova",
    duration_minutes: 60,
    max_attempts: 1,
    shuffle_questions: false,
    instructions: "",
    external_link: "",
    allow_external_submission: false,
    passing_score: 60,
  });

  const { data: assessments, isLoading } = useQuery({
    queryKey: ["assessments", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("assessments")
        .select("*, assessment_questions(count), assessment_submissions(count)")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!schoolId) throw new Error("Escola não definida");
      const { error } = await supabase.from("assessments").insert({
        school_id: schoolId,
        created_by: profile?.id,
        title: form.title,
        description: form.description || null,
        assessment_type: form.assessment_type,
        duration_minutes: form.duration_minutes,
        max_attempts: form.max_attempts,
        shuffle_questions: form.shuffle_questions,
        instructions: form.instructions || null,
        external_link: form.external_link || null,
        allow_external_submission: form.allow_external_submission,
        passing_score: form.passing_score || null,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Avaliação criada com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["assessments"] });
      setOpen(false);
      setForm({ title: "", description: "", assessment_type: "prova", duration_minutes: 60, max_attempts: 1, shuffle_questions: false, instructions: "", external_link: "", allow_external_submission: false, passing_score: 60 });
    },
    onError: () => toast.error("Erro ao criar avaliação"),
  });

  const togglePublish = useMutation({
    mutationFn: async ({ id, published }: { id: string; published: boolean }) => {
      const { error } = await supabase.from("assessments").update({ is_published: published }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments"] });
      toast.success("Status atualizado!");
    },
  });

  const typeLabels: Record<string, string> = {
    prova: "Prova",
    simulado: "Simulado",
    atividade: "Atividade",
    exercicio: "Exercício",
  };

  return (
    <div className="space-y-4 mt-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" />Nova Avaliação</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Nova Avaliação</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Título *</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex: Prova de Matemática - 1º Bimestre" />
              </div>
              <div>
                <Label>Descrição</Label>
                <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <Label>Instruções para o Aluno</Label>
                <Textarea rows={3} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} placeholder="Leia atentamente cada questão antes de responder..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Tipo</Label>
                  <Select value={form.assessment_type} onValueChange={(v) => setForm({ ...form, assessment_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="prova">Prova</SelectItem>
                      <SelectItem value="simulado">Simulado</SelectItem>
                      <SelectItem value="atividade">Atividade</SelectItem>
                      <SelectItem value="exercicio">Exercício</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Duração (min)</Label>
                  <Input type="number" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Máx. Tentativas</Label>
                  <Input type="number" value={form.max_attempts} onChange={(e) => setForm({ ...form, max_attempts: Number(e.target.value) })} min={1} />
                </div>
                <div>
                  <Label>Nota Mínima (%)</Label>
                  <Input type="number" value={form.passing_score} onChange={(e) => setForm({ ...form, passing_score: Number(e.target.value) })} min={0} max={100} />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Switch checked={form.shuffle_questions} onCheckedChange={(v) => setForm({ ...form, shuffle_questions: v })} />
                <Label>Embaralhar questões</Label>
              </div>

              <div className="border-t pt-4 space-y-3">
                <Label className="text-sm font-semibold">Link Externo (opcional)</Label>
                <Input value={form.external_link} onChange={(e) => setForm({ ...form, external_link: e.target.value })} placeholder="https://forms.google.com/... ou https://kahoot.it/..." />
                {form.external_link && (
                  <div className="flex items-center gap-3">
                    <Switch checked={form.allow_external_submission} onCheckedChange={(v) => setForm({ ...form, allow_external_submission: v })} />
                    <Label className="text-sm">Aceitar submissão via link externo</Label>
                  </div>
                )}
              </div>

              <Button onClick={() => createMutation.mutate()} disabled={!form.title.trim() || createMutation.isPending} className="w-full">
                {createMutation.isPending ? "Criando..." : "Criar Avaliação"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-lg" />)}</div>
      ) : (assessments ?? []).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <FileQuestion className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>Nenhuma avaliação criada</p>
            <p className="text-sm mt-1">Crie sua primeira avaliação e vincule questões do banco</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(assessments ?? []).map((a: any) => (
            <Card key={a.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setDetailId(a.id)}>
              <CardContent className="py-4 px-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{a.title}</p>
                    {a.description && <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{a.description}</p>}
                  </div>
                  <Badge variant={a.is_published ? "default" : "secondary"}>
                    {a.is_published ? "Publicada" : "Rascunho"}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground flex-wrap">
                  <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{a.duration_minutes} min</span>
                  <span className="flex items-center gap-1"><FileQuestion className="h-3.5 w-3.5" />{a.assessment_questions?.[0]?.count ?? 0} questões</span>
                  <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{a.assessment_submissions?.[0]?.count ?? 0} respostas</span>
                </div>
                <div className="flex items-center gap-2 mt-3 flex-wrap">
                  <Badge variant="outline">{typeLabels[a.assessment_type] || a.assessment_type}</Badge>
                  {a.passing_score && <Badge variant="outline">Mín: {a.passing_score}%</Badge>}
                  {a.external_link && (
                    <a href={a.external_link} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                      <ExternalLink className="h-3 w-3" /> Link externo
                    </a>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto"
                    onClick={(e) => { e.stopPropagation(); togglePublish.mutate({ id: a.id, published: !a.is_published }); }}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    {a.is_published ? "Despublicar" : "Publicar"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {detailId && (
        <AssessmentDetailDialog assessmentId={detailId} open={!!detailId} onOpenChange={() => setDetailId(null)} />
      )}
    </div>
  );
}
