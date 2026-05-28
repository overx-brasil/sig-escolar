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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, Search, BookOpen, Image, Video, Link } from "lucide-react";
import { toast } from "sonner";

const DIFFICULTY_LABELS: Record<string, string> = {
  facil: "Fácil",
  media: "Média",
  dificil: "Difícil",
};

const TYPE_LABELS: Record<string, string> = {
  multiple_choice: "Múltipla Escolha",
  true_false: "Verdadeiro/Falso",
  essay: "Dissertativa",
};

const _MEDIA_ICONS: Record<string, any> = {
  image: Image,
  video: Video,
  link: Link,
};

export function QuestionBankTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterDifficulty, setFilterDifficulty] = useState("all");
  const [form, setForm] = useState({
    question_text: "",
    question_type: "multiple_choice",
    difficulty: "media",
    correct_answer: "",
    explanation: "",
    options: ["", "", "", ""],
    media_url: "",
    media_type: "",
    reference_url: "",
    category: "",
  });

  const schoolId = (profile as any)?.school_id;

  const { data: questions, isLoading } = useQuery({
    queryKey: ["question_bank", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("question_bank")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const optionsFiltered = form.options.filter((o) => o.trim());
      const { error } = await supabase.from("question_bank").insert({
        school_id: schoolId,
        created_by: profile?.id,
        question_text: form.question_text,
        question_type: form.question_type,
        difficulty: form.difficulty,
        correct_answer: form.correct_answer,
        explanation: form.explanation || null,
        options: form.question_type === "essay" ? [] : optionsFiltered,
        media_url: form.media_url || null,
        media_type: form.media_type || null,
        reference_url: form.reference_url || null,
        category: form.category || null,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Questão criada com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["question_bank"] });
      setOpen(false);
      setForm({ question_text: "", question_type: "multiple_choice", difficulty: "media", correct_answer: "", explanation: "", options: ["", "", "", ""], media_url: "", media_type: "", reference_url: "", category: "" });
    },
    onError: () => toast.error("Erro ao criar questão"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("question_bank").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Questão excluída!");
      queryClient.invalidateQueries({ queryKey: ["question_bank"] });
    },
  });

  const filtered = (questions ?? []).filter((q) => {
    const matchSearch = q.question_text.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === "all" || q.question_type === filterType;
    const matchDiff = filterDifficulty === "all" || q.difficulty === filterDifficulty;
    return matchSearch && matchType && matchDiff;
  });

  const updateOption = (idx: number, val: string) => {
    const next = [...form.options];
    next[idx] = val;
    setForm({ ...form, options: next });
  };

  return (
    <div className="space-y-8 mt-4 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-white/50 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium">
        <div className="relative md:col-span-4 group">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/40 group-focus-within:text-primary transition-all" />
          <Input placeholder="Buscar questões pelo enunciado..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-14 pl-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-bold text-xs transition-all hover:bg-white text-foreground" />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="md:col-span-3 h-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 shadow-sm hover:bg-white transition-all text-foreground"><SelectValue placeholder="Tipo" /></SelectTrigger>
          <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
            <SelectItem value="all" className="text-xs font-bold uppercase tracking-widest">Todos os tipos</SelectItem>
            <SelectItem value="multiple_choice" className="text-xs font-bold">Múltipla Escolha</SelectItem>
            <SelectItem value="true_false" className="text-xs font-bold">V/F</SelectItem>
            <SelectItem value="essay" className="text-xs font-bold">Dissertativa</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterDifficulty} onValueChange={setFilterDifficulty}>
          <SelectTrigger className="md:col-span-3 h-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 shadow-sm hover:bg-white transition-all text-foreground"><SelectValue placeholder="Dificuldade" /></SelectTrigger>
          <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
            <SelectItem value="all" className="text-xs font-bold uppercase tracking-widest">Todas</SelectItem>
            <SelectItem value="facil" className="text-xs font-bold">Fácil</SelectItem>
            <SelectItem value="media" className="text-xs font-bold">Média</SelectItem>
            <SelectItem value="dificil" className="text-xs font-bold">Difícil</SelectItem>
          </SelectContent>
        </Select>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="md:col-span-2 h-14 bg-primary text-white hover:bg-primary/90 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-primary/20 transition-all w-full">
              <Plus className="h-4 w-4 mr-2" /> Nova 
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Nova Questão</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Enunciado *</Label>
                <Textarea rows={3} value={form.question_text} onChange={(e) => setForm({ ...form, question_text: e.target.value })} placeholder="Digite o enunciado da questão..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Tipo</Label>
                  <Select value={form.question_type} onValueChange={(v) => setForm({ ...form, question_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="multiple_choice">Múltipla Escolha</SelectItem>
                      <SelectItem value="true_false">Verdadeiro/Falso</SelectItem>
                      <SelectItem value="essay">Dissertativa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Dificuldade</Label>
                  <Select value={form.difficulty} onValueChange={(v) => setForm({ ...form, difficulty: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="facil">Fácil</SelectItem>
                      <SelectItem value="media">Média</SelectItem>
                      <SelectItem value="dificil">Difícil</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Categoria</Label>
                  <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Ex: Geometria, Gramática..." />
                </div>
                <div>
                  <Label>Tipo de Mídia</Label>
                  <Select value={form.media_type} onValueChange={(v) => setForm({ ...form, media_type: v })}>
                    <SelectTrigger><SelectValue placeholder="Nenhuma" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhuma</SelectItem>
                      <SelectItem value="image">Imagem</SelectItem>
                      <SelectItem value="video">Vídeo</SelectItem>
                      <SelectItem value="audio">Áudio</SelectItem>
                      <SelectItem value="link">Link</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {form.media_type && form.media_type !== "none" && (
                <div>
                  <Label>URL da Mídia</Label>
                  <Input value={form.media_url} onChange={(e) => setForm({ ...form, media_url: e.target.value })} placeholder="https://..." />
                </div>
              )}

              <div>
                <Label>Link de Referência (opcional)</Label>
                <Input value={form.reference_url} onChange={(e) => setForm({ ...form, reference_url: e.target.value })} placeholder="https://artigo-referencia.com" />
              </div>

              {form.question_type === "multiple_choice" && (
                <div className="space-y-2">
                  <Label>Alternativas</Label>
                  {form.options.map((opt, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Badge variant="outline" className="shrink-0 w-8 justify-center">{String.fromCharCode(65 + i)}</Badge>
                      <Input value={opt} onChange={(e) => updateOption(i, e.target.value)} placeholder={`Alternativa ${String.fromCharCode(65 + i)}`} />
                    </div>
                  ))}
                </div>
              )}

              {form.question_type === "true_false" && (
                <div>
                  <Label>Resposta Correta</Label>
                  <Select value={form.correct_answer} onValueChange={(v) => setForm({ ...form, correct_answer: v })}>
                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Verdadeiro">Verdadeiro</SelectItem>
                      <SelectItem value="Falso">Falso</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {form.question_type === "multiple_choice" && (
                <div>
                  <Label>Alternativa Correta</Label>
                  <Select value={form.correct_answer} onValueChange={(v) => setForm({ ...form, correct_answer: v })}>
                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent>
                      {form.options.map((_, i) => (
                        <SelectItem key={i} value={String.fromCharCode(65 + i)}>
                          {String.fromCharCode(65 + i)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label>Explicação (opcional)</Label>
                <Textarea rows={2} value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} placeholder="Explique a resposta correta..." />
              </div>

              <Button onClick={() => createMutation.mutate()} disabled={!form.question_text.trim() || createMutation.isPending} className="w-full">
                {createMutation.isPending ? "Salvando..." : "Salvar Questão"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-lg" />)}</div>
      ) : filtered.length === 0 ? (
        <Card className="border-none bg-white/50 backdrop-blur-xl rounded-[2.5rem] shadow-premium hover:bg-white transition-all duration-500 border border-primary/5">
          <CardContent className="py-24 text-center flex flex-col items-center">
            <div className="w-20 h-20 bg-muted/30 rounded-[1.5rem] flex items-center justify-center mb-6">
               <BookOpen className="h-10 w-10 text-primary/40" />
            </div>
            <p className="text-xl font-black text-slate-950 uppercase tracking-tighter">Acervo Vazio</p>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-2 max-w-sm">
               Nenhuma questão encontrada com estes filtros. Alimente o banco usando o botão nova questão acima.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((q: any) => (
            <Card key={q.id} className="border-none shadow-sm bg-white/70 backdrop-blur-xl rounded-[2rem] hover:shadow-premium transition-all duration-300 border border-primary/5 group">
              <CardContent className="py-6 px-8 flex items-start justify-between gap-6">
                <div className="flex-1 min-w-0 space-y-4">
                  <p className="font-bold text-foreground text-sm leading-relaxed">{q.question_text}</p>
                  
                  {q.media_url && q.media_type === "image" && (
                    <img src={q.media_url} alt="Mídia da questão" className="max-h-40 rounded-2xl object-cover border border-primary/10 shadow-sm" />
                  )}
                  
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className="bg-primary/5 text-primary border-none rounded-full px-3 py-1 text-[9px] font-black uppercase tracking-widest">{TYPE_LABELS[q.question_type] || q.question_type}</Badge>
                    <Badge variant="outline" className="rounded-full px-3 py-1 text-[9px] font-black uppercase tracking-widest border-primary/20 text-muted-foreground">{DIFFICULTY_LABELS[q.difficulty] || q.difficulty}</Badge>
                    {q.category && <Badge variant="outline" className="rounded-full px-3 py-1 text-[9px] font-black uppercase tracking-widest border-indigo-500/20 text-indigo-600">{q.category}</Badge>}
                    {q.correct_answer && <Badge className="bg-emerald-500/10 text-emerald-600 border-none rounded-full px-3 py-1 text-[9px] font-black uppercase tracking-widest">Resp: Válida</Badge>}
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground/40 hover:text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all" onClick={() => deleteMutation.mutate(q.id)}>
                  <Trash2 className="h-5 w-5" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
