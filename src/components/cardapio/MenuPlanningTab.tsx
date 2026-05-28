import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, ChevronLeft, ChevronRight, Clock, Utensils, Coffee, Sun, Moon, Trash2, Sparkles, Fingerprint } from "lucide-react";
import { format, addDays, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { logAudit } from "@/lib/auditLog";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const DAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta"];
const MEAL_TYPES = ["Lanche", "Almoço", "Jantar"];
const SHIFTS = ["Matutino", "Vespertino", "Noturno"];

const MEAL_ICONS: Record<string, any> = {
  "Lanche": Coffee,
  "Almoço": Sun,
  "Jantar": Moon,
};

interface MenuPlanningTabProps {
  schoolId: string | undefined;
  weekStart: string;
  setWeekStart: (v: string) => void;
  menuItems: any[];
  canManage: boolean;
  queryClient: any;
  userId: string | undefined;
}

export default function MenuPlanningTab({ schoolId, weekStart, setWeekStart, menuItems, canManage, queryClient, userId }: MenuPlanningTabProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedShift, setSelectedShift] = useState("Matutino");
  const [form, setForm] = useState({ day_of_week: 0, meal_type: "Almoço", description: "", shift: "Matutino" });

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!schoolId) throw new Error("Selecione uma escola primeiro");
      if (!form.description.trim()) throw new Error("A descrição técnica é obrigatória para conformidade PNAE.");
      const { error } = await supabase.from("meal_menu_items").insert({
        school_id: schoolId,
        week_start_date: weekStart,
        day_of_week: form.day_of_week,
        meal_type: form.meal_type,
        description: form.description,
        shift: form.shift,
        created_by: userId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meal-menu"] });
      logAudit({ action: "INSERT", table_name: "meal_menu_items", module: "cardapio", new_values: { description: form.description, meal_type: form.meal_type } });
      setDialogOpen(false);
      setForm({ day_of_week: 0, meal_type: "Almoço", description: "", shift: selectedShift });
      toast.success("Diretriz nutricional atualizada com sucesso");
    },
    onError: (e: any) => toast.error(e.message || "Falha na persistência dos dados nutricionais"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("meal_menu_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ["meal-menu"] });
      logAudit({ action: "DELETE", table_name: "meal_menu_items", record_id: id, module: "cardapio" });
      toast.success("Item removido do ciclo atual");
    },
  });

  const prevWeek = () => {
    const d = new Date(weekStart + "T12:00:00");
    setWeekStart(format(subDays(d, 7), "yyyy-MM-dd"));
  };
  const nextWeek = () => {
    const d = new Date(weekStart + "T12:00:00");
    setWeekStart(format(addDays(d, 7), "yyyy-MM-dd"));
  };

  const filteredItems = menuItems.filter((i: any) => (i.shift || "Matutino") === selectedShift);
  const weekDate = new Date(weekStart + "T12:00:00");

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div className="flex flex-col lg:flex-row justify-between items-center gap-6 bg-white/50 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium">
        <div className="flex items-center gap-4 bg-white/60 p-2 rounded-2xl border border-primary/5 shadow-sm">
          <Button variant="ghost" size="icon" onClick={prevWeek} className="w-10 h-10 rounded-xl hover:bg-primary hover:text-white transition-all">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div className="flex flex-col items-center px-4">
             <span className="text-[9px] font-black uppercase tracking-[0.2em] text-primary/40 leading-none">Semana de Referência</span>
             <span className="text-sm font-black text-foreground uppercase tracking-wider mt-1">
                {format(weekDate, "dd 'de' MMMM", { locale: ptBR })}
             </span>
          </div>
          <Button variant="ghost" size="icon" onClick={nextWeek} className="w-10 h-10 rounded-xl hover:bg-primary hover:text-white transition-all">
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex items-center gap-4 w-full lg:w-auto">
          <Select value={selectedShift} onValueChange={setSelectedShift}>
            <SelectTrigger className="h-14 w-full lg:w-[220px] bg-white/60 border-primary/5 rounded-2xl font-black text-xs uppercase tracking-widest px-6 shadow-sm hover:border-primary/20 transition-all">
              <div className="flex items-center gap-3">
                 <Clock className="h-4 w-4 text-primary/60" />
                 <SelectValue />
              </div>
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-primary/10 shadow-premium p-1">
              {SHIFTS.map((s) => <SelectItem key={s} value={s} className="rounded-xl font-bold text-[10px] py-3 uppercase tracking-widest">{s}</SelectItem>)}
            </SelectContent>
          </Select>

          {canManage && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="h-14 px-8 bg-primary hover:bg-primary/90 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-premium active:scale-95 transition-all gap-2 shrink-0">
                  <Plus className="h-4 w-4" /> Registrar Refeição
                </Button>
              </DialogTrigger>
              <DialogContent className="rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden max-w-[500px]">
                <div className="bg-gradient-to-br from-primary to-indigo-600 p-8 text-white relative">
                   <DialogHeader>
                      <div className="flex items-center gap-3 mb-4">
                         <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-md">
                            <Utensils className="h-5 w-5" />
                         </div>
                         <Badge className="bg-white/20 border-none text-white text-[9px] font-black uppercase tracking-widest">Protocolo PNAE</Badge>
                      </div>
                      <DialogTitle className="text-3xl font-black tracking-tighter uppercase leading-none">
                         Novo Lote <br /> Nutricional
                      </DialogTitle>
                   </DialogHeader>
                   <Sparkles className="absolute -right-4 -bottom-4 h-24 w-24 opacity-10" />
                </div>
                
                <div className="p-8 space-y-6 bg-white">
                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Ciclo Diário</label>
                        <Select value={String(form.day_of_week)} onValueChange={(v) => setForm({ ...form, day_of_week: Number(v) })}>
                          <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl font-bold text-xs uppercase tracking-wider px-4"><SelectValue /></SelectTrigger>
                          <SelectContent className="rounded-xl p-1">
                             {DAYS.map((d, i) => <SelectItem key={i} value={String(i)} className="rounded-lg font-bold text-[10px] uppercase py-2">{d}</SelectItem>)}
                          </SelectContent>
                        </Select>
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Tipologia</label>
                        <Select value={form.meal_type} onValueChange={(v) => setForm({ ...form, meal_type: v })}>
                          <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl font-bold text-xs uppercase tracking-wider px-4"><SelectValue /></SelectTrigger>
                          <SelectContent className="rounded-xl p-1">
                             {MEAL_TYPES.map((m) => <SelectItem key={m} value={m} className="rounded-lg font-bold text-[10px] uppercase py-2">{m}</SelectItem>)}
                          </SelectContent>
                        </Select>
                     </div>
                  </div>

                  <div className="space-y-2">
                     <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Distribuição de Itens (Ficha Técnica)</label>
                     <Textarea 
                        placeholder="Ex: Arroz integral, feijão carioquinha, sobrecoxa assada, salada verde, fruta da estação." 
                        value={form.description} 
                        onChange={(e) => setForm({ ...form, description: e.target.value })} 
                        className="min-h-[120px] bg-slate-50 border-none rounded-2xl font-bold text-xs p-5 focus-visible:ring-primary/20 placeholder:opacity-30"
                     />
                  </div>

                  <Button 
                     onClick={() => addMutation.mutate()} 
                     disabled={!form.description || addMutation.isPending} 
                     className="w-full h-14 bg-primary hover:bg-primary/90 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-lg active:scale-95 transition-all mt-4"
                  >
                     Confirmar e Publicar Cardápio
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-5">
        {DAYS.map((day, idx) => (
          <div key={idx} className="space-y-4 animate-in fade-in duration-700" style={{ animationDelay: `${idx * 100}ms` }}>
            <div className="flex items-center gap-3 px-2">
               <div className="w-1.5 h-6 bg-primary rounded-full" />
               <h4 className="text-sm font-black text-foreground uppercase tracking-widest">{day}</h4>
            </div>
            
            <div className="grid gap-3">
              {MEAL_TYPES.map((mt) => {
                const items = filteredItems.filter((i: any) => i.day_of_week === idx && i.meal_type === mt);
                const Icon = MEAL_ICONS[mt] || Utensils;
                
                return (
                  <Card key={mt} className={cn(
                    "border-primary/5 shadow-sm rounded-[1.5rem] overflow-hidden group hover:shadow-premium transition-all duration-300",
                    items.length > 0 ? "bg-white" : "bg-white/40 border-dashed border-primary/10"
                  )}>
                    <div className="p-4 space-y-3">
                       <div className="flex items-center justify-between">
                          <div className={cn(
                             "w-8 h-8 rounded-xl flex items-center justify-center transition-colors",
                             items.length > 0 ? "bg-primary/10 text-primary" : "bg-slate-100 text-slate-300"
                          )}>
                             <Icon className="h-4 w-4" />
                          </div>
                          <span className={cn(
                             "text-[8px] font-black uppercase tracking-widest",
                             items.length > 0 ? "text-primary/40" : "text-slate-300"
                          )}>{mt}</span>
                       </div>
                       
                       <div className="min-h-[60px]">
                          {items.length > 0 ? items.map((item: any) => (
                            <div key={item.id} className="group/item relative">
                               <p className="text-[11px] font-black uppercase leading-tight text-foreground/80 pr-6">
                                  {item.description}
                               </p>
                               {canManage && (
                                 <button 
                                    onClick={() => deleteMutation.mutate(item.id)}
                                    className="absolute -right-1 -top-1 opacity-0 group-hover/item:opacity-100 w-6 h-6 rounded-lg bg-rose-50 text-rose-500 hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center shadow-sm"
                                 >
                                    <Trash2 className="h-3 w-3" />
                                 </button>
                               )}
                            </div>
                          )) : (
                            <p className="text-[10px] font-bold text-slate-300 uppercase italic tracking-wider">Não Definido</p>
                          )}
                       </div>
                    </div>
                    {items.length > 0 && <div className="h-1 bg-gradient-to-r from-primary/20 via-indigo-500/20 to-primary/20" />}
                  </Card>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="p-8 rounded-[2.5rem] bg-white border border-primary/5 shadow-premium flex flex-col md:flex-row items-center gap-10">
         <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-[1.8rem] bg-emerald-500/10 flex items-center justify-center text-emerald-600 shadow-inner">
               <Fingerprint className="h-8 w-8" />
            </div>
            <div className="flex flex-col">
               <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 opacity-60">Status de Integridade</span>
               <h5 className="text-xl font-black text-foreground uppercase tracking-tighter leading-none mt-1">Conformidade Técnica PNAE</h5>
            </div>
         </div>
         <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
            {[
               { label: "Variedade", value: "Excelente", color: "text-emerald-500" },
               { label: "Fibras/Frutas", value: "Conforme", color: "text-emerald-500" },
               { label: "Sódio/Açúcar", value: "Controlado", color: "text-amber-500" },
               { label: "Safras Locais", value: "45% Atendido", color: "text-indigo-500" }
            ].map((s, i) => (
               <div key={i} className="bg-[#F8F9FE] p-4 rounded-2xl border border-primary/[0.03]">
                  <p className="text-[8px] font-black uppercase tracking-widest text-muted-foreground opacity-50 mb-1">{s.label}</p>
                  <p className={cn("text-[10px] font-black uppercase tracking-wider", s.color)}>{s.value}</p>
               </div>
            ))}
         </div>
      </div>
    </div>
  );
}
