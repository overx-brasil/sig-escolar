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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Wrench } from "lucide-react";
import { toast } from "sonner";

const TYPE_LABELS: Record<string, string> = {
  preventiva: "Preventiva",
  corretiva: "Corretiva",
};

const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  pendente: { label: "Pendente", variant: "outline" },
  em_andamento: { label: "Em Andamento", variant: "secondary" },
  concluida: { label: "Concluída", variant: "default" },
};

export function AssetMaintenanceTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    asset_id: "", maintenance_type: "corretiva", description: "",
    cost: "", provider_name: "", start_date: "", end_date: "", status: "pendente",
  });

  const { data: assets } = useQuery({
    queryKey: ["school_assets_list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("school_assets")
        .select("id, name, asset_number")
        .neq("status", "baixado")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: records, isLoading } = useQuery({
    queryKey: ["asset_maintenance"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("asset_maintenance")
        .select("*, school_assets(name, asset_number)")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("asset_maintenance").insert({
        asset_id: form.asset_id,
        maintenance_type: form.maintenance_type,
        description: form.description || null,
        cost: Number(form.cost) || 0,
        provider_name: form.provider_name || null,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        status: form.status,
        created_by: profile?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Manutenção registrada com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["asset_maintenance"] });
      setOpen(false);
      setForm({ asset_id: "", maintenance_type: "corretiva", description: "", cost: "", provider_name: "", start_date: "", end_date: "", status: "pendente" });
    },
    onError: () => toast.error("Erro ao registrar manutenção"),
  });

  const formatCurrency = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const totalCost = (records ?? []).reduce((s, r) => s + Number(r.cost || 0), 0);
  const pendingCount = (records ?? []).filter(r => r.status === "pendente").length;

  return (
    <div className="space-y-4 mt-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{(records ?? []).length}</p><p className="text-sm text-muted-foreground">Total de manutenções</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{formatCurrency(totalCost)}</p><p className="text-sm text-muted-foreground">Custo total</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{pendingCount}</p><p className="text-sm text-muted-foreground">Pendentes</p></CardContent></Card>
      </div>

      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" />Nova Manutenção</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Registrar Manutenção</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Bem Patrimonial *</Label>
                <Select value={form.asset_id} onValueChange={(v) => setForm({ ...form, asset_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Selecione o bem" /></SelectTrigger>
                  <SelectContent>
                    {(assets ?? []).map(a => (
                      <SelectItem key={a.id} value={a.id}>{a.asset_number} — {a.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Tipo</Label>
                  <Select value={form.maintenance_type} onValueChange={(v) => setForm({ ...form, maintenance_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="preventiva">Preventiva</SelectItem>
                      <SelectItem value="corretiva">Corretiva</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(STATUS_MAP).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label>Descrição</Label><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Custo (R$)</Label><Input type="number" step="0.01" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} /></div>
                <div><Label>Fornecedor</Label><Input value={form.provider_name} onChange={(e) => setForm({ ...form, provider_name: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Data Início</Label><Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></div>
                <div><Label>Data Fim</Label><Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></div>
              </div>
              <Button onClick={() => createMutation.mutate()} disabled={!form.asset_id || createMutation.isPending} className="w-full">
                {createMutation.isPending ? "Salvando..." : "Registrar Manutenção"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : (records ?? []).length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">
          <Wrench className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p>Nenhuma manutenção registrada</p>
        </CardContent></Card>
      ) : (
        <Card><CardContent className="p-0"><div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Bem</TableHead><TableHead>Tipo</TableHead><TableHead>Custo</TableHead>
              <TableHead>Fornecedor</TableHead><TableHead>Início</TableHead><TableHead>Status</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {(records ?? []).map((r) => {
                const st = STATUS_MAP[r.status ?? "pendente"] ?? STATUS_MAP.pendente;
                const asset = r.school_assets as any;
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{asset?.asset_number} — {asset?.name}</TableCell>
                    <TableCell><Badge variant="outline">{TYPE_LABELS[r.maintenance_type] || r.maintenance_type}</Badge></TableCell>
                    <TableCell>{formatCurrency(Number(r.cost))}</TableCell>
                    <TableCell>{r.provider_name || "—"}</TableCell>
                    <TableCell>{r.start_date ? new Date(r.start_date + "T12:00:00").toLocaleDateString("pt-BR") : "—"}</TableCell>
                    <TableCell><Badge variant={st.variant}>{st.label}</Badge></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div></CardContent></Card>
      )}
    </div>
  );
}
