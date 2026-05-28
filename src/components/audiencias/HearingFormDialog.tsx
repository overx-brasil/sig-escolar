import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Megaphone, MapPin, Users, Video } from "lucide-react";

interface HearingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const HEARING_TYPES = [
  { value: "pme_avaliacao", label: "Avaliação do PME" },
  { value: "orcamento_fundeb_mde", label: "Orçamento (FUNDEB/MDE)" },
  { value: "legislativo_pnot", label: "Pauta Legislativa / PNOT" },
  { value: "conselho_merenda", label: "Conselho de Merenda (CAE)" },
  { value: "diretrizes_pedagogicas", label: "Diretrizes Pedagógicas" },
];

export default function HearingFormDialog({ open, onOpenChange, onSuccess }: HearingFormDialogProps) {
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    titulo: "",
    data_audiencia: "",
    local: "",
    tipo: "pme_avaliacao",
    quorum_esperado: 100,
    pauta: "",
    link_transmissao: "",
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.from("public_hearings").insert({
        ...form,
        data_audiencia: new Date(form.data_audiencia).toISOString(),
        status: "agendada",
      }).select().single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-hearings"] });
      toast.success("Audiência Pública convocada com sucesso!");
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (e: any) => toast.error(e.message || "Erro ao convocar audiência."),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] border-none shadow-2xl p-0 overflow-hidden bg-white rounded-[2rem]">
        <div className="bg-gradient-to-br from-rose-600 to-rose-900 p-8 text-white relative">
          <div className="flex items-center justify-between mb-4 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-md">
              <Megaphone className="h-6 w-6 text-white" />
            </div>
            <Badge className="bg-white/20 border-none text-white text-[10px] font-black uppercase tracking-[0.2em] px-3">Governança & Voz</Badge>
          </div>
          <DialogTitle className="text-2xl font-black tracking-tighter uppercase relative z-10">Convocar Assembleia Pública</DialogTitle>
          <DialogDescription className="text-white/60 text-xs font-medium uppercase tracking-widest mt-1 relative z-10">
            Transparência e participação social na gestão educacional.
          </DialogDescription>
          <Users className="absolute -right-4 -bottom-4 h-32 w-32 opacity-10" />
        </div>

        <div className="p-8 space-y-6 bg-[#F8F9FE]">
          <div className="space-y-4">
             <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Título da Sessão</label>
                <Input 
                   placeholder="Ex: Prestação de Contas FUNDEB 2026/1" 
                   value={form.titulo} 
                   onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                   className="h-12 border-slate-200"
                />
             </div>

             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Data & Horário</label>
                   <Input 
                      type="datetime-local" 
                      value={form.data_audiencia} 
                      onChange={(e) => setForm({ ...form, data_audiencia: e.target.value })}
                      className="h-12 border-slate-200"
                   />
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Natureza da Audiência</label>
                   <Select value={form.tipo} onValueChange={(v) => setForm({ ...form, tipo: v })}>
                      <SelectTrigger className="h-12 bg-white border-slate-200 font-bold text-[10px] uppercase">
                         <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-none shadow-premium">
                         {HEARING_TYPES.map(t => (
                            <SelectItem key={t.value} value={t.value} className="font-bold text-[10px] uppercase">{t.label}</SelectItem>
                         ))}
                      </SelectContent>
                   </Select>
                </div>
             </div>

             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Local / Sede</label>
                   <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input 
                         placeholder="Ex: Teatro Municipal" 
                         value={form.local} 
                         onChange={(e) => setForm({ ...form, local: e.target.value })}
                         className="h-12 pl-10 border-slate-200"
                      />
                   </div>
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Quórum Estimado</label>
                   <div className="relative">
                      <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input 
                         type="number" 
                         value={form.quorum_esperado} 
                         onChange={(e) => setForm({ ...form, quorum_esperado: Number(e.target.value) })}
                         className="h-12 pl-10 border-slate-200"
                      />
                   </div>
                </div>
             </div>

             <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Link de Transmissão (Ao Vivo)</label>
                <div className="relative">
                   <Video className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                   <Input 
                      placeholder="YouTube / Google Meet / Zoom" 
                      value={form.link_transmissao} 
                      onChange={(e) => setForm({ ...form, link_transmissao: e.target.value })}
                      className="h-12 pl-10 border-slate-200"
                   />
                </div>
             </div>

             <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Pauta Detalhada (Ordem do Dia)</label>
                <Textarea 
                   placeholder="Descreva os pontos que serão discutidos..." 
                   value={form.pauta} 
                   onChange={(e) => setForm({ ...form, pauta: e.target.value })}
                   className="min-h-[100px] border-slate-200 resize-none"
                />
             </div>
          </div>
        </div>

        <DialogFooter className="p-8 bg-white border-t border-slate-100">
           <Button 
             onClick={() => submitMutation.mutate()} 
             disabled={submitMutation.isPending || !form.titulo || !form.data_audiencia}
             className="w-full h-16 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all gap-2"
           >
             {submitMutation.isPending ? "Convocando..." : "Publicar Edital de Convocação"}
           </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
