import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface NpsQuestion {
  question_text: string;
  question_type: string;
  options: string[];
  is_required: boolean;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function NpsSurveyFormDialog({ open, onOpenChange }: Props) {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const schoolId = (profile as any)?.school_id;

  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(schoolId || null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    survey_type: "internal",
    target_audience: "alunos",
    is_anonymous: true,
  });

  const isMaster = profile?.role === "desenvolvedor" || profile?.role === "secretaria_educacao";

  // Fetch schools for master users who don't have a school_id
  const { data: schools } = useQuery({
    queryKey: ["schools_for_nps"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
    enabled: isMaster && !schoolId,
  });

  const [questions, setQuestions] = useState<NpsQuestion[]>([
    { question_text: "De 0 a 10, o quanto você recomendaria nossa escola?", question_type: "nps_score", options: [], is_required: true },
    { question_text: "O que podemos melhorar?", question_type: "text", options: [], is_required: false },
  ]);

  const createMutation = useMutation({
    mutationFn: async () => {
      const effectiveSchoolId = schoolId || selectedSchoolId;
      if (!effectiveSchoolId) throw new Error("Selecione uma escola");
      const { data: survey, error } = await supabase
        .from("nps_surveys")
        .insert({
          school_id: effectiveSchoolId,
          created_by: profile?.id,
          title: form.title,
          description: form.description || null,
          survey_type: form.survey_type,
          target_audience: form.target_audience,
          is_anonymous: form.is_anonymous,
        })
        .select("id")
        .single();
      if (error) throw error;

      const questionsToInsert = questions
        .filter((q) => q.question_text.trim())
        .map((q, i) => ({
          survey_id: survey.id,
          question_text: q.question_text,
          question_type: q.question_type,
          options: q.question_type === "multiple_choice" ? q.options.filter((o) => o.trim()) : null,
          sort_order: i,
          is_required: q.is_required,
        }));

      if (questionsToInsert.length > 0) {
        const { error: qErr } = await supabase.from("nps_questions").insert(questionsToInsert);
        if (qErr) throw qErr;
      }
    },
    onSuccess: () => {
      toast.success("Pesquisa NPS criada com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["nps_surveys"] });
      onOpenChange(false);
      setForm({ title: "", description: "", survey_type: "internal", target_audience: "alunos", is_anonymous: true });
      setQuestions([
        { question_text: "De 0 a 10, o quanto você recomendaria nossa escola?", question_type: "nps_score", options: [], is_required: true },
        { question_text: "O que podemos melhorar?", question_type: "text", options: [], is_required: false },
      ]);
    },
    onError: (err: any) => {
      console.error("NPS create error:", err);
      toast.error(`Erro ao criar pesquisa: ${err?.message || "desconhecido"}`);
    },
  });

  const addQuestion = () => {
    setQuestions([...questions, { question_text: "", question_type: "text", options: [], is_required: false }]);
  };

  const removeQuestion = (idx: number) => {
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  const updateQuestion = (idx: number, field: string, value: any) => {
    const next = [...questions];
    (next[idx] as any)[field] = value;
    setQuestions(next);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova Pesquisa NPS</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Título *</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex: Satisfação dos Pais - 2º Semestre" />
          </div>
          <div>
            <Label>Descrição</Label>
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          {isMaster && !schoolId && (
            <div>
              <Label>Escola *</Label>
              <Select value={selectedSchoolId || ""} onValueChange={(v) => setSelectedSchoolId(v)}>
                <SelectTrigger><SelectValue placeholder="Selecione a escola" /></SelectTrigger>
                <SelectContent>
                  {(schools ?? []).map((s: any) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Tipo</Label>
              <Select value={form.survey_type} onValueChange={(v) => setForm({ ...form, survey_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="internal">Interno (logado)</SelectItem>
                  <SelectItem value="external">Externo (link público)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Público-alvo</Label>
              <Select value={form.target_audience} onValueChange={(v) => setForm({ ...form, target_audience: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="alunos">Alunos</SelectItem>
                  <SelectItem value="professores">Professores</SelectItem>
                  <SelectItem value="pais">Pais/Responsáveis</SelectItem>
                  <SelectItem value="comunidade">Comunidade</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Switch checked={form.is_anonymous} onCheckedChange={(v) => setForm({ ...form, is_anonymous: v })} />
            <Label>Respostas anônimas</Label>
          </div>

          <div className="border-t pt-4">
            <div className="flex items-center justify-between mb-3">
              <Label className="text-base font-semibold">Perguntas</Label>
              <Button variant="outline" size="sm" onClick={addQuestion} className="gap-1">
                <Plus className="h-3.5 w-3.5" /> Adicionar
              </Button>
            </div>
            <div className="space-y-3">
              {questions.map((q, i) => (
                <div key={i} className="border rounded-lg p-3 space-y-2">
                  <div className="flex items-start gap-2">
                    <Input
                      value={q.question_text}
                      onChange={(e) => updateQuestion(i, "question_text", e.target.value)}
                      placeholder="Texto da pergunta..."
                      className="flex-1"
                    />
                    <Button variant="ghost" size="icon" className="shrink-0 text-destructive" onClick={() => removeQuestion(i)} disabled={questions.length <= 1}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex items-center gap-3">
                    <Select value={q.question_type} onValueChange={(v) => updateQuestion(i, "question_type", v)}>
                      <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nps_score">NPS (0-10)</SelectItem>
                        <SelectItem value="rating_5">Nota (1-5)</SelectItem>
                        <SelectItem value="text">Texto livre</SelectItem>
                        <SelectItem value="multiple_choice">Múltipla escolha</SelectItem>
                      </SelectContent>
                    </Select>
                    <div className="flex items-center gap-1.5">
                      <Switch checked={q.is_required} onCheckedChange={(v) => updateQuestion(i, "is_required", v)} />
                      <span className="text-xs text-muted-foreground">Obrigatória</span>
                    </div>
                  </div>
                  {q.question_type === "multiple_choice" && (
                    <div className="space-y-1 pl-2">
                      {(q.options.length === 0 ? ["", "", ""] : q.options).map((opt, oi) => (
                        <Input
                          key={oi}
                          value={opt}
                          onChange={(e) => {
                            const opts = [...(q.options.length === 0 ? ["", "", ""] : q.options)];
                            opts[oi] = e.target.value;
                            updateQuestion(i, "options", opts);
                          }}
                          placeholder={`Opção ${oi + 1}`}
                          className="h-8 text-sm"
                        />
                      ))}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs"
                        onClick={() => updateQuestion(i, "options", [...(q.options.length === 0 ? ["", "", ""] : q.options), ""])}
                      >
                        + Opção
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Button onClick={() => createMutation.mutate()} disabled={!form.title.trim() || createMutation.isPending || (isMaster && !schoolId && !selectedSchoolId)} className="w-full">
            {createMutation.isPending ? "Criando..." : "Criar Pesquisa NPS"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
