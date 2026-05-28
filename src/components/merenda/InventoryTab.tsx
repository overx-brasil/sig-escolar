import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { format } from "date-fns";
import { Plus, AlertTriangle, Package, Calendar, HardDriveDownload, Trash2, Box, CheckCircle2 } from "lucide-react";
import { z } from "zod";
import { logAudit } from "@/lib/auditLog";
import { cn } from "@/lib/utils";

const UNITS = ["kg", "L", "un", "pacote", "lata", "caixa"];
const CATEGORIES = ["Geral", "Proteína", "Grãos", "Laticínios", "Frutas", "Verduras", "Bebidas", "Temperos"];

interface Props {
  schoolId: string | null | undefined;
  inventory: any[];
  canManage: boolean;
  userId?: string;
}

const inventorySchema = z.object({
  item_name: z.string().min(1, "Nome do item é obrigatório"),
  unit: z.string(),
  quantity: z.number().min(0, "Quantidade não pode ser negativa"),
  min_quantity: z.number().min(0),
  category: z.string(),
  expiration_date: z.string().optional(),
  lote: z.string().optional(),
  fornecedor_id: z.string().uuid().optional().nullable(),
  nota_fiscal: z.string().optional(),
  temperatura_entrada: z.number().optional(),
  condicao_entrega: z.enum(["otima", "boa", "regular", "recusada"]).default("otima")
});

