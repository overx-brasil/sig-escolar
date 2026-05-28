import { useState, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { compressAndValidate, formatFileSize } from "@/lib/imageCompressor";
import InvoiceScanner from "@/components/InvoiceScanner";
import { Plus, Pencil, Trash2, AlertTriangle, FileDown, FileText, Search, ChevronLeft, ChevronRight, Loader2, ShieldCheck, Paperclip, X, Camera, Zap, Sparkles, Filter, LayoutList, Calendar, DollarSign } from "lucide-react";
import { toast } from "sonner";
import { validateRequired } from "@/lib/validators";
import { logAudit } from "@/lib/auditLog";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";
import { useGovApi } from "@/hooks/useGovApi";
import { cn } from "@/lib/utils";

const STATUS_ORDER = ["Pendente", "Empenhado", "Liquidado", "Pago"] as const;
type ExpenseStatus = typeof STATUS_ORDER[number];
const NEXT_STATUS: Record<string, ExpenseStatus | null> = { Pendente: "Empenhado", Empenhado: "Liquidado", Liquidado: "Pago", Pago: null };
const ITEMS_PER_PAGE = 20;
const emptyExpenseForm = { date: "", description: "", program_id: "", amount: "", supplier: "", invoice_number: "", status: "Pendente", observations: "", supplier_cnpj: "" };
const emptyQuote = { supplier_name: "", quote_value: "" };

const uploadInvoiceFile = async (expenseId: string, file: File): Promise<string | null> => {
  const result = await compressAndValidate(file, 1200, 0.7);
  if (!result) { toast.error("Nota fiscal excede 2MB mesmo após compressão."); return null; }
  const ext = result.file.name.split(".").pop() || "pdf";
  const path = `${expenseId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("invoice-files").upload(path, result.file);
  if (error) { toast.error("Erro ao fazer upload da nota fiscal"); return null; }
  if (result.wasCompressed) toast.success(`Comprimido de ${formatFileSize(result.originalSize)} para ${formatFileSize(result.compressedSize)}`);
  return path;
};

const downloadInvoiceFile = async (path: string) => {
  const { data, error } = await supabase.storage.from("invoice-files").createSignedUrl(path, 300);
  if (error || !data?.signedUrl) { toast.error("Erro ao gerar link do arquivo"); return; }
  window.open(data.signedUrl, "_blank");
};

interface Props {
  expenses: any[];
  programs: any[];
  fmt: (v: number) => string;
  canManage: boolean;
  canDelete: boolean;
  loadingExpenses: boolean;
}

export default function FinancialExpensesTab({ expenses, programs, fmt, canManage, canDelete, loadingExpenses }: Props) {
  const queryClient = useQueryClient();
  const govCnpj = useGovApi("cnpj");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [programFilter, setProgramFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [newExpenseOpen, setNewExpenseOpen] = useState(false);
  const [editExpenseOpen, setEditExpenseOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [expenseForm, setExpenseForm] = useState(emptyExpenseForm);
  const [quotes, setQuotes] = useState([{ ...emptyQuote }, { ...emptyQuote }, { ...emptyQuote }]);
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const filteredExpenses = useMemo(() => {
    let result = expenses;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(e => e.description.toLowerCase().includes(term) || (e.supplier && e.supplier.toLowerCase().includes(term)) || (e.invoice_number && e.invoice_number.toLowerCase().includes(term)));
    }
    if (statusFilter !== "all") result = result.filter(e => e.status === statusFilter);
    if (programFilter !== "all") result = result.filter(e => e.program_id === programFilter);
    return result;
  }, [expenses, searchTerm, statusFilter, programFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredExpenses.length / ITEMS_PER_PAGE));
  const paginatedExpenses = filteredExpenses.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const createExpense = useMutation({
    mutationFn: async () => {
      if (!validateRequired({ description: expenseForm.description }, { description: "Descrição" })) throw new Error("Campos obrigatórios");
      const amount = parseFloat(expenseForm.amount) || 0;
      const filledQuotes = quotes.filter(q => q.supplier_name.trim() && q.quote_value.trim());
      if (amount > 1000 && filledQuotes.length < 3) throw new Error("Despesas acima de R$ 1.000 exigem no mínimo 3 cotações (Lei 14.133)");
      const { data: expense, error } = await supabase.from("expenses").insert({
        date: expenseForm.date, description: expenseForm.description, program_id: expenseForm.program_id || null,
        amount, supplier: expenseForm.supplier, invoice_number: expenseForm.invoice_number,
        status: expenseForm.status, observations: expenseForm.observations || null,
      }).select().single();
      if (error) throw error;
      if (filledQuotes.length > 0 && expense) {
        await supabase.from("expense_quotes").insert(filledQuotes.map(q => ({ expense_id: expense.id, supplier_name: q.supplier_name, quote_value: parseFloat(q.quote_value) || 0 })));
      }
      if (invoiceFile && expense) {
        const path = await uploadInvoiceFile(expense.id, invoiceFile);
        if (path) await supabase.from("expenses").update({ invoice_file_url: path }).eq("id", expense.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      logAudit({ action: "INSERT", table_name: "expenses", module: "financeiro", new_values: { ...expenseForm } });
      setNewExpenseOpen(false); setExpenseForm({ ...emptyExpenseForm }); setQuotes([{ ...emptyQuote }, { ...emptyQuote }, { ...emptyQuote }]); setInvoiceFile(null);
      toast.success("Despesa registrada com sucesso!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao registrar despesa"),
  });

  const updateExpense = useMutation({
    mutationFn: async () => {
      if (!editingExpenseId) return;
      const updateData: any = { date: expenseForm.date, description: expenseForm.description, program_id: expenseForm.program_id || null, amount: parseFloat(expenseForm.amount) || 0, supplier: expenseForm.supplier, invoice_number: expenseForm.invoice_number, status: expenseForm.status, observations: expenseForm.observations || null };
      if (invoiceFile) { const path = await uploadInvoiceFile(editingExpenseId, invoiceFile); if (path) updateData.invoice_file_url = path; }
      const { error } = await supabase.from("expenses").update(updateData).eq("id", editingExpenseId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      logAudit({ action: "UPDATE", table_name: "expenses", record_id: editingExpenseId!, module: "financeiro", new_values: { ...expenseForm } });
      setEditExpenseOpen(false); setEditingExpenseId(null); setInvoiceFile(null);
      toast.success("Despesa atualizada!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao atualizar despesa"),
  });

  const deleteExpense = useMutation({
    mutationFn: async (expense: { id: string; description: string }) => {
      const { error } = await supabase.from("expenses").delete().eq("id", expense.id);
      if (error) throw error;
      return expense;
    },
    onSuccess: (expense) => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      logAudit({ action: "DELETE", table_name: "expenses", record_id: expense.id, module: "financeiro", old_values: { description: expense.description } });
      toast.success("Despesa excluída!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao excluir despesa"),
  });

  const advanceStatus = useMutation({
    mutationFn: async (expense: { id: string; description: string; status: string }) => {
      const next = NEXT_STATUS[expense.status];
      if (!next) throw new Error("Despesa já está no status final (Pago)");
      const { error } = await supabase.from("expenses").update({ status: next }).eq("id", expense.id);
      if (error) throw error;
      return { ...expense, newStatus: next };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      logAudit({ action: "UPDATE", table_name: "expenses", record_id: data.id, module: "financeiro", old_values: { status: data.status }, new_values: { status: data.newStatus } });
      toast.success(`Despesa avançada para "${data.newStatus}"!`);
    },
    onError: (e: any) => toast.error(e.message || "Erro ao avançar status"),
  });

  const openEditExpense = (e: any) => {
    setEditingExpenseId(e.id);
    setExpenseForm({ date: e.date, description: e.description, program_id: e.program_id || "", amount: String(e.amount), supplier: e.supplier || "", invoice_number: e.invoice_number || "", status: e.status, observations: e.observations || "", supplier_cnpj: "" });
    setEditExpenseOpen(true);
  };

  const ExpenseFormFields = () => (
    <div className="space-y-6 py-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label className="text-xs font-black uppercase tracking-widest text-indigo-900/60 ml-1">Data do Fato Gerador</Label>
          <div className="relative">
            <Input type="date" value={expenseForm.date} onChange={e => setExpenseForm(f => ({ ...f, date: e.target.value }))} className="h-12 rounded-2xl border-primary/10 bg-slate-50 focus:bg-white transition-all shadow-sm font-bold pl-10" />
            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-indigo-600/40" />
          </div>
        </div>
        <div className="space-y-2">
          <Label className="text-xs font-black uppercase tracking-widest text-indigo-900/60 ml-1">Vetor Orçamentário</Label>
          <Select value={expenseForm.program_id} onValueChange={v => setExpenseForm(f => ({ ...f, program_id: v }))}>
            <SelectTrigger className="h-12 rounded-2xl border-primary/10 bg-slate-50 shadow-sm font-bold">
              <SelectValue placeholder="Selecione o programa" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-primary/10 shadow-premium">
              {programs.map(p => <SelectItem key={p.id} value={p.id} className="font-bold">{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-black uppercase tracking-widest text-indigo-900/60 ml-1">Descrição do Objeto</Label>
        <Input 
          value={expenseForm.description} 
          onChange={e => setExpenseForm(f => ({ ...f, description: e.target.value }))} 
          className="h-12 rounded-2xl border-primary/10 bg-slate-50 focus:bg-white transition-all shadow-sm font-bold"
          placeholder="Ex: Aquisição de gêneros alimentícios para PNAE"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label className="text-xs font-black uppercase tracking-widest text-indigo-900/60 ml-1">Identificação do Fornecedor</Label>
          <Input 
            value={expenseForm.supplier} 
            onChange={e => setExpenseForm(f => ({ ...f, supplier: e.target.value }))} 
            className="h-12 rounded-2xl border-primary/10 bg-slate-50 focus:bg-white transition-all shadow-sm font-bold"
            placeholder="Razão Social ou Nome Fantasia"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-xs font-black uppercase tracking-widest text-indigo-900/60 ml-1">CNPJ Institucional</Label>
          <div className="flex gap-2">
            <Input 
              placeholder="00.000.000/0000-00" 
              value={expenseForm.supplier_cnpj} 
              onChange={e => setExpenseForm(f => ({ ...f, supplier_cnpj: e.target.value }))} 
              className="h-12 rounded-2xl border-primary/10 bg-slate-50 focus:bg-white transition-all shadow-sm font-bold flex-1" 
            />
            <Button 
              type="button" 
              variant="outline" 
              onClick={async () => {
                const cnpj = expenseForm.supplier_cnpj.replace(/\D/g, "");
                if (cnpj.length !== 14) { toast.error("CNPJ deve ter 14 dígitos"); return; }
                const result = await govCnpj.invoke({ cnpj });
                if (result.success && result.data) {
                  setExpenseForm(f => ({ ...f, supplier: result.data.razao_social || result.data.nome_fantasia || f.supplier }));
                  toast.success(`CNPJ validado: ${result.data.razao_social || result.data.nome_fantasia}`);
                } else toast.warning(result.error || "Não foi possível validar CNPJ");
              }} 
              disabled={govCnpj.loading} 
              className="shrink-0 h-12 px-6 rounded-2xl text-[10px] font-black uppercase tracking-widest gap-2 bg-white border-primary/5 hover:bg-slate-50 transition-all shadow-sm"
            >
              {govCnpj.loading ? <Loader2 className="h-3 w-3 animate-spin text-indigo-600" /> : <ShieldCheck className="h-3 w-3 text-indigo-600" />} 
              Validar
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label className="text-xs font-black uppercase tracking-widest text-indigo-900/60 ml-1">Valor da Operação (R$)</Label>
          <div className="relative">
            <Input 
              type="number" 
              value={expenseForm.amount} 
              onChange={e => setExpenseForm(f => ({ ...f, amount: e.target.value }))} 
              className="h-12 rounded-2xl border-primary/10 bg-slate-50 focus:bg-white transition-all shadow-sm font-bold pl-10" 
            />
            <DollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-indigo-600/40" />
          </div>
        </div>
        <div className="space-y-2">
          <Label className="text-xs font-black uppercase tracking-widest text-indigo-900/60 ml-1">Nº do Documento Fiscal</Label>
          <Input 
            value={expenseForm.invoice_number} 
            onChange={e => setExpenseForm(f => ({ ...f, invoice_number: e.target.value }))} 
            className="h-12 rounded-2xl border-primary/10 bg-slate-50 focus:bg-white transition-all shadow-sm font-bold"
            placeholder="Ex: NF-e 12345"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-black uppercase tracking-widest text-indigo-900/60 ml-1">Evidência Digital (Anexo)</Label>
        <div className="flex items-center gap-3 p-2 bg-slate-50 rounded-2xl border border-primary/5">
          <div className="relative flex-1">
            <Input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e => setInvoiceFile(e.target.files?.[0] || null)} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
            <div className="h-12 flex items-center px-4 gap-3 bg-white rounded-xl border border-primary/5 shadow-sm text-xs font-bold text-muted-foreground">
               <Paperclip className="h-4 w-4 text-indigo-600" />
               {invoiceFile ? <span className="text-indigo-900 truncate">{invoiceFile.name}</span> : "Selecionar arquivo (PDF, JPG, PNG)"}
            </div>
          </div>
          <Button type="button" variant="ghost" className="h-12 px-5 rounded-xl text-[10px] font-black uppercase tracking-widest gap-2 bg-white hover:bg-slate-50 border border-primary/5 transition-all shadow-sm" onClick={() => setScannerOpen(true)}>
            <Camera className="h-4 w-4 text-indigo-600" /> Scanner
          </Button>
          {invoiceFile && (
            <Button type="button" variant="ghost" size="icon" className="h-12 w-12 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors" onClick={() => setInvoiceFile(null)}>
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        <InvoiceScanner open={scannerOpen} onOpenChange={setScannerOpen} onCapture={file => setInvoiceFile(file)} />
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-black uppercase tracking-widest text-indigo-900/60 ml-1">Observações e Notas Fiscais</Label>
        <Textarea 
          value={expenseForm.observations} 
          onChange={e => setExpenseForm(f => ({ ...f, observations: e.target.value }))} 
          className="rounded-2xl border-primary/10 bg-slate-50 focus:bg-white transition-all shadow-sm font-medium resize-none min-h-[100px]"
          placeholder="Detalhes adicionais sobre o empenho ou processo de pagamento..."
        />
      </div>

      {parseFloat(expenseForm.amount) > 500 && (
        <div className="border-none rounded-[2rem] p-8 space-y-6 bg-indigo-600/5 relative overflow-hidden group">
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-amber-500 shadow-sm border border-amber-500/10">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="space-y-0.5">
              <Label className="font-black text-xs uppercase tracking-tight text-indigo-900">Protocolo de Cotações (Lei 14.133)</Label>
              <p className="text-[10px] text-indigo-900/50 font-medium italic">
                {parseFloat(expenseForm.amount) > 1000 ? "Obrigatoriedade legal: mínimo 3 cotações vigentes." : "Recomendação técnica para conformidade administrativa."}
              </p>
            </div>
          </div>
          
          <div className="space-y-3 relative z-10">
            {quotes.map((q, i) => {
              const allValues = quotes.filter(x => x.quote_value).map(x => parseFloat(x.quote_value));
              const minValue = allValues.length > 0 ? Math.min(...allValues) : 0;
              const isLowest = q.quote_value && parseFloat(q.quote_value) === minValue && allValues.filter(v => v === minValue).length <= 1;
              return (
                <div key={i} className={cn(
                  "grid grid-cols-2 gap-3 p-1.5 rounded-2xl transition-all duration-500",
                  isLowest ? "bg-white shadow-premium border border-indigo-600/20" : "bg-white/40 border border-transparent"
                )}>
                  <Input 
                    placeholder={`Fornecedor ${i + 1}`} 
                    value={q.supplier_name} 
                    onChange={e => { const nq = [...quotes]; nq[i] = { ...nq[i], supplier_name: e.target.value }; setQuotes(nq); }} 
                    className="h-10 border-none bg-transparent shadow-none focus:ring-0 text-xs font-bold"
                  />
                  <Input 
                    type="number" 
                    placeholder="Valor (R$)" 
                    value={q.quote_value} 
                    onChange={e => { const nq = [...quotes]; nq[i] = { ...nq[i], quote_value: e.target.value }; setQuotes(nq); }} 
                    className="h-10 border-none bg-transparent shadow-none focus:ring-0 text-xs font-bold text-right"
                  />
                </div>
              );
            })}
          </div>
          <Sparkles className="absolute -right-8 -bottom-8 h-48 w-48 text-indigo-600/5 group-hover:rotate-12 transition-transform duration-700" />
        </div>
      )}
    </div>
  );

  const exportExpensesCsv = () => {
    exportToCsv("despesas.csv", ["Data", "Descrição", "Programa", "Fornecedor", "Nota Fiscal", "Valor", "Status"],
      filteredExpenses.map(e => [e.date ? new Date(e.date).toLocaleDateString("pt-BR") : "—", e.description, (e as any).budget_programs?.name || "", e.supplier || "", e.invoice_number || "", Number(e.amount), e.status]));
  };

  return (
    <>
      <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] overflow-hidden">
        <CardHeader className="p-10 flex flex-col sm:flex-row items-center justify-between gap-6 bg-white/30">
          <div className="space-y-1 text-center sm:text-left">
            <CardTitle className="text-lg font-black text-foreground tracking-tighter uppercase flex items-center justify-center sm:justify-start gap-3">
              <LayoutList className="h-5 w-5 text-indigo-600" /> Registro de Atividades
            </CardTitle>
            <CardDescription className="text-xs font-medium text-muted-foreground italic">Listagem analítica de empenhos, liquidações e pagamentos ({filteredExpenses.length} itens)</CardDescription>
          </div>
          <div className="flex gap-2 bg-white/80 p-1.5 rounded-2xl border border-indigo-600/5 shadow-sm">
            <Button variant="ghost" size="sm" onClick={exportExpensesCsv} className="h-10 rounded-xl px-4 text-[10px] font-black uppercase tracking-widest gap-2 hover:bg-slate-50 transition-all">
              <FileDown className="h-4 w-4" /> CSV
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => {
                const total = filteredExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
                exportToPdf({ 
                  title: "Relatório de Despesas", 
                  headers: ["Data", "Descrição", "Programa", "Fornecedor", "Valor", "Status"], 
                  rows: filteredExpenses.map(e => [
                    e.date ? new Date(e.date).toLocaleDateString("pt-BR") : "—", 
                    e.description, 
                    (e as any).budget_programs?.name || "Global", 
                    e.supplier || "—", 
                    fmt(Number(e.amount)), 
                    e.status
                  ]), 
                  filename: "despesas.pdf",
                  summary: [
                    { label: "Total Localizado", value: fmt(total) },
                    { label: "Quantidade", value: filteredExpenses.length }
                  ]
                });
              }} 
              className="h-10 rounded-xl px-4 text-[10px] font-black uppercase tracking-widest gap-2 hover:bg-slate-50 transition-all"
            >
              <FileText className="h-4 w-4 text-indigo-600" /> PDF
            </Button>
            {canManage && (
              <Dialog open={newExpenseOpen} onOpenChange={setNewExpenseOpen}>
                <DialogTrigger asChild>
                  <Button className="h-10 rounded-xl px-6 text-[10px] font-black uppercase tracking-widest gap-2 bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all">
                    <Plus className="h-4 w-4" /> Nova Despesa
                  </Button>
                </DialogTrigger>
                <DialogContent className="rounded-[2.5rem] border-none shadow-premium p-10 bg-white max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader className="mb-6">
                    <DialogTitle className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
                       <Zap className="h-6 w-6 text-indigo-600 fill-indigo-600" /> Abrir Processo
                    </DialogTitle>
                    <CardDescription className="font-medium italic">Registre uma nova despesa seguindo os critérios de transparência pública.</CardDescription>
                  </DialogHeader>
                  <ExpenseFormFields />
                  <DialogFooter className="mt-8">
                    <Button className="w-full h-14 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] bg-indigo-600 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100" onClick={() => createExpense.mutate()} disabled={!expenseForm.date || !expenseForm.description || !expenseForm.amount || createExpense.isPending}>
                      {createExpense.isPending ? "Processando Registro..." : "Confirmar Lançamento Fiscal"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardHeader>
        <CardContent className="px-10 pb-10">
          <div className="flex flex-col lg:flex-row gap-4 mb-8 pt-8">
            <div className="relative flex-1 group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-indigo-600/40 group-focus-within:text-indigo-600 transition-colors" />
              <Input 
                placeholder="Pesquisa biunívoca por descrição, fornecedor ou NF..." 
                className="h-12 pl-12 rounded-2xl border-primary/10 bg-white shadow-sm focus:bg-white transition-all font-medium" 
                value={searchTerm} 
                onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }} 
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-2xl border border-primary/5 shadow-sm min-w-[160px]">
                <Filter className="h-3.5 w-3.5 text-indigo-600" />
                <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setCurrentPage(1); }}>
                  <SelectTrigger className="h-8 border-none bg-transparent shadow-none focus:ring-0 text-[10px] font-black uppercase tracking-widest p-0">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-primary/10 shadow-premium">
                    <SelectItem value="all" className="font-bold">Todos os Status</SelectItem>
                    {STATUS_ORDER.map(s => <SelectItem key={s} value={s} className="font-bold">{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-2xl border border-primary/5 shadow-sm min-w-[200px]">
                <LayoutList className="h-3.5 w-3.5 text-indigo-600" />
                <Select value={programFilter} onValueChange={v => { setProgramFilter(v); setCurrentPage(1); }}>
                  <SelectTrigger className="h-8 border-none bg-transparent shadow-none focus:ring-0 text-[10px] font-black uppercase tracking-widest p-0">
                    <SelectValue placeholder="Programa" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-primary/10 shadow-premium">
                    <SelectItem value="all" className="font-bold">Todos os Programas</SelectItem>
                    {programs.map(p => <SelectItem key={p.id} value={p.id} className="font-bold">{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {loadingExpenses ? (
            <div className="space-y-2">{[1, 2, 3].map(i => <div key={i} className="h-10 rounded bg-muted animate-pulse" />)}</div>
          ) : (
            <>
              <div className="bg-white/40 border border-primary/5 rounded-[2rem] overflow-hidden group shadow-sm">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-primary/5">
                      <TableHead className="py-6 px-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Cronologia</TableHead>
                      <TableHead className="py-6 px-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Objeto do Processo</TableHead>
                      <TableHead className="py-6 px-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Vetor de Custeio</TableHead>
                      <TableHead className="py-6 px-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Credor / Fornecedor</TableHead>
                      <TableHead className="py-6 px-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Nota Fiscal</TableHead>
                      <TableHead className="py-6 px-6 text-right text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Montante (R$)</TableHead>
                      <TableHead className="py-6 px-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02] text-center">Estágio</TableHead>
                      {canManage && <TableHead className="py-6 px-6 text-right text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Ações</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedExpenses.length === 0 ? (
                      <TableRow><TableCell colSpan={canManage ? 8 : 7} className="text-center py-20 text-muted-foreground font-medium italic">Nenhum registro localizado sob os filtros atuais.</TableCell></TableRow>
                    ) : paginatedExpenses.map(e => (
                      <TableRow key={e.id} className="group/row hover:bg-white transition-colors border-b border-primary/5">
                        <TableCell className="py-5 px-6 font-bold text-xs text-indigo-950/70 whitespace-nowrap">
                          {e.date ? new Date(e.date).toLocaleDateString("pt-BR") : "—"}
                        </TableCell>
                        <TableCell className="py-5 px-6 max-w-[220px] truncate font-black text-xs text-indigo-950 uppercase tracking-tight">{e.description}</TableCell>
                        <TableCell className="py-5 px-6">
                           <Badge variant="outline" className="text-[9px] font-black uppercase tracking-widest border-indigo-600/10 text-indigo-600/60 transition-all group-hover/row:bg-indigo-50 group-hover/row:text-indigo-600 truncate max-w-[120px]">
                              {(e as any).budget_programs?.name || "Global"}
                           </Badge>
                        </TableCell>
                        <TableCell className="py-5 px-6 text-[10px] font-black text-indigo-900/50 uppercase tracking-tighter truncate max-w-[150px]">{e.supplier}</TableCell>
                        <TableCell className="py-5 px-6">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black uppercase text-indigo-950/40">{e.invoice_number || "—"}</span>
                            {(e as any).invoice_file_url && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 transition-all opacity-0 group-hover/row:opacity-100" title="Visualizar Documento" onClick={() => downloadInvoiceFile((e as any).invoice_file_url)}>
                                <Paperclip className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="py-5 px-6 text-right font-black text-xs text-indigo-950 whitespace-nowrap">{fmt(Number(e.amount))}</TableCell>
                        <TableCell className="py-5 px-6">
                          <div className="flex items-center gap-2">
                            <Badge className={cn(
                              "text-[9px] font-black uppercase tracking-widest h-6 px-3 rounded-full border-none shadow-sm",
                              e.status === "Pago" ? "bg-emerald-500 text-white" : 
                              e.status === "Liquidado" ? "bg-purple-600 text-white" : 
                              e.status === "Empenhado" ? "bg-indigo-600 text-white" : "bg-amber-500 text-white"
                            )}>
                              {e.status}
                            </Badge>
                            {canManage && NEXT_STATUS[e.status] && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl bg-slate-50 hover:bg-white hover:shadow-sm text-indigo-600 transition-all" title={`Transição para ${NEXT_STATUS[e.status]}`}
                                onClick={() => advanceStatus.mutate({ id: e.id, description: e.description, status: e.status })}>
                                <ChevronRight className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                        {canManage && (
                          <TableCell className="py-5 px-6 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl bg-slate-50 hover:bg-white hover:shadow-sm text-indigo-600 transition-all opacity-0 group-hover/row:opacity-100" onClick={() => openEditExpense(e)}><Pencil className="h-3.5 w-3.5" /></Button>
                              {canDelete && (
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl bg-slate-50 hover:bg-rose-50 hover:text-rose-600 transition-all opacity-0 group-hover/row:opacity-100"><Trash2 className="h-3.5 w-3.5" /></Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent className="rounded-[2.5rem] border-none shadow-premium p-10 bg-white">
                                    <AlertDialogHeader>
                                      <AlertDialogTitle className="text-2xl font-black text-foreground tracking-tighter uppercase">Remover Lançamento?</AlertDialogTitle>
                                      <AlertDialogDescription className="text-sm font-medium italic">Confirma a exclusão definitiva de "{e.description}"? Esta operação altera o balanço histórico.</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter className="mt-8 gap-4 sm:gap-0">
                                      <AlertDialogCancel className="rounded-2xl h-12 text-[10px] font-black uppercase tracking-widest border-primary/5">Cancelar</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => deleteExpense.mutate({ id: e.id, description: e.description })} className="rounded-2xl h-12 text-[10px] font-black uppercase tracking-widest bg-rose-600 hover:bg-rose-700 shadow-xl shadow-rose-100">Confirmar Exclusão</AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              )}
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between mt-10 gap-6">
                  <p className="text-[10px] font-black uppercase tracking-widest text-indigo-900/30">
                    Exibindo registro {((currentPage - 1) * ITEMS_PER_PAGE) + 1} a {Math.min(currentPage * ITEMS_PER_PAGE, filteredExpenses.length)} de <span className="text-indigo-600">{filteredExpenses.length}</span>
                  </p>
                  <div className="flex items-center gap-2 bg-white/80 p-1.5 rounded-2xl border border-primary/5 shadow-sm">
                    <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-50 transition-all font-black text-indigo-600" disabled={currentPage <= 1} onClick={() => setCurrentPage(p => p - 1)}>
                      <ChevronLeft className="h-5 w-5" />
                    </Button>
                    <div className="flex items-center gap-1 px-2">
                       {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => { 
                         const page = currentPage <= 3 ? i + 1 : (currentPage + i - 2 > totalPages ? totalPages - 4 + i : currentPage + i - 2); 
                         if (page < 1 || page > totalPages) return null; 
                         return (
                           <Button key={page} variant={page === currentPage ? "default" : "ghost"} className={cn("h-10 w-10 rounded-xl text-[10px] font-black transition-all", page === currentPage ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100" : "hover:bg-slate-50 text-indigo-900/40")} onClick={() => setCurrentPage(page)}>
                             {page}
                           </Button>
                         ); 
                       })}
                    </div>
                    <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-50 transition-all font-black text-indigo-600" disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => p + 1)}>
                      <ChevronRight className="h-5 w-5" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={editExpenseOpen} onOpenChange={setEditExpenseOpen}>
        <DialogContent className="rounded-[2.5rem] border-none shadow-premium p-10 bg-white max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="mb-6">
            <DialogTitle className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
               <Pencil className="h-6 w-6 text-indigo-600" /> Reconfigurar Processo
            </DialogTitle>
            <CardDescription className="font-medium italic">Ajuste os parâmetros fiscais ou metadados desta despesa.</CardDescription>
          </DialogHeader>
          <ExpenseFormFields />
          <DialogFooter className="mt-8">
            <Button className="w-full h-14 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] bg-indigo-600 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100" onClick={() => updateExpense.mutate()} disabled={!expenseForm.date || !expenseForm.description || !expenseForm.amount || updateExpense.isPending}>
              {updateExpense.isPending ? "Salvando Alterações..." : "Gravar Novos Dados Fiscais"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
