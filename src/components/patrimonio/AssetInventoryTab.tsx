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
import { Plus, Search, Package, Download, FileText } from "lucide-react";
import { AssetQRDialog, BatchQRButton } from "./AssetQRCode";
import { toast } from "sonner";
import { exportToCsv } from "@/lib/exportCsv";
import jsPDF from "jspdf";

const CATEGORY_LABELS: Record<string, string> = {
  moveis: "Móveis", eletronicos: "Eletrônicos", veiculos: "Veículos",
  equipamentos: "Equipamentos", informatica: "Informática", esportivo: "Esportivo",
  cozinha: "Cozinha", didatico: "Didático", outros: "Outros",
};

const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  em_uso: { label: "Em Uso", variant: "default" },
  disponivel: { label: "Disponível", variant: "secondary" },
  manutencao: { label: "Manutenção", variant: "outline" },
  baixado: { label: "Baixado", variant: "destructive" },
  cedido: { label: "Cedido", variant: "outline" },
};

const CONDITION_LABELS: Record<string, string> = {
  otimo: "Ótimo", bom: "Bom", regular: "Regular", ruim: "Ruim", inservivel: "Inservível",
};

function generateTermoPDF(asset: any) {
  const doc = new jsPDF();
  const now = new Date();

  doc.setFontSize(14);
  doc.text("TERMO DE RESPONSABILIDADE", 105, 20, { align: "center" });
  doc.text("PATRIMÔNIO ESCOLAR", 105, 28, { align: "center" });

  doc.setFontSize(10);
  doc.text(`Data: ${now.toLocaleDateString("pt-BR")}`, 150, 40);

  doc.setFontSize(11);
  let y = 55;
  const addLine = (label: string, value: string) => {
    doc.setFont("helvetica", "bold");
    doc.text(`${label}:`, 20, y);
    doc.setFont("helvetica", "normal");
    doc.text(value || "---", 80, y);
    y += 8;
  };

  addLine("N. Patrimonio", asset.asset_number);
  addLine("Nome do Bem", asset.name);
  addLine("Categoria", CATEGORY_LABELS[asset.category] || asset.category);
  addLine("Marca/Modelo", `${asset.brand || ""} ${asset.model || ""}`.trim() || "---");
  addLine("N. Serie", asset.serial_number || "---");
  addLine("Valor Atual", Number(asset.current_value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));
  addLine("Estado", CONDITION_LABELS[asset.condition] || asset.condition);
  addLine("Localizacao", asset.location || "---");
  addLine("Responsavel", asset.responsible_name || "---");

  y += 15;
  doc.text("Declaro que recebi o bem acima descrito, comprometendo-me a", 20, y);
  y += 6;
  doc.text("zelar por sua conservacao e uso adequado.", 20, y);

  y += 30;
  doc.line(30, y, 90, y);
  doc.line(120, y, 180, y);
  y += 5;
  doc.setFontSize(9);
  doc.text("Responsavel pelo bem", 60, y, { align: "center" });
  doc.text("Diretor(a) da Unidade", 150, y, { align: "center" });

  doc.setFontSize(8);
  doc.text("Documento gerado pelo SigEscolar - Confidencial", 105, 285, { align: "center" });

  doc.save(`Termo_Responsabilidade_${asset.asset_number}.pdf`);
  toast.success("Termo de Responsabilidade gerado!");
}