export default function InventoryTab({ schoolId, inventory, canManage, userId }: Props) {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ 
    item_name: "", unit: "kg", quantity: "", min_quantity: "", category: "Geral", 
    expiration_date: "", lote: "", fornecedor_id: "", nota_fiscal: "", 
    temperatura_entrada: "", condicao_entrega: "otima" 
  });

  const { data: suppliers } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("suppliers").select("id, name").eq("is_active", true);
      if (error) throw error;
      return data;
    },
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!schoolId) throw new Error("Selecione uma escola primeiro");
      
      const parsed = inventorySchema.parse({
        ...form,
        quantity: Number(form.quantity),
        min_quantity: Number(form.min_quantity),
        temperatura_entrada: form.temperatura_entrada ? Number(form.temperatura_entrada) : undefined,
        expiration_date: form.expiration_date || undefined,
        lote: form.lote || undefined
      });
      const qty = Number(form.quantity);
      const { data: inserted, error } = await supabase.from("meal_inventory").insert({
        school_id: schoolId,
        item_name: parsed.item_name,
        unit: parsed.unit,
        quantity: parsed.quantity,
        min_quantity: parsed.min_quantity,
        category: parsed.category,
        expiration_date: parsed.expiration_date || null,
        lote: parsed.lote || null,
        fornecedor_id: parsed.fornecedor_id || null,
        nota_fiscal: parsed.nota_fiscal || null,
        temperatura_entrada: parsed.temperatura_entrada || null,
        condicao_entrega: parsed.condicao_entrega,
      }).select("id").single();
      if (error) throw error;

      if (qty > 0 && inserted) {
        await supabase.from("meal_stock_movements").insert({
          school_id: schoolId,
          inventory_item_id: inserted.id,
          movement_type: "entrada",
          quantity: parsed.quantity,
          reason: `Cadastro inicial — ${parsed.item_name}`,
          created_by: userId,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meal-inventory"] });
      queryClient.invalidateQueries({ queryKey: ["meal-stock-movements"] });
      logAudit({ action: "INSERT", table_name: "meal_inventory", module: "merenda", new_values: { item_name: form.item_name, quantity: form.quantity } });
      setDialogOpen(false);
      setForm({ item_name: "", unit: "kg", quantity: "", min_quantity: "", category: "Geral", expiration_date: "", lote: "", fornecedor_id: "", nota_fiscal: "", temperatura_entrada: "", condicao_entrega: "otima" });
      toast.success("Item protocolado no acervo central!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao arquivar item"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("meal_inventory").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ["meal-inventory"] });
      logAudit({ action: "DELETE", table_name: "meal_inventory", record_id: id, module: "merenda" });
      toast.success("Artigo removido do sistema.");
    },
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
        <div className="p-8 bg-primary/5 border-b border-primary/10 flex items-center justify-between gap-6">
           <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-[1.5rem] bg-white flex items-center justify-center text-primary shadow-sm border border-primary/10 group-hover:rotate-6 transition-transform">
                 <Package className="h-8 w-8" />
              </div>
              <div>
                 <CardTitle className="text-2xl font-black tracking-tighter text-indigo-950 uppercase">Acervo Logístico Geral</CardTitle>
                 <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-1">Inventário de Produtos Operacionais</p>
              </div>
           </div>
           
           {canManage && (
             <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                   <Button className="h-14 px-8 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-[0.1em] shadow-lg active:scale-95 transition-all gap-2 border-none">
                      <Plus className="h-4 w-4" /> Registrar Entrada
                   </Button>
                </DialogTrigger>
                <DialogContent className="rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden max-w-2xl flex flex-col">
                   <div className="bg-gradient-to-br from-indigo-600 to-indigo-900 p-8 text-white relative">
                      <div className="flex items-center justify-between mb-4 relative z-10">
                         <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-md">
                            <HardDriveDownload className="h-5 w-5" />
                         </div>
                         <Badge className="bg-white/20 border-none text-white text-[9px] font-black uppercase tracking-widest">Almoxarifado</Badge>
                      </div>
                      <DialogTitle className="text-2xl font-black tracking-tighter uppercase relative z-10">Novo Componente de Estoque</DialogTitle>
                      <Package className="absolute -right-4 -bottom-4 h-32 w-32 opacity-10" />
                   </div>

                   <div className="p-8 space-y-6 bg-[#F8F9FE]">
                      <div className="space-y-2">
                         <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Nomenclatura do Acervo</label>
                         <Input placeholder="Ex: Arroz Parboilizado" value={form.item_name} onChange={(e) => setForm({ ...form, item_name: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm uppercase px-4 shadow-sm" />
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                         <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Volume de Base</label>
                            <Input type="number" placeholder="Quantidade" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm" />
                         </div>
                         <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Estoque de Alerta (Mín)</label>
                            <Input type="number" placeholder="Quantidade Alarme" value={form.min_quantity} onChange={(e) => setForm({ ...form, min_quantity: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm" />
                         </div>
                      </div>

                      <div className="grid grid-cols-3 gap-6">
                         <div className="col-span-1 space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Espécie</label>
                            <Select value={form.unit} onValueChange={(v) => setForm({ ...form, unit: v })}>
                               <SelectTrigger className="h-14 bg-white border-none rounded-xl font-bold text-xs uppercase px-4 shadow-sm"><SelectValue /></SelectTrigger>
                               <SelectContent className="rounded-xl border-none shadow-premium">{UNITS.map(u => <SelectItem key={u} value={u} className="font-bold text-[10px] uppercase">{u}</SelectItem>)}</SelectContent>
                            </Select>
                         </div>
                         <div className="col-span-2 space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Classificação Tática</label>
                            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                               <SelectTrigger className="h-14 bg-white border-none rounded-xl font-bold text-xs uppercase px-4 shadow-sm"><SelectValue /></SelectTrigger>
                               <SelectContent className="rounded-xl border-none shadow-premium">{CATEGORIES.map(c => <SelectItem key={c} value={c} className="font-bold text-[10px] uppercase">{c}</SelectItem>)}</SelectContent>
                            </Select>
                         </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                         <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Ciclo de Validade</label>
                            <Input type="date" value={form.expiration_date} onChange={(e) => setForm({ ...form, expiration_date: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm" />
                         </div>
                         <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Lote (Rastreabilidade)</label>
                            <Input placeholder="Ex: L12345" value={form.lote} onChange={(e) => setForm({ ...form, lote: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm uppercase" />
                         </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                         <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Parceiro / Fornecedor</label>
                            <Select value={form.fornecedor_id} onValueChange={(v) => setForm({ ...form, fornecedor_id: v })}>
                               <SelectTrigger className="h-14 bg-white border-none rounded-xl font-bold text-xs uppercase px-4 shadow-sm"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                               <SelectContent className="rounded-xl border-none shadow-premium">
                                 {suppliers?.map(s => <SelectItem key={s.id} value={s.id} className="font-bold text-[10px] uppercase">{s.name}</SelectItem>)}
                               </SelectContent>
                            </Select>
                         </div>
                         <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Nota Fiscal (ID)</label>
                            <Input placeholder="Ex: NF-9982" value={form.nota_fiscal} onChange={(e) => setForm({ ...form, nota_fiscal: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm uppercase" />
                         </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6 pt-4 border-t border-black/5">
                         <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Condição de Recebimento</label>
                            <Select value={form.condicao_entrega} onValueChange={(v) => setForm({ ...form, condicao_entrega: v })}>
                               <SelectTrigger className="h-14 bg-white border-none rounded-xl font-bold text-xs uppercase px-4 shadow-sm"><SelectValue /></SelectTrigger>
                               <SelectContent className="rounded-xl border-none shadow-premium">
                                 <SelectItem value="otima" className="font-bold text-[10px] uppercase text-emerald-600">Ótima</SelectItem>
                                 <SelectItem value="boa" className="font-bold text-[10px] uppercase text-primary">Boa</SelectItem>
                                 <SelectItem value="regular" className="font-bold text-[10px] uppercase text-amber-600">Regular</SelectItem>
                                 <SelectItem value="recusada" className="font-bold text-[10px] uppercase text-rose-600">Recusada</SelectItem>
                               </SelectContent>
                            </Select>
                         </div>
                         <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Temperatura de Entrada (ºC)</label>
                            <Input type="number" step="0.1" placeholder="Ex: 4.5" value={form.temperatura_entrada} onChange={(e) => setForm({ ...form, temperatura_entrada: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm" />
                         </div>
                      </div>
                      
                      <div className="pt-4">
                         <Button onClick={() => addMutation.mutate()} disabled={!form.item_name || addMutation.isPending} className="w-full h-16 bg-emerald-500 hover:bg-emerald-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-premium transition-all">
                            Formalizar Ingresso do Produto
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
                  <th className="h-16 px-8 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Produto Registrado</th>
                  <th className="h-16 px-6 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Segmento</th>
                  <th className="h-16 px-6 text-center text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Qtd Fís.</th>
                  <th className="h-16 px-6 text-center text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Trigger</th>
                  <th className="h-16 px-6 text-center text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Vencimento</th>
                  <th className="h-16 px-6 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Lote</th>
                  <th className="h-16 px-6 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Termômetro</th>
                  {canManage && <th className="h-16 px-8 text-right text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Controle</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/5">
                {inventory.map((item: any, i: number) => {
                  const isLow = Number(item.quantity) <= Number(item.min_quantity);
                  return (
                    <tr key={item.id} className={cn("hover:bg-primary/[0.02] transition-colors group", i % 2 === 0 ? "bg-transparent" : "bg-primary/[0.01]")}>
                      <td className="h-16 px-8 font-black text-indigo-950 text-xs tracking-tight flex items-center gap-3">
                         <div className={cn("w-2 h-2 rounded-full", isLow ? "bg-rose-500" : "bg-emerald-500")} />
                         {item.item_name}
                      </td>
                      <td className="h-16 px-6">
                         <Badge variant="outline" className="border-slate-200 bg-white text-slate-500 text-[9px] font-black uppercase tracking-widest rounded-full">{item.category}</Badge>
                      </td>
                      <td className="h-16 px-6 text-center">
                         <span className="font-black text-sm text-foreground">{item.quantity}</span> <span className="text-[10px] font-bold text-muted-foreground uppercase">{item.unit}</span>
                      </td>
                      <td className="h-16 px-6 text-center text-xs font-bold text-slate-400">
                         {item.min_quantity}
                      </td>
                      <td className="h-16 px-6 text-center">
                         <span className="text-xs font-bold text-slate-600 flex items-center justify-center gap-1">
                            <Calendar className="h-3 w-3 opacity-50" />
                            {item.expiration_date ? format(new Date(item.expiration_date + "T12:00:00"), "dd/MM/yyyy") : "Perpétuo"}
                         </span>
                      </td>
                      <td className="h-16 px-6">
                         <Badge variant="outline" className="border-indigo-100 bg-indigo-50 text-indigo-400 text-[9px] font-black uppercase tracking-widest rounded-full">{item.lote || "SN"}</Badge>
                      </td>
                      <td className="h-16 px-6">
                        {isLow ? (
                          <Badge className="bg-rose-50 text-rose-600 border-none px-3 py-1 text-[9px] font-black uppercase tracking-widest rounded-full flex gap-1 items-center w-fit">
                             <AlertTriangle className="h-3 w-3" /> Faltante
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-50 text-emerald-600 border-none px-3 py-1 text-[9px] font-black uppercase tracking-widest rounded-full flex gap-1 items-center w-fit">
                             <CheckCircle2 className="h-3 w-3" /> Saudável
                          </Badge>
                        )}
                      </td>
                      {canManage && (
                        <td className="h-16 px-8 text-right">
                          <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} className="w-8 h-8 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors opacity-0 group-hover:opacity-100">
                             <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      )}
                    </tr>
                  );
                })}
                {inventory.length === 0 && (
                  <tr>
                     <td colSpan={canManage ? 7 : 6} className="py-24 text-center">
                        <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 mx-auto mb-4">
                           <Box className="h-8 w-8" />
                        </div>
                        <p className="text-sm font-black text-slate-900 uppercase tracking-widest">Pátio Linear Vazio</p>
                        <p className="text-[10px] text-slate-400 font-medium uppercase tracking-[0.2em] mt-1">Alimente o sistema com as primeiras notas fiscais.</p>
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
