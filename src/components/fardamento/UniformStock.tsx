import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { isMasterRole } from "@/lib/roleHelpers";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export function UniformStock() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [schoolFilter, setSchoolFilter] = useState<string>(profile?.school_id || "all");
  const [form, setForm] = useState({ item_id: "", school_id: "", size: "", quantity: 0, min_stock: 10, supplier_name: "", unit_cost: 0, lot_number: "" });

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: items = [] } = useQuery({
    queryKey: ["uniform-items"],
    queryFn: async () => {
      const { data, error } = await supabase.from("uniform_items").select("*").eq("is_active", true).order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: stock = [], isLoading } = useQuery({
    queryKey: ["uniform-stock", schoolFilter],
    queryFn: async () => {
      let q = supabase.from("uniform_stock").select("*, uniform_items(name, category)").order("updated_at", { ascending: false });
      if (schoolFilter && schoolFilter !== "all") q = q.eq("school_id", schoolFilter);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("uniform_stock").insert({
        item_id: form.item_id,
        school_id: form.school_id,
        size: form.size,
        quantity: form.quantity,
        min_stock: form.min_stock,
        supplier_name: form.supplier_name || null,
        unit_cost: form.unit_cost || null,
        lot_number: form.lot_number || null,
        received_date: new Date().toISOString().split("T")[0],
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["uniform-stock"] });
      toast.success("Entrada registrada!");
      setOpen(false);
      setForm({ item_id: "", school_id: "", size: "", quantity: 0, min_stock: 10, supplier_name: "", unit_cost: 0, lot_number: "" });
    },
    onError: (e) => toast.error("Erro: " + e.message),
  });

  const lowStockItems = stock.filter((s: any) => s.quantity <= s.min_stock);

  const getSchoolName = (id: string) => schools.find(s => s.id === id)?.name || "—";

  return (
    <div className="space-y-4">
      {lowStockItems.length > 0 && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="py-3">
            <div className="flex items-center gap-2 text-destructive font-medium mb-2">
              <AlertTriangle className="h-4 w-4" /> Alertas de Estoque Baixo
            </div>
            <ul className="text-sm space-y-1">
              {lowStockItems.slice(0, 5).map((s: any) => (
                <li key={s.id}>⚠️ {(s as any).uniform_items?.name} tamanho {s.size} — {getSchoolName(s.school_id)} — restam {s.quantity} unidades</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col sm:flex-row gap-2 justify-between">
        <div className="flex gap-2 items-end">
          <div>
            <Label className="text-xs">Escola</Label>
            <Select value={schoolFilter} onValueChange={setSchoolFilter}>
              <SelectTrigger className="h-12 w-56"><SelectValue placeholder="Todas" /></SelectTrigger>
              <SelectContent>
                {isMasterRole(profile?.role) && <SelectItem value="all">Todas as escolas</SelectItem>}
                {schools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="h-12"><Plus className="h-4 w-4 mr-2" />Registrar Entrada</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Registrar Entrada de Estoque</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Escola *</Label>
                <Select value={form.school_id} onValueChange={v => setForm(p => ({ ...p, school_id: v }))}>
                  <SelectTrigger className="h-12"><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>{schools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Item *</Label>
                <Select value={form.item_id} onValueChange={v => setForm(p => ({ ...p, item_id: v }))}>
                  <SelectTrigger className="h-12"><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>{items.map((i: any) => <SelectItem key={i.id} value={i.id}>{i.name} ({i.category})</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Tamanho *</Label>
                  <Input value={form.size} onChange={e => setForm(p => ({ ...p, size: e.target.value }))} className="h-12" placeholder="M" />
                </div>
                <div>
                  <Label>Quantidade *</Label>
                  <Input type="number" value={form.quantity} onChange={e => setForm(p => ({ ...p, quantity: +e.target.value }))} className="h-12" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Estoque Mínimo</Label>
                  <Input type="number" value={form.min_stock} onChange={e => setForm(p => ({ ...p, min_stock: +e.target.value }))} className="h-12" />
                </div>
                <div>
                  <Label>Custo Unitário (R$)</Label>
                  <Input type="number" step="0.01" value={form.unit_cost} onChange={e => setForm(p => ({ ...p, unit_cost: +e.target.value }))} className="h-12" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Fornecedor</Label>
                  <Input value={form.supplier_name} onChange={e => setForm(p => ({ ...p, supplier_name: e.target.value }))} className="h-12" />
                </div>
                <div>
                  <Label>Lote</Label>
                  <Input value={form.lot_number} onChange={e => setForm(p => ({ ...p, lot_number: e.target.value }))} className="h-12" />
                </div>
              </div>
              <Button className="w-full h-12" disabled={!form.item_id || !form.school_id || !form.size || !form.quantity || addMutation.isPending}
                onClick={() => addMutation.mutate()}>
                {addMutation.isPending ? "Salvando..." : "Registrar Entrada"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead>Tamanho</TableHead>
              <TableHead>Qtd</TableHead>
              <TableHead>Mínimo</TableHead>
              <TableHead className="hidden sm:table-cell">Fornecedor</TableHead>
              <TableHead className="hidden sm:table-cell">Custo Unit.</TableHead>
              <TableHead className="hidden sm:table-cell">Lote</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">Carregando...</TableCell></TableRow>
            ) : stock.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">Nenhum registro de estoque.</TableCell></TableRow>
            ) : (
              stock.map((s: any) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.uniform_items?.name}</TableCell>
                  <TableCell>{s.size}</TableCell>
                  <TableCell>{s.quantity}</TableCell>
                  <TableCell>{s.min_stock}</TableCell>
                  <TableCell className="hidden sm:table-cell">{s.supplier_name || "—"}</TableCell>
                  <TableCell className="hidden sm:table-cell">{s.unit_cost ? `R$ ${Number(s.unit_cost).toFixed(2)}` : "—"}</TableCell>
                  <TableCell className="hidden sm:table-cell">{s.lot_number || "—"}</TableCell>
                  <TableCell>
                    {s.quantity < s.min_stock ? (
                      <Badge variant="destructive">Crítico</Badge>
                    ) : s.quantity === s.min_stock ? (
                      <Badge variant="secondary">Atenção</Badge>
                    ) : (
                      <Badge variant="default">OK</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
