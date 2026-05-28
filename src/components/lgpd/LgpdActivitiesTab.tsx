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
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, FileText } from "lucide-react";
import { toast } from "sonner";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const RISK_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  baixo: { label: "Baixo", variant: "secondary" },
  medio: { label: "Médio", variant: "outline" },
  alto: { label: "Alto", variant: "destructive" },
};

export function LgpdActivitiesTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    activity_name: "", description: "", data_category: "identificacao",
    data_subjects: "alunos", legal_basis: "obrigacao_legal", purpose: "",
    retention_period: "", shared_with: "", international_transfer: false,
    risk_level: "baixo", safeguards: "",
  });

  const { data: activities, isLoading } = useQuery({
    queryKey: ["lgpd_activities"],
    queryFn: async () => {
      const { data, error } = await supabase.from("lgpd_processing_activities").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("lgpd_processing_activities").insert({
        ...form,
        created_by: profile?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Atividade registrada!");
      queryClient.invalidateQueries({ queryKey: ["lgpd_activities"] });
      queryClient.invalidateQueries({ queryKey: ["lgpd_activities_count"] });
      setOpen(false);
      setForm({ activity_name: "", description: "", data_category: "identificacao", data_subjects: "alunos", legal_basis: "obrigacao_legal", purpose: "", retention_period: "", shared_with: "", international_transfer: false, risk_level: "baixo", safeguards: "" });
    },
    onError: () => toast.error("Erro ao registrar atividade"),
  });

  const generateRIPD = () => {
    if (!activities?.length) { toast.error("Registre atividades antes de gerar o RIPD"); return; }

    const doc = new jsPDF();
    const now = new Date();

    doc.setFontSize(16);
    doc.text("RIPD - Relatorio de Impacto a", 105, 20, { align: "center" });
    doc.text("Protecao de Dados Pessoais", 105, 28, { align: "center" });

    doc.setFontSize(10);
    doc.text("Lei 13.709/2018 - Art. 38", 105, 36, { align: "center" });
    doc.text(`Gerado em: ${now.toLocaleDateString("pt-BR")}`, 105, 44, { align: "center" });

    doc.setFontSize(11);
    doc.text("1. IDENTIFICACAO DO CONTROLADOR", 14, 58);
    doc.setFontSize(9);
    doc.text("Controlador: Secretaria Municipal de Educacao", 14, 66);
    doc.text("Encarregado (DPO): dpo@edugestao.com", 14, 72);

    doc.setFontSize(11);
    doc.text("2. ATIVIDADES DE TRATAMENTO", 14, 86);

    autoTable(doc, {
      startY: 92,
      head: [["Atividade", "Finalidade", "Titulares", "Base Legal", "Risco", "Salvaguardas"]],
      body: activities.map(a => [
        a.activity_name, a.purpose || "---",
        a.data_subjects, a.legal_basis,
        RISK_MAP[a.risk_level]?.label || a.risk_level,
        a.safeguards || "---",
      ]),
      styles: { fontSize: 7, cellPadding: 2 },
      headStyles: { fillColor: [27, 79, 114] },
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 160;

    doc.setFontSize(11);
    doc.text("3. MEDIDAS DE SEGURANCA", 14, finalY + 14);
    doc.setFontSize(9);
    const measures = [
      "- Criptografia em transito (TLS/SSL)",
      "- Controle de acesso por perfil (Row Level Security)",
      "- Registro de auditoria de todas as operacoes",
      "- Autenticacao com bloqueio apos tentativas excessivas",
      "- Backup automatico com retencao configuravel",
      "- Anonimizacao irreversivel sob solicitacao",
    ];
    measures.forEach((m, i) => doc.text(m, 14, finalY + 22 + i * 6));

    doc.setFontSize(8);
    doc.text("Documento gerado pelo SigEscolar - Confidencial - LGPD", 105, 285, { align: "center" });

    doc.save(`RIPD_SigEscolar_${now.toISOString().slice(0, 10)}.pdf`);
    toast.success("RIPD gerado com sucesso!");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1" />
        <Button variant="outline" className="gap-2" onClick={generateRIPD}>
          <FileText className="h-4 w-4" />Gerar RIPD (PDF)
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" />Nova Atividade</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Registrar Atividade de Tratamento</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Nome da Atividade *</Label><Input value={form.activity_name} onChange={(e) => setForm({ ...form, activity_name: e.target.value })} placeholder="Ex: Matrícula escolar" /></div>
              <div><Label>Descrição</Label><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div><Label>Finalidade *</Label><Input value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} placeholder="Ex: Registro acadêmico obrigatório" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Titulares</Label>
                  <Select value={form.data_subjects} onValueChange={(v) => setForm({ ...form, data_subjects: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="alunos">Alunos</SelectItem>
                      <SelectItem value="professores">Professores</SelectItem>
                      <SelectItem value="responsaveis">Responsáveis</SelectItem>
                      <SelectItem value="funcionarios">Funcionários</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Nível de Risco</Label>
                  <Select value={form.risk_level} onValueChange={(v) => setForm({ ...form, risk_level: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(RISK_MAP).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Retenção</Label><Input value={form.retention_period} onChange={(e) => setForm({ ...form, retention_period: e.target.value })} placeholder="Ex: 5 anos" /></div>
                <div><Label>Compartilhado com</Label><Input value={form.shared_with} onChange={(e) => setForm({ ...form, shared_with: e.target.value })} /></div>
              </div>
              <div><Label>Salvaguardas</Label><Input value={form.safeguards} onChange={(e) => setForm({ ...form, safeguards: e.target.value })} placeholder="Ex: RLS, criptografia, audit log" /></div>
              <div className="flex items-center gap-3">
                <Switch checked={form.international_transfer} onCheckedChange={(v) => setForm({ ...form, international_transfer: v })} />
                <Label>Transferência Internacional</Label>
              </div>
              <Button onClick={() => createMutation.mutate()} disabled={!form.activity_name || !form.purpose || createMutation.isPending} className="w-full">
                {createMutation.isPending ? "Salvando..." : "Registrar Atividade"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? <Skeleton className="h-64 w-full rounded-lg" /> : (activities ?? []).length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">
          <FileText className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p>Nenhuma atividade de tratamento registrada</p>
          <p className="text-sm mt-1">Registre as atividades conforme Art. 37 da LGPD para gerar o RIPD</p>
        </CardContent></Card>
      ) : (
        <Card><CardContent className="p-0"><div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Atividade</TableHead><TableHead>Finalidade</TableHead><TableHead>Titulares</TableHead>
              <TableHead>Risco</TableHead><TableHead>Retenção</TableHead><TableHead>Status</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {(activities ?? []).map(a => {
                const risk = RISK_MAP[a.risk_level] ?? RISK_MAP.baixo;
                return (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.activity_name}</TableCell>
                    <TableCell className="max-w-[200px] truncate">{a.purpose}</TableCell>
                    <TableCell>{a.data_subjects}</TableCell>
                    <TableCell><Badge variant={risk.variant}>{risk.label}</Badge></TableCell>
                    <TableCell>{a.retention_period || "—"}</TableCell>
                    <TableCell><Badge variant={a.status === "ativo" ? "default" : "secondary"}>{a.status}</Badge></TableCell>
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
