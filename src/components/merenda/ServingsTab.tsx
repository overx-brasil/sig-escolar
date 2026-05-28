import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { format } from "date-fns";
import { Plus, Sparkles, ClipboardList, Utensils, Calendar, Box, Trash2 } from "lucide-react";
import { logAudit } from "@/lib/auditLog";
import { cn } from "@/lib/utils";

const MEAL_TYPES = ["Lanche", "Almoço", "Jantar"];
const SHIFTS = ["Matutino", "Vespertino", "Noturno"];

interface Props {
  schoolId: string | null | undefined;
  servings: any[];
  inventory: any[];
  canManage: boolean;
  userId?: string;
}

export default function ServingsTab({ schoolId, servings, inventory, canManage, userId }: Props) {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ date: format(new Date(), "yyyy-MM-dd"), meal_type: "Almoço", shift: "Matutino", students_served: "", observations: "" });
  const [stockDeductions, setStockDeductions] = useState<{ item_id: string; quantity: string; auto?: boolean }[]>([]);
  const [selectedRecipeId, setSelectedRecipeId] = useState("");

  const { data: recipes = [] } = useQuery({
    queryKey: ["meal-recipes-for-servings", schoolId],
    queryFn: async () => {
      if (!schoolId) return [];
      const { data, error } = await supabase
        .from("meal_recipes")
        .select("id, name, category")
        .eq("school_id", schoolId)
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  const autoFillDeductions = useCallback(async (recipeId: string, studentsServed: number) => {
    if (!recipeId || !studentsServed || studentsServed <= 0) return;
    const { data: ingredients, error } = await supabase
      .from("meal_recipe_ingredients")
      .select("ingredient_name, per_capita_quantity, quantity, unit")
      .eq("recipe_id", recipeId);
    if (error || !ingredients?.length) return;

    const newDeductions: { item_id: string; quantity: string; auto: boolean }[] = [];
    for (const ing of ingredients) {
      const perCapita = ing.per_capita_quantity ?? 0;
      const totalQty = perCapita > 0 ? perCapita * studentsServed : 0;
      if (totalQty <= 0) continue;
      const matchedItem = inventory.find((inv: any) =>
        inv.item_name.toLowerCase().trim() === ing.ingredient_name.toLowerCase().trim()
      );
      if (matchedItem) {
        newDeductions.push({ item_id: matchedItem.id, quantity: totalQty.toFixed(2), auto: true });
      }
    }
    setStockDeductions(prev => {
      const manualItems = prev.filter(d => !d.auto);
      return [...newDeductions, ...manualItems];
    });
  }, [inventory]);

  const handleRecipeChange = (recipeId: string) => {
    setSelectedRecipeId(recipeId);
    const students = Number(form.students_served);
    if (students > 0) autoFillDeductions(recipeId, students);
  };

  const handleStudentsChange = (value: string) => {
    setForm(prev => ({ ...prev, students_served: value }));
    const students = Number(value);
    if (selectedRecipeId && students > 0) autoFillDeductions(selectedRecipeId, students);
  };

  const addDeduction = () => setStockDeductions([...stockDeductions, { item_id: "", quantity: "" }]);
  const removeDeduction = (idx: number) => setStockDeductions(stockDeductions.filter((_, i) => i !== idx));
  const updateDeduction = (idx: number, field: string, value: string) => {
    const updated = [...stockDeductions];
    (updated[idx] as any)[field] = value;
    if (field !== "auto") updated[idx].auto = false;
    setStockDeductions(updated);
  };

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!schoolId) throw new Error("Selecione uma escola primeiro");
      if (!form.students_served) throw new Error("Informe o número de alunos atendidos");
      const { error } = await supabase.from("meal_servings").insert({
        school_id: schoolId,
        date: form.date,
        meal_type: form.meal_type,
        shift: form.shift,
        students_served: Number(form.students_served),
        observations: form.observations || null,
        created_by: userId,
      });
      if (error) throw error;

      for (const deduction of stockDeductions) {
        if (!deduction.item_id || !deduction.quantity) continue;
        const qty = Number(deduction.quantity);
        if (qty <= 0) continue;
        const item = inventory.find((i: any) => i.id === deduction.item_id);
        await supabase.from("meal_stock_movements").insert({
          school_id: schoolId,
          inventory_item_id: deduction.item_id,
          movement_type: "saída",
          quantity: qty,
          reason: `Refeição servida — ${form.meal_type} ${form.shift} ${format(new Date(form.date + "T12:00:00"), "dd/MM")}`,
          created_by: userId,
        });
        const newQty = Math.max(0, Number(item?.quantity || 0) - qty);
        await supabase.from("meal_inventory").update({ quantity: newQty }).eq("id", deduction.item_id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meal-servings"] });
      queryClient.invalidateQueries({ queryKey: ["meal-inventory"] });
      queryClient.invalidateQueries({ queryKey: ["meal-stock-movements"] });
      logAudit({ action: "INSERT", table_name: "meal_servings", module: "merenda", new_values: { meal_type: form.meal_type, shift: form.shift, students_served: form.students_served, date: form.date } });
      setDialogOpen(false);
      setForm({ date: format(new Date(), "yyyy-MM-dd"), meal_type: "Almoço", shift: "Matutino", students_served: "", observations: "" });
      setStockDeductions([]);
      setSelectedRecipeId("");
      toast.success("Registro de consumo atualizado!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao protocolar diário"),
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
        <div className="p-8 bg-primary/5 border-b border-primary/10 flex items-center justify-between gap-6">
           <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-[1.5rem] bg-white flex items-center justify-center text-primary shadow-sm border border-primary/10 group-hover:rotate-6 transition-transform">
                 <ClipboardList className="h-8 w-8" />
              </div>
              <div>
                 <CardTitle className="text-2xl font-black tracking-tighter text-indigo-950 uppercase">Diário de Consumo</CardTitle>
                 <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-1">Refeições Servidas & Dedutibilidade</p>
              </div>
           </div>
           
           {canManage && (
             <Dialog open={dialogOpen} onOpenChange={(open) => {
               setDialogOpen(open);
               if (!open) { setSelectedRecipeId(""); setStockDeductions([]); }
             }}>
                <DialogTrigger asChild>
                   <Button className="h-14 px-8 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-[0.1em] shadow-lg active:scale-95 transition-all gap-2 border-none">
                      <Plus className="h-4 w-4" /> Registrar Diário
                   </Button>
                </DialogTrigger>
                <DialogContent className="rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden max-w-2xl flex flex-col">
                   <div className="bg-gradient-to-br from-indigo-600 to-indigo-900 p-8 text-white relative">
                      <div className="flex items-center justify-between mb-4 relative z-10">
                         <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-md">
                            <Utensils className="h-5 w-5" />
                         </div>
                         <Badge className="bg-white/20 border-none text-white text-[9px] font-black uppercase tracking-widest">Controle de Saída</Badge>
                      </div>
                      <DialogTitle className="text-2xl font-black tracking-tighter uppercase relative z-10">Processamento Nutricional</DialogTitle>
                      <Sparkles className="absolute -right-4 -bottom-4 h-32 w-32 opacity-10" />
                   </div>

                   <div className="p-8 space-y-6 bg-[#F8F9FE] max-h-[70vh] overflow-y-auto">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Data da Operação</label>
                            <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm" />
                         </div>
                         <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Refeições Servidas</label>
                            <Input type="number" placeholder="Volume" value={form.students_served} onChange={(e) => handleStudentsChange(e.target.value)} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm" />
                         </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                         <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Turno</label>
                            <Select value={form.shift} onValueChange={(v) => setForm({ ...form, shift: v })}>
                               <SelectTrigger className="h-14 bg-white border-none rounded-xl font-bold text-xs uppercase px-4 shadow-sm"><SelectValue /></SelectTrigger>
                               <SelectContent className="rounded-xl border-none shadow-premium">{SHIFTS.map(s => <SelectItem key={s} value={s} className="font-bold text-[10px] uppercase">{s}</SelectItem>)}</SelectContent>
                            </Select>
                         </div>
                         <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Categoria de Cardápio</label>
                            <Select value={form.meal_type} onValueChange={(v) => setForm({ ...form, meal_type: v })}>
                               <SelectTrigger className="h-14 bg-white border-none rounded-xl font-bold text-xs uppercase px-4 shadow-sm"><SelectValue /></SelectTrigger>
                               <SelectContent className="rounded-xl border-none shadow-premium">{MEAL_TYPES.map(m => <SelectItem key={m} value={m} className="font-bold text-[10px] uppercase">{m}</SelectItem>)}</SelectContent>
                            </Select>
                         </div>
                      </div>

                      <div className="space-y-2">
                         <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Ficha Técnica Vinculada</label>
                         <Select value={selectedRecipeId} onValueChange={handleRecipeChange}>
                            <SelectTrigger className="h-14 bg-white border-none rounded-xl font-bold text-xs px-4 shadow-sm"><SelectValue placeholder="Matriz PNAE (Opcional)" /></SelectTrigger>
                            <SelectContent className="rounded-xl border-none shadow-premium">
                               {recipes.map((r: any) => <SelectItem key={r.id} value={r.id} className="font-bold text-[10px]">{r.name} ({r.category})</SelectItem>)}
                            </SelectContent>
                         </Select>
                      </div>

                      <div className="space-y-2 border-t pt-6">
                         <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                               {stockDeductions.some(d => d.auto) ? <Sparkles className="h-4 w-4 text-emerald-500 animate-pulse" /> : <Box className="h-4 w-4 text-indigo-950/20" />}
                               <h4 className="text-[10px] font-black uppercase tracking-widest">{stockDeductions.some(d => d.auto) ? "Baixa Automática PNAE" : "Dedutibilidade de Estoque"}</h4>
                            </div>
                            <Button type="button" variant="ghost" size="sm" onClick={addDeduction} className="rounded-lg h-8 bg-indigo-50 font-black text-[9px] uppercase tracking-widest text-indigo-600 hover:bg-indigo-100">
                               + Deduzir Manual
                            </Button>
                         </div>
                         
                         {stockDeductions.map((ded, idx) => (
                            <div key={idx} className="grid grid-cols-[1fr_80px_40px] gap-3 items-center group mb-2">
                               <div className="relative">
                                  <Select value={ded.item_id} onValueChange={(v) => updateDeduction(idx, "item_id", v)}>
                                     <SelectTrigger className="h-12 bg-white border-none rounded-xl font-bold text-[10px] px-4 shadow-sm"><SelectValue placeholder="Acervo" /></SelectTrigger>
                                     <SelectContent className="rounded-xl border-none shadow-premium">
                                        {inventory.map((item: any) => <SelectItem key={item.id} value={item.id} className="font-bold text-[10px] uppercase">{item.item_name} ({item.quantity} {item.unit})</SelectItem>)}
                                     </SelectContent>
                                  </Select>
                                  {ded.auto && <Badge className="absolute -top-2 -right-1 text-[8px] bg-emerald-500 text-white px-1 py-0 shadow-sm border-none uppercase font-black uppercase tracking-widest">Auto</Badge>}
                               </div>
                               <Input type="number" placeholder="Qtd" value={ded.quantity} onChange={(e) => updateDeduction(idx, "quantity", e.target.value)} className="h-12 bg-white border-none rounded-xl font-bold text-[10px] px-3 shadow-sm text-center" />
                               <Button type="button" variant="ghost" size="icon" className="h-12 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl" onClick={() => removeDeduction(idx)}>
                                  <Trash2 className="h-4 w-4" />
                               </Button>
                            </div>
                         ))}
                      </div>

                      <div className="space-y-2 border-t pt-6">
                         <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Observações do Cardápio</label>
                         <Textarea placeholder="Restrições, substituições, etc..." value={form.observations} onChange={(e) => setForm({ ...form, observations: e.target.value })} className="bg-white border-none rounded-2xl font-bold text-xs p-4 focus-visible:ring-indigo-500/20 min-h-[100px] shadow-sm" />
                      </div>
                      
                      <div className="pt-4">
                         <Button onClick={() => addMutation.mutate()} disabled={!form.students_served || addMutation.isPending} className="w-full h-16 bg-emerald-500 hover:bg-emerald-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-premium transition-all">
                            Efetivar Registro de Consumo
                         </Button>
                      </div>
                   </div>
                </DialogContent>
             </Dialog>
           )}
        </div>

        <CardContent className="p-0">
          <div className="overflow-x-auto min-h-[400px]">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-primary/[0.03] border-b border-primary/5">
                <tr>
                  <th className="h-16 px-8 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Ciclo Operacional</th>
                  <th className="h-16 px-6 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Estágio</th>
                  <th className="h-16 px-6 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Modalidade Energética</th>
                  <th className="h-16 px-6 text-center text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Comensais</th>
                  <th className="h-16 px-8 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground w-1/3">Observação Tática</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/5">
                {servings.map((s: any, i: number) => (
                  <tr key={s.id} className={cn("hover:bg-primary/[0.02] transition-colors group", i % 2 === 0 ? "bg-transparent" : "bg-primary/[0.01]")}>
                    <td className="h-16 px-8 font-black text-indigo-950 text-xs tracking-tight flex items-center gap-3">
                       <Calendar className="h-4 w-4 text-primary/40" />
                       {format(new Date(s.date + "T12:00:00"), "dd/MM/yyyy")}
                    </td>
                    <td className="h-16 px-6">
                       <Badge variant="outline" className="border-indigo-100 bg-indigo-50/50 text-indigo-600 text-[9px] font-black uppercase tracking-[0.2em] rounded-full">{s.shift || "Matutino"}</Badge>
                    </td>
                    <td className="h-16 px-6 text-xs font-black uppercase tracking-wider text-slate-600">{s.meal_type}</td>
                    <td className="h-16 px-6 text-center">
                       <span className="font-black text-lg text-emerald-600">{s.students_served}</span>
                    </td>
                    <td className="h-16 px-8 text-[10px] font-bold text-slate-400 max-w-[200px] truncate">
                       {s.observations || "—"}
                    </td>
                  </tr>
                ))}
                {servings.length === 0 && (
                  <tr>
                     <td colSpan={5} className="py-24 text-center">
                        <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 mx-auto mb-4">
                           <Utensils className="h-8 w-8" />
                        </div>
                        <p className="text-sm font-black text-slate-900 uppercase tracking-widest">Sem Consumo Computado</p>
                        <p className="text-[10px] text-slate-400 font-medium uppercase tracking-[0.2em] mt-1">Nenhum evento registrado no diário de distribuição.</p>
                     </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
