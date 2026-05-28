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

interface ModuleFormDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editModule?: any;
  classes: any[];
  subjects: any[];
  teachers: any[];
}

export default function ModuleFormDialog({ open, onOpenChange, editModule, classes, subjects, teachers }: ModuleFormDialogProps) {
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: editModule?.title || "",
    description: editModule?.description || "",
    class_id: editModule?.class_id || "",
    subject_id: editModule?.subject_id || "",
    teacher_id: editModule?.teacher_id || "",
    cover_image_url: editModule?.cover_image_url || "",
    is_published: editModule?.is_published ?? false,
  });

  const handleSave = async () => {
    if (!validateRequired({ title: form.title }, { title: "Título" })) return;
    setSaving(true);
    const payload = {
      title: form.title,
      description: form.description || null,
      class_id: form.class_id || null,
      subject_id: form.subject_id || null,
      teacher_id: form.teacher_id || null,
      cover_image_url: form.cover_image_url || null,
      is_published: form.is_published,
    };

    const { error } = editModule
      ? await supabase.from("lesson_modules").update(payload).eq("id", editModule.id)
      : await supabase.from("lesson_modules").insert(payload);

    setSaving(false);
    if (error) { toast.error("Erro: " + error.message); return; }
    toast.success(editModule ? "Módulo atualizado!" : "Módulo criado!");
    qc.invalidateQueries({ queryKey: ["lesson-modules"] });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{editModule ? "Editar Módulo" : "Novo Módulo"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div><Label>Título *</Label><Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="h-12" /></div>
          <div><Label>Descrição</Label><Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={3} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Turma</Label>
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
          <div><Label>Professor</Label>
            <Select value={form.teacher_id} onValueChange={v => setForm({ ...form, teacher_id: v })}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>{teachers?.map(t => <SelectItem key={t.id} value={t.id}>{t.full_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>URL da Imagem de Capa</Label><Input value={form.cover_image_url} onChange={e => setForm({ ...form, cover_image_url: e.target.value })} placeholder="https://..." /></div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={form.is_published} onChange={e => setForm({ ...form, is_published: e.target.checked })} id="mod-publish" />
            <label htmlFor="mod-publish" className="text-sm">Publicar módulo</label>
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
