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
import { Plus, ScrollText, Eye } from "lucide-react";
import { toast } from "sonner";
import { BiddingTimelineSheet } from "./BiddingTimelineSheet";

const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  em_elaboracao: { label: "Em Elaboração", variant: "outline" },
  publicado: { label: "Publicado", variant: "secondary" },
  em_andamento: { label: "Em Andamento", variant: "default" },
  homologado: { label: "Homologado", variant: "default" },
  deserto: { label: "Deserto", variant: "destructive" },
  fracassado: { label: "Fracassado", variant: "destructive" },
  cancelado: { label: "Cancelado", variant: "destructive" },
};

const MODALITY_LABELS: Record<string, string> = {
  pregao_eletronico: "Pregão Eletrônico",
  pregao_presencial: "Pregão Presencial",
  concorrencia: "Concorrência",
  tomada_precos: "Tomada de Preços",
  dispensa: "Dispensa",
  inexigibilidade: "Inexigibilidade",
};

export function BiddingProcessesTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [selectedProcess, setSelectedProcess] = useState<any>(null);
  const schoolId = (profile as any)?.school_id;

  const [form, setForm] = useState({
    process_number: "",
    modality: "pregao_eletronico",
    object: "",
    estimated_value: "",
    opening_date: "",
    notes: "",
  });

  const { data: processes, isLoading } = useQuery({
    queryKey: ["bidding_processes", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bidding_processes")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("bidding_processes").insert({
        school_id: schoolId || null,
        created_by: profile?.id,
        process_number: form.process_number,
        modality: form.modality,
        object: form.object,
        estimated_value: Number(form.estimated_value) || 0,
        opening_date: form.opening_date || null,
        notes: form.notes || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Processo licitatório criado!");
      queryClient.invalidateQueries({ queryKey: ["bidding_processes"] });
      setOpen(false);
      setForm({ process_number: "", modality: "pregao_eletronico", object: "", estimated_value: "", opening_date: "", notes: "" });
    },
    onError: () => toast.error("Erro ao criar processo"),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("bidding_processes").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bidding_processes"] });
      toast.success("Status atualizado!");
    },
  });

  const formatCurrency = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <div className="space-y-4 mt-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" />Novo Processo</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Novo Processo Licitatório</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Nº do Processo *</Label>
                  <Input value={form.process_number} onChange={(e) => setForm({ ...form, process_number: e.target.value })} placeholder="Ex: PE-2026/001" />
                </div>
                <div>
                  <Label>Modalidade *</Label>
                  <Select value={form.modality} onValueChange={(v) => setForm({ ...form, modality: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pregao_eletronico">Pregão Eletrônico</SelectItem>
                      <SelectItem value="pregao_presencial">Pregão Presencial</SelectItem>
                      <SelectItem value="concorrencia">Concorrência</SelectItem>
                      <SelectItem value="tomada_precos">Tomada de Preços</SelectItem>
                      <SelectItem value="dispensa">Dispensa</SelectItem>
                      <SelectItem value="inexigibilidade">Inexigibilidade</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Objeto *</Label>
                <Textarea rows={2} value={form.object} onChange={(e) => setForm({ ...form, object: e.target.value })} placeholder="Descrição do objeto" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Valor Estimado (R$)</Label>
                  <Input type="number" step="0.01" value={form.estimated_value} onChange={(e) => setForm({ ...form, estimated_value: e.target.value })} />
                </div>
                <div>
                  <Label>Data de Abertura</Label>
                  <Input type="date" value={form.opening_date} onChange={(e) => setForm({ ...form, opening_date: e.target.value })} />
                </div>
              </div>
              <div>
                <Label>Observações</Label>
                <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <Button
                onClick={() => createMutation.mutate()}
                disabled={!form.process_number || !form.object || createMutation.isPending}
                className="w-full"
              >
                {createMutation.isPending ? "Criando..." : "Criar Processo"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : (processes ?? []).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <ScrollText className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>Nenhum processo licitatório cadastrado</p>
            <p className="text-sm mt-1">Crie seu primeiro processo conforme a Lei 14.133/2021</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nº Processo</TableHead>
                    <TableHead>Modalidade</TableHead>
                    <TableHead>Objeto</TableHead>
                    <TableHead>Valor Est.</TableHead>
                    <TableHead>Abertura</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(processes ?? []).map((p) => {
                    const s = STATUS_MAP[p.status ?? "em_elaboracao"] ?? STATUS_MAP.em_elaboracao;
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">{p.process_number}</TableCell>
                        <TableCell>{MODALITY_LABELS[p.modality] || p.modality}</TableCell>
                        <TableCell className="max-w-[200px] truncate">{p.object}</TableCell>
                        <TableCell>{formatCurrency(Number(p.estimated_value))}</TableCell>
                        <TableCell>{p.opening_date ? new Date(p.opening_date).toLocaleDateString("pt-BR") : "—"}</TableCell>
                        <TableCell><Badge variant={s.variant}>{s.label}</Badge></TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Select value={p.status ?? "em_elaboracao"} onValueChange={(v) => updateStatus.mutate({ id: p.id, status: v })}>
                              <SelectTrigger className="h-8 w-[130px]"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {Object.entries(STATUS_MAP).map(([k, v]) => (
                                  <SelectItem key={k} value={k}>{v.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelectedProcess(p)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
      <BiddingTimelineSheet
        process={selectedProcess}
        open={!!selectedProcess}
        onOpenChange={(o) => !o && setSelectedProcess(null)}
      />
    </div>
  );
}
