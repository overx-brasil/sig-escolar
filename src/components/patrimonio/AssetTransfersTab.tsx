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
import { Plus, ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";

const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pendente: { label: "Pendente", variant: "outline" },
  aprovada: { label: "Aprovada", variant: "default" },
  concluida: { label: "Concluída", variant: "secondary" },
  rejeitada: { label: "Rejeitada", variant: "destructive" },
};

export function AssetTransfersTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const schoolId = (profile as any)?.school_id;

  const [form, setForm] = useState({ asset_id: "", to_school_id: "", reason: "", authorized_by: "" });

  const { data: transfers, isLoading } = useQuery({
    queryKey: ["asset_transfers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("asset_transfers")
        .select("*, school_assets(name, asset_number)")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

  const { data: assets } = useQuery({
    queryKey: ["school_assets_select", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase.from("school_assets").select("id, name, asset_number").eq("status", "em_uso").order("name").limit(500);
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  const { data: schools } = useQuery({
    queryKey: ["schools_select"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("asset_transfers").insert({
        asset_id: form.asset_id,
        from_school_id: schoolId,
        to_school_id: form.to_school_id,
        reason: form.reason || null,
        authorized_by: form.authorized_by || null,
        created_by: profile?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Transferência registrada!");
      queryClient.invalidateQueries({ queryKey: ["asset_transfers"] });
      setOpen(false);
      setForm({ asset_id: "", to_school_id: "", reason: "", authorized_by: "" });
    },
    onError: () => toast.error("Erro ao registrar transferência"),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("asset_transfers").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset_transfers"] });
      toast.success("Status atualizado!");
    },
  });

  return (
    <div className="space-y-4 mt-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" />Nova Transferência</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Transferência de Bem</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Bem *</Label>
                <Select value={form.asset_id} onValueChange={(v) => setForm({ ...form, asset_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Selecione o bem..." /></SelectTrigger>
                  <SelectContent>
                    {(assets ?? []).map((a) => <SelectItem key={a.id} value={a.id}>{a.asset_number} — {a.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Escola Destino *</Label>
                <Select value={form.to_school_id} onValueChange={(v) => setForm({ ...form, to_school_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Selecione a escola..." /></SelectTrigger>
                  <SelectContent>
                    {(schools ?? []).filter(s => s.id !== schoolId).map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Motivo</Label><Textarea rows={2} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
              <div><Label>Autorizado por</Label><Input value={form.authorized_by} onChange={(e) => setForm({ ...form, authorized_by: e.target.value })} placeholder="Nome do autorizador" /></div>
              <Button onClick={() => createMutation.mutate()} disabled={!form.asset_id || !form.to_school_id || createMutation.isPending} className="w-full">
                {createMutation.isPending ? "Registrando..." : "Registrar Transferência"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : (transfers ?? []).length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">
          <ArrowLeftRight className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p>Nenhuma transferência registrada</p>
        </CardContent></Card>
      ) : (
        <Card><CardContent className="p-0"><div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Bem</TableHead><TableHead>Data</TableHead><TableHead>Motivo</TableHead>
              <TableHead>Autorizado por</TableHead><TableHead>Status</TableHead><TableHead>Ações</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {(transfers ?? []).map((t: any) => {
                const st = STATUS_MAP[t.status ?? "pendente"] ?? STATUS_MAP.pendente;
                return (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.school_assets?.asset_number} — {t.school_assets?.name}</TableCell>
                    <TableCell>{new Date(t.transfer_date).toLocaleDateString("pt-BR")}</TableCell>
                    <TableCell className="max-w-[200px] truncate">{t.reason || "—"}</TableCell>
                    <TableCell>{t.authorized_by || "—"}</TableCell>
                    <TableCell><Badge variant={st.variant}>{st.label}</Badge></TableCell>
                    <TableCell>
                      <Select value={t.status ?? "pendente"} onValueChange={(v) => updateStatus.mutate({ id: t.id, status: v })}>
                        <SelectTrigger className="h-8 w-[130px]"><SelectValue /></SelectTrigger>
                        <SelectContent>{Object.entries(STATUS_MAP).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent>
                      </Select>
                    </TableCell>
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
