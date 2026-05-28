import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus } from "lucide-react";

interface EventFormData {
  title: string;
  description: string;
  event_date: string;
  end_date: string;
  event_type: string;
  is_holiday: boolean;
}

interface EventFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: EventFormData) => void;
  eventTypes: string[];
}

export default function EventFormDialog({ open, onOpenChange, onSubmit, eventTypes }: EventFormDialogProps) {
  const [form, setForm] = useState<EventFormData>({
    title: "", description: "", event_date: "", end_date: "", event_type: "Evento", is_holiday: false,
  });

  const handleSubmit = () => {
    onSubmit(form);
    setForm({ title: "", description: "", event_date: "", end_date: "", event_type: "Evento", is_holiday: false });
  };

  const resetOnClose = (v: boolean) => {
    if (!v) {
      setForm({ title: "", description: "", event_date: "", end_date: "", event_type: "Evento", is_holiday: false });
    }
    onOpenChange(v);
  };

  return (
    <Dialog open={open} onOpenChange={resetOnClose}>
      <DialogTrigger asChild>
        <Button><Plus className="h-4 w-4 mr-2" />Novo Evento</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Adicionar Evento</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Input
            placeholder="Título *"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          />
          <Textarea
            placeholder="Descrição"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium">Data Início *</label>
              <Input
                type="date"
                value={form.event_date}
                onChange={(e) => setForm((p) => ({ ...p, event_date: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Data Fim</label>
              <Input
                type="date"
                value={form.end_date}
                onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value }))}
              />
            </div>
          </div>
          <Select value={form.event_type} onValueChange={(v) => setForm((p) => ({ ...p, event_type: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {eventTypes.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <Switch
              checked={form.is_holiday}
              onCheckedChange={(v) => setForm((p) => ({ ...p, is_holiday: v }))}
            />
            <label className="text-sm">Feriado / Dia não letivo</label>
          </div>
          <Button
            onClick={handleSubmit}
            disabled={!form.title || !form.event_date}
            className="w-full"
          >
            Salvar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
