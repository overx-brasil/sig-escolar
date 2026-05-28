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
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

const DISPOSAL_LABELS: Record<string, string> = {
  inservivel: "Inservível", doacao: "Doação", furto: "Furto",
  perda: "Perda", outro: "Outro",
};

export function AssetDisposalTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    asset_id: "", disposal_type: "inservivel", reason: "",
    authorization_document: "", authorized_by: "", disposal_date: new Date().toISOString().slice(0, 10),
  });

  const { data: assets } = useQuery({
    queryKey: ["school_assets_active"],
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
    queryKey: ["asset_disposals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("asset_disposals")
        .select("*, school_assets(name, asset_number)")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      // Insert disposal record
      const { error: dErr } = await supabase.from("asset_disposals").insert({
        asset_id: form.asset_id,
        disposal_type: form.disposal_type,
        reason: form.reason || null,
        authorization_document: form.authorization_document || null,
        authorized_by: form.authorized_by || null,
        disposal_date: form.disposal_date,
        created_by: profile?.id,
      });
      if (dErr) throw dErr;

      // Update asset status to "baixado"
      const { error: uErr } = await supabase
        .from("school_assets")
        .update({ status: "baixado" })
        .eq("id", form.asset_id);
      if (uErr) throw uErr;
    },
    onSuccess: () => {
      toast.success("Baixa patrimonial registrada!");
      queryClient.invalidateQueries({ queryKey: ["asset_disposals"] });
      queryClient.invalidateQueries({ queryKey: ["school_assets"] });
      queryClient.invalidateQueries({ queryKey: ["school_assets_active"] });
      queryClient.invalidateQueries({ queryKey: ["school_assets_list"] });
      setOpen(false);
      setForm({ asset_id: "", disposal_type: "inservivel", reason: "", authorization_document: "", authorized_by: "", disposal_date: new Date().toISOString().slice(0, 10) });
    },
    onError: () => toast.error("Erro ao registrar baixa"),
  });

  return (
    <div className="space-y-4 mt-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{(records ?? []).length}</p><p className="text-sm text-muted-foreground">Total de baixas</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{(records ?? []).filter(r => r.disposal_type === "furto").length}</p><p className="text-sm text-muted-foreground">Furtos registrados</p></CardContent></Card>
      </div>

      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive" className="gap-2"><Plus className="h-4 w-4" />Registrar Baixa</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Baixa Patrimonial</DialogTitle></DialogHeader>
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
                  <Label>Motivo *</Label>
                  <Select value={form.disposal_type} onValueChange={(v) => setForm({ ...form, disposal_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(DISPOSAL_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Data da Baixa</Label><Input type="date" value={form.disposal_date} onChange={(e) => setForm({ ...form, disposal_date: e.target.value })} /></div>
              </div>
              <div><Label>Justificativa</Label><Textarea rows={2} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
              <div><Label>Documento Autorizador</Label><Input value={form.authorization_document} onChange={(e) => setForm({ ...form, authorization_document: e.target.value })} placeholder="Ex: Portaria nº 123/2026" /></div>
              <div><Label>Autorizado por</Label><Input value={form.authorized_by} onChange={(e) => setForm({ ...form, authorized_by: e.target.value })} /></div>
              <Button variant="destructive" onClick={() => createMutation.mutate()} disabled={!form.asset_id || createMutation.isPending} className="w-full">
                {createMutation.isPending ? "Processando..." : "Confirmar Baixa"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : (records ?? []).length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">
          <Trash2 className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p>Nenhuma baixa registrada</p>
        </CardContent></Card>
      ) : (
        <Card><CardContent className="p-0"><div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Bem</TableHead><TableHead>Motivo</TableHead><TableHead>Data</TableHead>
              <TableHead>Documento</TableHead><TableHead>Autorizado por</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {(records ?? []).map((r) => {
                const asset = r.school_assets as any;
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{asset?.asset_number} — {asset?.name}</TableCell>
                    <TableCell><Badge variant="destructive">{DISPOSAL_LABELS[r.disposal_type] || r.disposal_type}</Badge></TableCell>
                    <TableCell>{r.disposal_date ? new Date(r.disposal_date + "T12:00:00").toLocaleDateString("pt-BR") : "—"}</TableCell>
                    <TableCell>{r.authorization_document || "—"}</TableCell>
                    <TableCell>{r.authorized_by || "—"}</TableCell>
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
