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
import { Plus, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

const TYPE_LABELS: Record<string, string> = {
  vazamento: "Vazamento", acesso_indevido: "Acesso Indevido",
  perda: "Perda de Dados", uso_indevido: "Uso Indevido", outro: "Outro",
};

const SEVERITY_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  baixa: { label: "Baixa", variant: "secondary" },
  media: { label: "Média", variant: "outline" },
  alta: { label: "Alta", variant: "destructive" },
  critica: { label: "Crítica", variant: "destructive" },
};

const STATUS_LABELS: Record<string, string> = {
  aberto: "Aberto", investigando: "Investigando", mitigado: "Mitigado", fechado: "Fechado",
};

export function LgpdIncidentsTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    incident_type: "vazamento", severity: "media", description: "",
    affected_data: "", affected_count: "", mitigation_actions: "",
  });

  const { data: incidents, isLoading } = useQuery({
    queryKey: ["lgpd_incidents"],
    queryFn: async () => {
      const { data, error } = await supabase.from("lgpd_incidents").select("*").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("lgpd_incidents").insert({
        incident_type: form.incident_type,
        severity: form.severity,
        description: form.description,
        affected_data: form.affected_data || null,
        affected_count: Number(form.affected_count) || 0,
        mitigation_actions: form.mitigation_actions || null,
        created_by: profile?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Incidente registrado!");
      queryClient.invalidateQueries({ queryKey: ["lgpd_incidents"] });
      queryClient.invalidateQueries({ queryKey: ["lgpd_incidents_open"] });
      setOpen(false);
      setForm({ incident_type: "vazamento", severity: "media", description: "", affected_data: "", affected_count: "", mitigation_actions: "" });
    },
    onError: () => toast.error("Erro ao registrar incidente"),
  });

  const openCount = (incidents ?? []).filter(i => i.status === "aberto").length;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{(incidents ?? []).length}</p><p className="text-sm text-muted-foreground">Total de incidentes</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold text-destructive">{openCount}</p><p className="text-sm text-muted-foreground">Abertos</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{(incidents ?? []).filter(i => i.reported_to_anpd).length}</p><p className="text-sm text-muted-foreground">Reportados à ANPD</p></CardContent></Card>
      </div>

      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive" className="gap-2"><Plus className="h-4 w-4" />Registrar Incidente</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Registrar Incidente de Segurança</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Tipo *</Label>
                  <Select value={form.incident_type} onValueChange={(v) => setForm({ ...form, incident_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Severidade *</Label>
                  <Select value={form.severity} onValueChange={(v) => setForm({ ...form, severity: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(SEVERITY_MAP).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label>Descrição *</Label><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Descreva o incidente..." /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Dados Afetados</Label><Input value={form.affected_data} onChange={(e) => setForm({ ...form, affected_data: e.target.value })} placeholder="Ex: CPF, nome, email" /></div>
                <div><Label>Nº Titulares Afetados</Label><Input type="number" value={form.affected_count} onChange={(e) => setForm({ ...form, affected_count: e.target.value })} /></div>
              </div>
              <div><Label>Ações de Mitigação</Label><Textarea rows={2} value={form.mitigation_actions} onChange={(e) => setForm({ ...form, mitigation_actions: e.target.value })} /></div>
              <Button variant="destructive" onClick={() => createMutation.mutate()} disabled={!form.description || createMutation.isPending} className="w-full">
                {createMutation.isPending ? "Salvando..." : "Registrar Incidente"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? <Skeleton className="h-64 w-full rounded-lg" /> : (incidents ?? []).length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">
          <ShieldAlert className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p>Nenhum incidente registrado</p>
          <p className="text-sm mt-1">Registre incidentes de segurança conforme Art. 48 LGPD</p>
        </CardContent></Card>
      ) : (
        <Card><CardContent className="p-0"><div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Tipo</TableHead><TableHead>Severidade</TableHead><TableHead>Descrição</TableHead>
              <TableHead>Afetados</TableHead><TableHead>ANPD</TableHead><TableHead>Status</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {(incidents ?? []).map(i => {
                const sev = SEVERITY_MAP[i.severity] ?? SEVERITY_MAP.media;
                return (
                  <TableRow key={i.id}>
                    <TableCell><Badge variant="outline">{TYPE_LABELS[i.incident_type] || i.incident_type}</Badge></TableCell>
                    <TableCell><Badge variant={sev.variant}>{sev.label}</Badge></TableCell>
                    <TableCell className="max-w-[250px] truncate">{i.description}</TableCell>
                    <TableCell>{i.affected_count || 0}</TableCell>
                    <TableCell>{i.reported_to_anpd ? <Badge>Sim</Badge> : <span className="text-muted-foreground">Não</span>}</TableCell>
                    <TableCell><Badge variant={i.status === "aberto" ? "destructive" : "secondary"}>{STATUS_LABELS[i.status ?? "aberto"] || i.status}</Badge></TableCell>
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
