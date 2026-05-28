import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { HardHat, Plus, Trash2, AlertTriangle, CheckCircle, Info, Hammer, Zap, Droplets, Construction } from "lucide-react";
import { cn } from "@/lib/utils";

interface FacilityCheckDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schoolId?: string;
  onSuccess?: () => void;
}

const DEFAULT_ITEMS = [
  { id: "eletrica", category: "Instalação Elétrica", label: "Fiação, disjuntores e iluminação", icon: Zap },
  { id: "hidraulica", category: "Rede Hidráulica", label: "Vazamentos, torneiras e esgoto", icon: Droplets },
  { id: "telhado", category: "Cobertura / Telhado", label: "Infiltrações e calhas", icon: Construction },
  { id: "pintura", category: "Pintura & Acabamento", label: "Fachada e salas de aula", icon: Hammer },
  { id: "sanitarios", category: "Sanitários", label: "Higiene e funcionamento", icon: Info },
];

export default function FacilityCheckDialog({ open, onOpenChange, schoolId, onSuccess }: FacilityCheckDialogProps) {
  const queryClient = useQueryClient();
  const [items, setItems] = useState<any[]>(DEFAULT_ITEMS.map(i => ({ ...i, status: "bom", obs: "" })));
  const [newLabel, setNewLabel] = useState("");
  const [loading, setLoading] = useState(false);

  const addItem = () => {
    if (!newLabel.trim()) return;
    setItems([...items, { id: `custom-${Date.now()}`, category: "Personalizado", label: newLabel, status: "bom", obs: "", icon: HardHat }]);
    setNewLabel("");
    toast.success("Item de inspeção adicionado.");
  };

  const removeItem = (id: string) => {
    setItems(items.filter(i => i.id !== id));
  };

  const updateItem = (id: string, field: string, value: any) => {
    setItems(items.map(i => i.id === id ? { ...i, [field]: value } : i));
  };

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!schoolId) throw new Error("Selecione uma escola para vincular a vistoria.");
      
      const resTotal = items.every(i => i.status === "bom") ? "aprovado" : "necessita_reparos";

      const { data, error } = await supabase.from("facility_checks").insert({
        school_id: schoolId,
        status_geral: "concluido",
        resultado: resTotal,
        detalhes: items,
        observacoes: `Vistoria técnica realizada com ${items.length} pontos de controle.`,
      }).select().single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["facility-checks"] });
      toast.success("Relatório de vistoria protocolado com sucesso!");
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (e: any) => toast.error(e.message || "Erro ao salvar vistoria."),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] border-none shadow-2xl p-0 overflow-hidden bg-white rounded-[2rem] flex flex-col max-h-[90vh]">
        <div className="bg-gradient-to-br from-slate-700 to-slate-900 p-8 text-white relative shrink-0">
          <div className="flex items-center justify-between mb-4 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-md">
              <HardHat className="h-6 w-6 text-white" />
            </div>
            <Badge className="bg-white/20 border-none text-white text-[10px] font-black uppercase tracking-[0.2em] px-3">Engenharia & Manutenção</Badge>
          </div>
          <DialogTitle className="text-2xl font-black tracking-tighter uppercase relative z-10">Relatório de Inspeção Predial</DialogTitle>
          <DialogDescription className="text-white/60 text-xs font-medium uppercase tracking-widest mt-1 relative z-10">
            Checklist completo de infraestrutura e condições físicas.
          </DialogDescription>
          <Construction className="absolute -right-4 -bottom-4 h-32 w-32 opacity-10" />
        </div>

        <div className="p-8 space-y-6 overflow-y-auto bg-[#F8F9FE] flex-1">
          {/* Add New Item */}
          <div className="flex gap-4 items-end bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
             <div className="flex-1 space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Acrescentar Ponto de Controle</label>
                <Input 
                   placeholder="Ex: Ar Condicionado, Vidros, Portão..." 
                   value={newLabel} 
                   onChange={(e) => setNewLabel(e.target.value)} 
                   className="h-12 border-slate-200"
                />
             </div>
             <Button onClick={addItem} type="button" variant="outline" className="h-12 w-12 rounded-xl border-dashed">
                <Plus className="h-5 w-5" />
             </Button>
          </div>

          <div className="space-y-4">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Checklist de Auditoria</h4>
            {items.map((item) => (
              <div key={item.id} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm group hover:border-primary/20 transition-all flex flex-col md:flex-row gap-6 items-start md:items-center">
                 <div className="flex items-center gap-4 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:text-primary transition-colors">
                       <item.icon className="h-5 w-5" />
                    </div>
                    <div>
                       <span className="text-[9px] font-black text-primary uppercase tracking-widest block">{item.category}</span>
                       <h5 className="text-sm font-bold text-slate-900 uppercase tracking-tight">{item.label}</h5>
                    </div>
                 </div>

                 <div className="flex items-center gap-4 w-full md:w-auto">
                    <Select value={item.status} onValueChange={(v) => updateItem(item.id, "status", v)}>
                       <SelectTrigger className="h-10 w-32 bg-slate-50 border-none font-bold text-[10px] uppercase tracking-widest">
                          <SelectValue />
                       </SelectTrigger>
                       <SelectContent className="rounded-xl border-none shadow-premium">
                          <SelectItem value="bom" className="font-bold text-[10px] uppercase text-emerald-600">Em Conformidade</SelectItem>
                          <SelectItem value="regular" className="font-bold text-[10px] uppercase text-amber-600">Atenção Médica</SelectItem>
                          <SelectItem value="critico" className="font-bold text-[10px] uppercase text-rose-600">Crítico / Urgente</SelectItem>
                       </SelectContent>
                    </Select>

                    <Input 
                       placeholder="Observações..." 
                       value={item.obs} 
                       onChange={(e) => updateItem(item.id, "obs", e.target.value)}
                       className="h-10 text-xs font-bold w-full md:w-48 bg-slate-50 border-none"
                    />

                    {item.id.includes("custom") && (
                       <Button variant="ghost" size="icon" onClick={() => removeItem(item.id)} className="h-10 w-10 text-slate-300 hover:text-rose-500">
                          <Trash2 className="h-4 w-4" />
                       </Button>
                    )}
                 </div>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter className="p-8 bg-white border-t border-slate-100 flex flex-col md:flex-row gap-4 shrink-0">
          <div className="flex-1 flex items-center gap-3">
             <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", items.every(i => i.status === "bom") ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600")}>
                {items.every(i => i.status === "bom") ? <CheckCircle className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
             </div>
             <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block tracking-widest italic">Análise de Balanço</span>
                <span className="text-xs font-black uppercase tracking-tight">
                   {items.every(i => i.status === "bom") ? "Ambiente Seguro & Operacional" : "Exige Intervenção de Zeladoria"}
                </span>
             </div>
          </div>
          <Button 
            onClick={() => submitMutation.mutate()} 
            disabled={submitMutation.isPending || !schoolId}
            className="h-14 px-8 bg-slate-900 hover:bg-black text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all gap-2"
          >
            {submitMutation.isPending ? "Processando..." : "Registrar Auditoria Técnica"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
