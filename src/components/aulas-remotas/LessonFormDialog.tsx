import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { validateRequired } from "@/lib/validators";
import { useQueryClient } from "@tanstack/react-query";

interface LessonFormDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editLesson?: any;
  modules: any[];
  classes: any[];
  subjects: any[];
  teachers: any[];
}

export default function LessonFormDialog({ open, onOpenChange, editLesson, modules, classes, subjects, teachers }: LessonFormDialogProps) {
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: editLesson?.title || "",
    content: editLesson?.content || "",
    video_url: editLesson?.video_url || "",
    class_id: editLesson?.class_id || "",
    subject_id: editLesson?.subject_id || "",
    module_id: editLesson?.module_id || "",
    teacher_id: editLesson?.teacher_id || "",
    duration_minutes: editLesson?.duration_minutes?.toString() || "",
    thumbnail_url: editLesson?.thumbnail_url || "",
    is_published: editLesson?.is_published ?? false,
  });

  const handleSave = async () => {
    if (!validateRequired({ title: form.title, class_id: form.class_id }, { title: "Título", class_id: "Turma" })) return;
    if (!form.teacher_id && !editLesson) { toast.error("Selecione o professor"); return; }
    setSaving(true);

    const payload: any = {
      title: form.title,
      content: form.content || null,
      video_url: form.video_url || null,
      class_id: form.class_id,
      subject_id: form.subject_id || null,
      module_id: form.module_id || null,
      duration_minutes: form.duration_minutes ? parseInt(form.duration_minutes) : null,
      thumbnail_url: form.thumbnail_url || null,
      is_published: form.is_published,
    };
    if (!editLesson) payload.teacher_id = form.teacher_id;

    const { error } = editLesson
      ? await supabase.from("remote_lessons").update(payload).eq("id", editLesson.id)
      : await supabase.from("remote_lessons").insert(payload);

    setSaving(false);
    if (error) { toast.error("Erro: " + error.message); return; }
    toast.success(editLesson ? "Aula atualizada!" : "Aula criada!");
    qc.invalidateQueries({ queryKey: ["remote-lessons"] });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{editLesson ? "Editar Aula" : "Nova Aula"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div><Label>Título *</Label><Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="h-12" /></div>
          <div><Label>Módulo</Label>
            <Select value={form.module_id} onValueChange={v => setForm({ ...form, module_id: v })}>
              <SelectTrigger><SelectValue placeholder="Sem módulo" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sem módulo</SelectItem>
                {modules?.map(m => <SelectItem key={m.id} value={m.id}>{m.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {!editLesson && (
            <div><Label>Professor *</Label>
              <Select value={form.teacher_id} onValueChange={v => setForm({ ...form, teacher_id: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{teachers?.map(t => <SelectItem key={t.id} value={t.id}>{t.full_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Turma *</Label>
              <Select value={form.class_id} onValueChange={v => setForm({ ...form, class_id: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{classes?.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Disciplina</Label>
              <Select value={form.subject_id} onValueChange={v => setForm({ ...form, subject_id: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{subjects?.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Duração (minutos)</Label><Input type="number" value={form.duration_minutes} onChange={e => setForm({ ...form, duration_minutes: e.target.value })} /></div>
            <div><Label>URL Miniatura</Label><Input value={form.thumbnail_url} onChange={e => setForm({ ...form, thumbnail_url: e.target.value })} placeholder="https://..." /></div>
          </div>
          <div><Label>Conteúdo</Label><Textarea value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} rows={5} /></div>
          <div><Label>URL do Vídeo (YouTube/Vimeo)</Label><Input value={form.video_url} onChange={e => setForm({ ...form, video_url: e.target.value })} placeholder="https://..." /></div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={form.is_published} onChange={e => setForm({ ...form, is_published: e.target.checked })} id="lesson-publish" />
            <label htmlFor="lesson-publish" className="text-sm">Publicar imediatamente</label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="h-12 gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
