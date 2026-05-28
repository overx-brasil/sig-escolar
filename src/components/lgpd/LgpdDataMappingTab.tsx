import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Database, Download } from "lucide-react";
import { toast } from "sonner";
import { exportToCsv } from "@/lib/exportCsv";

const CATEGORY_LABELS: Record<string, string> = {
  identificacao: "Identificação", contato: "Contato", academico: "Acadêmico",
  saude: "Saúde", financeiro: "Financeiro", biometrico: "Biométrico",
  judicial: "Judicial", socioeducativo: "Socioeducativo",
};

const SUBJECTS_LABELS: Record<string, string> = {
  alunos: "Alunos", professores: "Professores", responsaveis: "Responsáveis",
  funcionarios: "Funcionários", fornecedores: "Fornecedores",
};

const BASIS_LABELS: Record<string, string> = {
  obrigacao_legal: "Obrigação Legal (Art.7°,II)", politica_publica: "Política Pública (Art.7°,III)",
  consentimento: "Consentimento (Art.7°,I)", interesse_legitimo: "Interesse Legítimo (Art.7°,IX)",
  tutela_saude: "Tutela da Saúde (Art.7°,VIII)", protecao_vida: "Proteção da Vida (Art.7°,VII)",
};

export function LgpdDataMappingTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [filterCategory, setFilterCategory] = useState("all");

  const [form, setForm] = useState({
    table_name: "", column_name: "", data_category: "identificacao",
    is_sensitive: false, data_subjects: "alunos", legal_basis: "obrigacao_legal",
    purpose: "", retention_period: "", shared_with: "", protection_measures: "",
  });

  const { data: mappings, isLoading } = useQuery({
    queryKey: ["lgpd_data_mapping"],
    queryFn: async () => {
      const { data, error } = await supabase.from("lgpd_data_mapping").select("*").order("table_name").order("column_name");
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("lgpd_data_mapping").insert({
        table_name: form.table_name,
        column_name: form.column_name,
        data_category: form.data_category,
        is_sensitive: form.is_sensitive,
        data_subjects: form.data_subjects,
        legal_basis: form.legal_basis,
        purpose: form.purpose || null,
        retention_period: form.retention_period || null,
        shared_with: form.shared_with || null,
        protection_measures: form.protection_measures || null,
        created_by: profile?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Campo mapeado!");
      queryClient.invalidateQueries({ queryKey: ["lgpd_data_mapping"] });
      queryClient.invalidateQueries({ queryKey: ["lgpd_mapping_count"] });
      setOpen(false);
      setForm({ table_name: "", column_name: "", data_category: "identificacao", is_sensitive: false, data_subjects: "alunos", legal_basis: "obrigacao_legal", purpose: "", retention_period: "", shared_with: "", protection_measures: "" });
    },
    onError: (e: any) => toast.error(e.message?.includes("duplicate") ? "Esse campo já foi mapeado" : "Erro ao mapear campo"),
  });

  const filtered = (mappings ?? []).filter(m => filterCategory === "all" || m.data_category === filterCategory);
  const sensitiveCount = (mappings ?? []).filter(m => m.is_sensitive).length;

  const handleExport = () => {
    exportToCsv("lgpd_mapeamento_dados.csv",
      ["Tabela", "Coluna", "Categoria", "Sensível", "Titulares", "Base Legal", "Finalidade", "Retenção"],
      filtered.map(m => [
        m.table_name, m.column_name, CATEGORY_LABELS[m.data_category] || m.data_category,
        m.is_sensitive ? "Sim" : "Não", SUBJECTS_LABELS[m.data_subjects] || m.data_subjects,
        BASIS_LABELS[m.legal_basis] || m.legal_basis, m.purpose || "", m.retention_period || "",
      ])
    );
    toast.success("CSV exportado!");
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{(mappings ?? []).length}</p><p className="text-sm text-muted-foreground">Campos mapeados</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{sensitiveCount}</p><p className="text-sm text-muted-foreground">Dados sensíveis</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{new Set((mappings ?? []).map(m => m.table_name)).size}</p><p className="text-sm text-muted-foreground">Tabelas inventariadas</p></CardContent></Card>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Categoria" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex-1" />
        <Button variant="outline" className="gap-2" onClick={handleExport}><Download className="h-4 w-4" />CSV</Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" />Mapear Campo</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Mapear Dado Pessoal</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Tabela *</Label><Input value={form.table_name} onChange={(e) => setForm({ ...form, table_name: e.target.value })} placeholder="Ex: students" /></div>
                <div><Label>Coluna *</Label><Input value={form.column_name} onChange={(e) => setForm({ ...form, column_name: e.target.value })} placeholder="Ex: cpf" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Categoria</Label>
                  <Select value={form.data_category} onValueChange={(v) => setForm({ ...form, data_category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(CATEGORY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Titulares</Label>
                  <Select value={form.data_subjects} onValueChange={(v) => setForm({ ...form, data_subjects: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(SUBJECTS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Switch checked={form.is_sensitive} onCheckedChange={(v) => setForm({ ...form, is_sensitive: v })} />
                <Label>Dado Sensível (Art. 11 LGPD)</Label>
              </div>
              <div><Label>Base Legal</Label>
                <Select value={form.legal_basis} onValueChange={(v) => setForm({ ...form, legal_basis: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(BASIS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Finalidade</Label><Input value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} placeholder="Ex: Cumprimento Educacenso" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Período de Retenção</Label><Input value={form.retention_period} onChange={(e) => setForm({ ...form, retention_period: e.target.value })} placeholder="Ex: 5 anos após saída" /></div>
                <div><Label>Compartilhado com</Label><Input value={form.shared_with} onChange={(e) => setForm({ ...form, shared_with: e.target.value })} placeholder="Ex: MEC, Conselho Tutelar" /></div>
              </div>
              <div><Label>Medidas de Proteção</Label><Input value={form.protection_measures} onChange={(e) => setForm({ ...form, protection_measures: e.target.value })} placeholder="Ex: RLS, criptografia, audit log" /></div>
              <Button onClick={() => createMutation.mutate()} disabled={!form.table_name || !form.column_name || createMutation.isPending} className="w-full">
                {createMutation.isPending ? "Salvando..." : "Registrar Mapeamento"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? <Skeleton className="h-64 w-full rounded-lg" /> : filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">
          <Database className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p>Nenhum dado pessoal mapeado</p>
          <p className="text-sm mt-1">Mapeie os campos que contêm dados pessoais para o RIPD</p>
        </CardContent></Card>
      ) : (
        <Card><CardContent className="p-0"><div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Tabela</TableHead><TableHead>Coluna</TableHead><TableHead>Categoria</TableHead>
              <TableHead>Sensível</TableHead><TableHead>Titulares</TableHead><TableHead>Base Legal</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {filtered.map(m => (
                <TableRow key={m.id}>
                  <TableCell className="font-mono text-sm">{m.table_name}</TableCell>
                  <TableCell className="font-mono text-sm">{m.column_name}</TableCell>
                  <TableCell><Badge variant="outline">{CATEGORY_LABELS[m.data_category] || m.data_category}</Badge></TableCell>
                  <TableCell>{m.is_sensitive ? <Badge variant="destructive">Sim</Badge> : <span className="text-muted-foreground">Não</span>}</TableCell>
                  <TableCell>{SUBJECTS_LABELS[m.data_subjects] || m.data_subjects}</TableCell>
                  <TableCell className="text-xs">{BASIS_LABELS[m.legal_basis] || m.legal_basis}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div></CardContent></Card>
      )}
    </div>
  );
}