export function AssetInventoryTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const profileSchoolId = (profile as any)?.school_id;
  const isAdmin = profile?.role === "desenvolvedor" || profile?.role === "secretaria_educacao";

  // Fetch first school as fallback for admin roles without school_id
  const { data: fallbackSchool } = useQuery({
    queryKey: ["first-school-fallback"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id").limit(1).single();
      return data?.id || null;
    },
    enabled: isAdmin && !profileSchoolId,
  });

  const schoolId = profileSchoolId || fallbackSchool;

  const [form, setForm] = useState({
    asset_number: "", name: "", description: "", category: "moveis",
    acquisition_date: "", acquisition_value: "", useful_life_years: "10",
    depreciation_rate: "10", location: "", responsible_name: "",
    brand: "", model: "", serial_number: "", invoice_number: "", condition: "bom", notes: "",
  });

  const { data: assets, isLoading } = useQuery({
    queryKey: ["school_assets", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("school_assets")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!schoolId) throw new Error("Escola não definida. Verifique se há escolas cadastradas no sistema.");
      const acqValue = Number(form.acquisition_value) || 0;
      const { error } = await supabase.from("school_assets").insert({
        school_id: schoolId,
        created_by: profile?.id,
        asset_number: form.asset_number,
        name: form.name,
        description: form.description || null,
        category: form.category,
        acquisition_date: form.acquisition_date || null,
        acquisition_value: acqValue,
        current_value: acqValue,
        useful_life_years: Number(form.useful_life_years) || 10,
        depreciation_rate: Number(form.depreciation_rate) || 10,
        location: form.location || null,
        responsible_name: form.responsible_name || null,
        brand: form.brand || null,
        model: form.model || null,
        serial_number: form.serial_number || null,
        invoice_number: form.invoice_number || null,
        condition: form.condition,
        notes: form.notes || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Bem cadastrado com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["school_assets"] });
      setOpen(false);
      setForm({ asset_number: "", name: "", description: "", category: "moveis", acquisition_date: "", acquisition_value: "", useful_life_years: "10", depreciation_rate: "10", location: "", responsible_name: "", brand: "", model: "", serial_number: "", invoice_number: "", condition: "bom", notes: "" });
    },
    onError: (err: any) => toast.error(err?.message || "Erro ao cadastrar bem"),
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, condition }: { id: string; status?: string; condition?: string }) => {
      const updates: Record<string, string> = {};
      if (status) updates.status = status;
      if (condition) updates.condition = condition;
      const { error } = await supabase.from("school_assets").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Bem atualizado!");
      queryClient.invalidateQueries({ queryKey: ["school_assets"] });
    },
    onError: () => toast.error("Erro ao atualizar bem"),
  });

  const filtered = (assets ?? []).filter((a) => {
    const matchSearch = a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.asset_number.toLowerCase().includes(search.toLowerCase());
    const matchCategory = filterCategory === "all" || a.category === filterCategory;
    const matchStatus = filterStatus === "all" || a.status === filterStatus;
    return matchSearch && matchCategory && matchStatus;
  });

  const totalValue = (assets ?? []).reduce((s, a) => s + Number(a.current_value || 0), 0);
  const formatCurrency = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const handleExportCsv = () => {
    exportToCsv("patrimonio_inventario.csv",
      ["Nº Patrimônio", "Nome", "Categoria", "Valor Atual", "Estado", "Local", "Status", "Responsável"],
      filtered.map(a => [
        a.asset_number, a.name, CATEGORY_LABELS[a.category] || a.category,
        Number(a.current_value).toFixed(2), CONDITION_LABELS[a.condition ?? "bom"] || a.condition,
        a.location || "", (STATUS_MAP[a.status ?? "em_uso"])?.label || a.status, a.responsible_name || "",
      ])
    );
    toast.success("CSV exportado!");
  };

  return (
    <div className="space-y-4 mt-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{(assets ?? []).length}</p><p className="text-sm text-muted-foreground">Bens cadastrados</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{formatCurrency(totalValue)}</p><p className="text-sm text-muted-foreground">Valor total patrimônio</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{(assets ?? []).filter(a => a.status === "em_uso").length}</p><p className="text-sm text-muted-foreground">Bens em uso</p></CardContent></Card>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar bens..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Categoria" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {Object.entries(STATUS_MAP).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button variant="outline" className="gap-2" onClick={handleExportCsv}><Download className="h-4 w-4" />CSV</Button>
        <BatchQRButton assets={filtered} />
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" />Novo Bem</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Cadastrar Bem Patrimonial</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Nº Patrimônio *</Label><Input value={form.asset_number} onChange={(e) => setForm({ ...form, asset_number: e.target.value })} placeholder="Ex: PAT-2026/001" /></div>
                <div><Label>Categoria</Label>
                  <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(CATEGORY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label>Nome do Bem *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Projetor Multimídia Epson" /></div>
              <div><Label>Descrição</Label><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="grid grid-cols-3 gap-4">
                <div><Label>Marca</Label><Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></div>
                <div><Label>Modelo</Label><Input value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} /></div>
                <div><Label>Nº Série</Label><Input value={form.serial_number} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div><Label>Data Aquisição</Label><Input type="date" value={form.acquisition_date} onChange={(e) => setForm({ ...form, acquisition_date: e.target.value })} /></div>
                <div><Label>Valor (R$)</Label><Input type="number" step="0.01" value={form.acquisition_value} onChange={(e) => setForm({ ...form, acquisition_value: e.target.value })} /></div>
                <div><Label>Nº Nota Fiscal</Label><Input value={form.invoice_number} onChange={(e) => setForm({ ...form, invoice_number: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div><Label>Vida Útil (anos)</Label><Input type="number" value={form.useful_life_years} onChange={(e) => setForm({ ...form, useful_life_years: e.target.value })} /></div>
                <div><Label>Depreciação (%/ano)</Label><Input type="number" step="0.1" value={form.depreciation_rate} onChange={(e) => setForm({ ...form, depreciation_rate: e.target.value })} /></div>
                <div><Label>Estado</Label>
                  <Select value={form.condition} onValueChange={(v) => setForm({ ...form, condition: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(CONDITION_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Localização</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Ex: Sala 5, Bloco B" /></div>
                <div><Label>Responsável</Label><Input value={form.responsible_name} onChange={(e) => setForm({ ...form, responsible_name: e.target.value })} /></div>
              </div>
              <div><Label>Observações</Label><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
              <Button onClick={() => createMutation.mutate()} disabled={!form.asset_number || !form.name || createMutation.isPending} className="w-full">
                {createMutation.isPending ? "Salvando..." : "Cadastrar Bem"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">
          <Package className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p>Nenhum bem patrimonial encontrado</p>
          <p className="text-sm mt-1">Cadastre o primeiro bem usando o botão acima</p>
        </CardContent></Card>
      ) : (
        <Card><CardContent className="p-0"><div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Nº Patrimônio</TableHead><TableHead>Nome</TableHead><TableHead>Categoria</TableHead>
              <TableHead>Valor Atual</TableHead><TableHead>Estado</TableHead><TableHead>Local</TableHead><TableHead>Status</TableHead><TableHead>Ações</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {filtered.map((a) => {
                const st = STATUS_MAP[a.status ?? "em_uso"] ?? STATUS_MAP.em_uso;
                return (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.asset_number}</TableCell>
                    <TableCell>{a.name}</TableCell>
                    <TableCell><Badge variant="outline">{CATEGORY_LABELS[a.category] || a.category}</Badge></TableCell>
                    <TableCell>{formatCurrency(Number(a.current_value))}</TableCell>
                    <TableCell>
                      <Select defaultValue={a.condition ?? "bom"} onValueChange={(v) => updateStatusMutation.mutate({ id: a.id, condition: v })}>
                        <SelectTrigger className="h-7 w-[100px] text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>{Object.entries(CONDITION_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>{a.location || "—"}</TableCell>
                    <TableCell><Badge variant={st.variant}>{st.label}</Badge></TableCell>
                    <TableCell className="flex gap-1">
                      <AssetQRDialog asset={a} />
                      <Button variant="ghost" size="icon" className="h-8 w-8" title="Gerar Termo de Responsabilidade" onClick={() => generateTermoPDF(a)}>
                        <FileText className="h-4 w-4" />
                      </Button>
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
