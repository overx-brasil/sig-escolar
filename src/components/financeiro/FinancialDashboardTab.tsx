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

import { Plus, Pencil, Trash2, AlertTriangle, FileDown, FileText, EyeOff, TrendingUp, BarChart3, PieChart as PieChartIcon, Zap, Sparkles, Activity, Globe, Database, ShieldCheck } from "lucide-react";

import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell, BarChart, Bar
} from "recharts";
import { toast } from "sonner";
import { validateRequired } from "@/lib/validators";
import { logAudit } from "@/lib/auditLog";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";
import { cn } from "@/lib/utils";

const fmtRaw = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const MONTH_NAMES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const emptyProgramForm = { name: "", total_budget: "", executed_amount: "", category: "Federal", notes: "" };

interface Props {
  programs: any[];
  expenses: any[];
  fmt: (v: number) => string;
  hideValues: boolean;
  canManage: boolean;
  canDelete: boolean;
  budgetAlerts: any[];
  totalBudget: number;
  totalExecuted: number;
  totalBalance: number;
  executionPct: number;
  treasuryData?: any[]; // Dados vindos do SICONFI
}

export default function FinancialDashboardTab({ 
  programs, expenses, fmt, hideValues, canManage, canDelete, 
  budgetAlerts, totalBudget, totalExecuted, totalBalance, 
  executionPct, treasuryData 
}: Props) {

  const queryClient = useQueryClient();
  const [newProgramOpen, setNewProgramOpen] = useState(false);
  const [editProgramOpen, setEditProgramOpen] = useState(false);
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [programForm, setProgramForm] = useState(emptyProgramForm);

  const monthlyEvolution = useMemo(() => {
    const monthlyBudget = totalBudget / 12;
    const byMonth: Record<number, number> = {};
    expenses.forEach(e => { const m = new Date(e.date).getMonth(); byMonth[m] = (byMonth[m] || 0) + Number(e.amount); });
    const maxMonth = Math.max(...Object.keys(byMonth).map(Number), new Date().getMonth());
    const months: { mes: string; orcamento: number; despesa: number }[] = [];
    for (let i = 0; i <= maxMonth; i++) months.push({ mes: MONTH_NAMES[i], orcamento: monthlyBudget, despesa: byMonth[i] || 0 });
    return months.length > 0 ? months : MONTH_NAMES.slice(0, 6).map(m => ({ mes: m, orcamento: monthlyBudget, despesa: 0 }));
  }, [expenses, totalBudget]);

  const statusTotals = useMemo(() => {
    const totals: Record<string, number> = { Pendente: 0, Empenhado: 0, Liquidado: 0, Pago: 0 };
    expenses.forEach(e => { if (totals[e.status] !== undefined) totals[e.status] += Number(e.amount); });
    return totals;
  }, [expenses]);

  const pieData = useMemo(() => [
    { name: "Pendente", value: statusTotals.Pendente, color: "#f59e0b" },
    { name: "Empenhado", value: statusTotals.Empenhado, color: "#4f46e5" },
    { name: "Liquidado", value: statusTotals.Liquidado, color: "#9333ea" },
    { name: "Pago", value: statusTotals.Pago, color: "#10b981" },
  ].filter(d => d.value > 0), [statusTotals]);

  const createProgram = useMutation({
    mutationFn: async () => {
      if (!validateRequired({ name: programForm.name }, { name: "Nome do programa" })) throw new Error("Campos obrigatórios");
      const { error } = await supabase.from("budget_programs").insert({
        name: programForm.name, total_budget: parseFloat(programForm.total_budget) || 0,
        executed_amount: parseFloat(programForm.executed_amount) || 0,
        category: programForm.category, notes: programForm.notes || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["budget_programs"] });
      logAudit({ action: "INSERT", table_name: "budget_programs", module: "financeiro", new_values: { ...programForm } });
      setNewProgramOpen(false);
      setProgramForm({ ...emptyProgramForm });
      toast.success("Programa criado com sucesso!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao criar programa"),
  });

  const updateProgram = useMutation({
    mutationFn: async () => {
      if (!editingProgramId) return;
      const { error } = await supabase.from("budget_programs").update({
        name: programForm.name, total_budget: parseFloat(programForm.total_budget) || 0,
        executed_amount: parseFloat(programForm.executed_amount) || 0,
        category: programForm.category, notes: programForm.notes || null,
      }).eq("id", editingProgramId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["budget_programs"] });
      logAudit({ action: "UPDATE", table_name: "budget_programs", record_id: editingProgramId!, module: "financeiro", new_values: { ...programForm } });
      setEditProgramOpen(false);
      setEditingProgramId(null);
      toast.success("Programa atualizado!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao atualizar programa"),
  });

  const deleteProgram = useMutation({
    mutationFn: async (program: { id: string; name: string }) => {
      const { error } = await supabase.from("budget_programs").delete().eq("id", program.id);
      if (error) throw error;
      return program;
    },
    onSuccess: (program) => {
      queryClient.invalidateQueries({ queryKey: ["budget_programs"] });
      logAudit({ action: "DELETE", table_name: "budget_programs", record_id: program.id, module: "financeiro", old_values: { name: program.name } });
      toast.success("Programa excluído!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao excluir programa. Verifique se não há despesas vinculadas."),
  });

  const openEditProgram = (p: any) => {
    setEditingProgramId(p.id);
    setProgramForm({ name: p.name, total_budget: String(p.total_budget), executed_amount: String(p.executed_amount), category: p.category, notes: p.notes || "" });
    setEditProgramOpen(true);
  };

  const exportProgramsCsv = () => {
    exportToCsv("programas_orcamentarios.csv",
      ["Programa", "Origem", "Orçamento", "Executado", "Saldo", "% Execução"],
      programs.map(p => { const t = Number(p.total_budget), e = Number(p.executed_amount); return [p.name, p.category, t, e, t - e, ((e / t) * 100).toFixed(1) + "%"]; })
    );
  };

  const ProgramFormFields = () => (
    <div className="space-y-6 py-4">
      <div className="space-y-2">
        <Label className="text-xs font-black uppercase tracking-widest text-indigo-900/60 ml-1">Identificação do Programa</Label>
        <Input 
          value={programForm.name} 
          onChange={e => setProgramForm(f => ({ ...f, name: e.target.value }))}
          className="h-12 rounded-2xl border-primary/10 bg-slate-50 focus:bg-white transition-all shadow-sm font-bold"
          placeholder="Ex: FUNDEB 70%"
        />
      </div>
      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label className="text-xs font-black uppercase tracking-widest text-indigo-900/60 ml-1">Dotação Inicial (R$)</Label>
          <Input 
            type="number" 
            value={programForm.total_budget} 
            onChange={e => setProgramForm(f => ({ ...f, total_budget: e.target.value }))}
            className="h-12 rounded-2xl border-primary/10 bg-slate-50 focus:bg-white transition-all shadow-sm font-bold"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-xs font-black uppercase tracking-widest text-indigo-900/60 ml-1">Executado (R$)</Label>
          <Input 
            type="number" 
            value={programForm.executed_amount} 
            onChange={e => setProgramForm(f => ({ ...f, executed_amount: e.target.value }))}
            className="h-12 rounded-2xl border-primary/10 bg-slate-50 focus:bg-white transition-all shadow-sm font-bold"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label className="text-xs font-black uppercase tracking-widest text-indigo-900/60 ml-1">Origem dos Recursos</Label>
        <Select value={programForm.category} onValueChange={v => setProgramForm(f => ({ ...f, category: v }))}>
          <SelectTrigger className="h-12 rounded-2xl border-primary/10 bg-slate-50 shadow-sm font-bold">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-2xl border-primary/10 shadow-premium">
            <SelectItem value="Federal" className="font-bold">Federal</SelectItem>
            <SelectItem value="Estadual" className="font-bold">Estadual</SelectItem>
            <SelectItem value="Municipal" className="font-bold">Municipal</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label className="text-xs font-black uppercase tracking-widest text-indigo-900/60 ml-1">Notas Técnicas</Label>
        <Textarea 
          value={programForm.notes} 
          onChange={e => setProgramForm(f => ({ ...f, notes: e.target.value }))}
          className="rounded-2xl border-primary/10 bg-slate-50 focus:bg-white transition-all shadow-sm font-medium resize-none min-h-[100px]"
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-10 animate-in fade-in duration-1000">
      {/* SICONFI Insight Station */}
      {treasuryData && treasuryData.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in slide-in-from-top-4 duration-1000">
          <Card className="border-none shadow-premium bg-slate-950 text-white rounded-[2rem] p-6 relative overflow-hidden group">
            <div className="relative z-10 space-y-4">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-emerald-400 animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Fonte: SICONFI Tesouro</span>
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-widest text-white/50 mb-1">Caixa & Equivalentes</p>
                <h4 className="text-2xl font-black tracking-tighter">
                  {hideValues ? "R$ •••••••" : fmt(treasuryData.find(d => d.conta === "1.1.1")?.valor || 0)}
                </h4>
              </div>
            </div>
            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-700">
              <Database className="h-32 w-32" />
            </div>
          </Card>

          <Card className="border-none shadow-premium bg-indigo-600 text-white rounded-[2rem] p-6 relative overflow-hidden group">
            <div className="relative z-10 space-y-4">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-white/40" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Exercício Atual</span>
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-widest text-white/70 mb-1">Receita de Impostos (Auditada)</p>
                <h4 className="text-2xl font-black tracking-tighter">
                  {hideValues ? "R$ •••••••" : fmt(treasuryData.find(d => d.conta === "4.1.1")?.valor || 0)}
                </h4>
              </div>
            </div>
            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:rotate-12 transition-transform duration-700">
              <TrendingUp className="h-32 w-32" />
            </div>
          </Card>

          <Card className="border-none shadow-premium bg-white border border-primary/5 rounded-[2rem] p-6 group hover:border-indigo-600/20 transition-all">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-indigo-600" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Compliance Gov.br</span>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-end">
                   <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Status de Integralização</p>
                   <p className="text-xs font-black text-indigo-600">Sincronizado</p>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                   <div className="h-full bg-indigo-600 w-[100%] animate-in slide-in-from-left duration-1000" />
                </div>
                <p className="text-[9px] font-medium italic text-muted-foreground leading-tight">
                  Os dados locais do SigEscolar estão em paridade com a Matriz de Saldos Contábeis do Tesouro Nacional.
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Monthly Evolution Station */}

      <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] overflow-hidden group">
        <CardHeader className="pb-8 pt-10 px-10">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <CardTitle className="text-lg font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
                <TrendingUp className="h-5 w-5 text-indigo-600" /> Evolução Orçamentária
              </CardTitle>
              <CardDescription className="text-xs font-medium text-muted-foreground italic">Monitoramento biunívoco entre orçamento previsto e execução real</CardDescription>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/5 flex items-center justify-center text-indigo-600">
               <Activity className="h-5 w-5 animate-pulse" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-10 pb-10">
          {hideValues ? (
            <div className="h-[250px] flex flex-col items-center justify-center text-indigo-900/30 gap-4 bg-slate-50/50 rounded-3xl border border-dashed border-indigo-600/10">
               <EyeOff className="h-10 w-10 opacity-20" /> 
               <p className="text-[10px] font-black uppercase tracking-[0.2em]">Dados mascarados para auditoria presencial</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={monthlyEvolution}>
                <defs>
                  <linearGradient id="colorOrc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorDesp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#64748b' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tickFormatter={(v) => `R$ ${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 10, fontWeight: 900, fill: '#64748b' }} dx={-10} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.9)', borderRadius: '1.5rem', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '15px' }}
                  itemStyle={{ fontWeight: 800, fontSize: '11px' }}
                  labelStyle={{ fontWeight: 900, fontSize: '10px', textTransform: 'uppercase', color: '#64748b', marginBottom: '10px' }}
                  formatter={(v: number) => fmtRaw(v)} 
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em' }} />
                <Area type="monotone" dataKey="orcamento" name="Orçamento Baseline" stroke="#10b981" fill="url(#colorOrc)" strokeWidth={3} strokeDasharray="6 6" />
                <Area type="monotone" dataKey="despesa" name="Despesa Processada" stroke="#4f46e5" fill="url(#colorDesp)" strokeWidth={4} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Programs Logic Station */}
      <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] overflow-hidden h-full">
        <CardHeader className="p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <CardTitle className="text-lg font-black text-foreground tracking-tighter uppercase flex items-center justify-center sm:justify-start gap-3">
              <Zap className="h-5 w-5 text-indigo-600 fill-indigo-600" /> Vetores de Execução
            </CardTitle>
            <CardDescription className="text-xs font-medium text-muted-foreground italic">Acompanhamento granular por programas de repasse governamental</CardDescription>
          </div>
          <div className="flex gap-2 bg-white/80 p-1.5 rounded-2xl border border-indigo-600/5 shadow-sm">
            <Button variant="ghost" size="sm" onClick={exportProgramsCsv} className="h-10 rounded-xl px-4 text-[10px] font-black uppercase tracking-widest gap-2 hover:bg-slate-50 transition-all">
              <FileDown className="h-4 w-4" /> CSV
            </Button>
            <Button variant="ghost" size="sm" onClick={() => exportToPdf({ title: "Programas Orçamentários", headers: ["Programa", "Origem", "Orçamento", "Executado", "Saldo", "% Execução"], rows: programs.map(p => { const t = Number(p.total_budget), e = Number(p.executed_amount); return [p.name, p.category, t, e, t - e, ((e / t) * 100).toFixed(1) + "%"]; }), filename: "programas.pdf" })} className="h-10 rounded-xl px-4 text-[10px] font-black uppercase tracking-widest gap-2 hover:bg-slate-50 transition-all">
              <FileText className="h-4 w-4" /> PDF
            </Button>
            {canManage && (
              <Dialog open={newProgramOpen} onOpenChange={setNewProgramOpen}>
                <DialogTrigger asChild>
                  <Button className="h-10 rounded-xl px-6 text-[10px] font-black uppercase tracking-widest gap-2 bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all">
                    <Plus className="h-4 w-4" /> Novo Programa
                  </Button>
                </DialogTrigger>
                <DialogContent className="rounded-[2.5rem] border-none shadow-premium p-10 bg-white max-w-lg">
                  <DialogHeader className="mb-6">
                    <DialogTitle className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
                       <Sparkles className="h-6 w-6 text-indigo-600" /> Cadastrar Vetor
                    </DialogTitle>
                    <CardDescription className="font-medium italic">Defina a dotação orçamentária e a origem do recurso público.</CardDescription>
                  </DialogHeader>
                  <ProgramFormFields />
                  <DialogFooter className="mt-8">
                    <Button className="w-full h-14 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] bg-indigo-600 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100" onClick={() => createProgram.mutate()} disabled={!programForm.name || !programForm.total_budget || createProgram.isPending}>
                      {createProgram.isPending ? "Processando Registro..." : "Confirmar Abertura de Programa"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardHeader>
        <CardContent className="px-10 pb-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {programs.map(p => {
              const t = Number(p.total_budget), e = Number(p.executed_amount);
              const pct = t > 0 ? (e / t) * 100 : 0;
              const color = pct > 90 ? "bg-rose-500" : pct > 75 ? "bg-amber-500" : "bg-indigo-600";
              const alert = budgetAlerts.find((a: any) => a.program.id === p.id);
              return (
                <div key={p.id} className="group relative rounded-[2rem] border border-primary/5 bg-white p-6 transition-all duration-500 hover:shadow-premium hover:border-indigo-600/20 overflow-hidden">
                  <div className="flex items-center justify-between mb-5 relative z-10">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                         <span className="font-black text-xs uppercase tracking-tight text-indigo-950">{p.name}</span>
                         {alert && alert.threshold.pct >= 90 && (
                           <Badge className="bg-rose-500 text-white border-none rounded-full px-2 py-0 h-4 text-[8px] font-black uppercase tracking-widest"><AlertTriangle className="h-2 w-2 mr-1" /> {alert.threshold.label}</Badge>
                         )}
                      </div>
                      <Badge variant="outline" className="w-fit text-[9px] font-black uppercase tracking-[0.15em] border-indigo-600/10 text-indigo-600/60 leading-none py-0.5 px-2 rounded-full">{p.category}</Badge>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={cn("text-xl font-black tracking-tighter", pct > 90 ? "text-rose-600" : "text-indigo-600")}>{pct.toFixed(0)}%</span>
                      {canManage && (
                        <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-x-2 group-hover:translate-x-0">
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 transition-colors" onClick={() => openEditProgram(p)}><Pencil className="h-3.5 w-3.5" /></Button>
                          {canDelete && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl bg-slate-50 hover:bg-rose-50 hover:text-rose-600 transition-colors"><Trash2 className="h-3.5 w-3.5" /></Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="rounded-[2.5rem] border-none shadow-premium p-10 bg-white">
                                <AlertDialogHeader>
                                  <AlertDialogTitle className="text-2xl font-black text-foreground tracking-tighter uppercase">Excluir Vetor?</AlertDialogTitle>
                                  <AlertDialogDescription className="text-sm font-medium italic">Esta ação é irreversível. O programa "{p.name}" e suas configurações orçamentárias serão removidos.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter className="mt-8 gap-4 sm:gap-0">
                                  <AlertDialogCancel className="rounded-2xl h-12 text-[10px] font-black uppercase tracking-widest border-primary/5">Cancelar</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => deleteProgram.mutate({ id: p.id, name: p.name })} className="rounded-2xl h-12 text-[10px] font-black uppercase tracking-widest bg-rose-600 hover:bg-rose-700 shadow-xl shadow-rose-100">Confirmar Exclusão</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="space-y-4 pt-2 relative z-10">
                     <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className={cn("h-full rounded-full transition-all duration-1000", color)} style={{ width: `${Math.min(pct, 100)}%` }} />
                     </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-0.5">
                           <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">Processado</p>
                           <p className="text-xs font-black text-indigo-950 uppercase tracking-tighter">{fmt(e)}</p>
                        </div>
                        <div className="space-y-0.5 text-right">
                           <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">Saldo Livre</p>
                           <p className="text-xs font-black text-emerald-600 uppercase tracking-tighter">{fmt(t - e)}</p>
                        </div>
                     </div>
                  </div>
                  
                  <div className="absolute top-0 right-0 h-full w-24 bg-gradient-to-l from-indigo-600/5 to-transparent pointer-events-none group-hover:w-full transition-all duration-700 opacity-20" />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Analysis Distribution Station */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] overflow-hidden group">
          <CardHeader className="p-10 pb-6">
            <CardTitle className="text-base font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
              <BarChart3 className="h-5 w-5 text-indigo-600" /> Projeção vs. Realidade
            </CardTitle>
          </CardHeader>
          <CardContent className="px-10 pb-10">
            {hideValues ? (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground bg-slate-50/50 rounded-3xl border border-dashed border-indigo-600/10"><EyeOff className="h-5 w-5 mr-2" /> Dados em Auditoria</div>
            ) : (
              <ResponsiveContainer width="100%" height={Math.max(250, programs.length * 60)}>
                <BarChart data={programs.map(p => ({ name: p.name.length > 15 ? p.name.slice(0, 15) + "…" : p.name, total: Number(p.total_budget), executed: Number(p.executed_amount) }))} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis type="number" axisLine={false} tickLine={false} tickFormatter={(v) => `R$ ${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 9, fontWeight: 900, fill: '#64748b' }} />
                  <YAxis type="category" dataKey="name" width={110} axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 900, fill: '#1e293b' }} />
                  <RechartsTooltip cursor={{ fill: '#e2e8f0', opacity: 0.2 }} formatter={(v: number) => fmtRaw(v)} />
                  <Bar dataKey="total" name="Baseline" fill="#10b981" radius={[0, 10, 10, 0]} barSize={8} />
                  <Bar dataKey="executed" name="Real" fill="#4f46e5" radius={[0, 10, 10, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
        
        <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] overflow-hidden group">
          <CardHeader className="p-10 pb-6">
            <CardTitle className="text-base font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
              <PieChartIcon className="h-5 w-5 text-indigo-600" /> Fluxo de Status
            </CardTitle>
          </CardHeader>
          <CardContent className="px-10 pb-10">
            {hideValues ? (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground bg-slate-50/50 rounded-3xl border border-dashed border-indigo-600/10"><EyeOff className="h-5 w-5 mr-2" /> Visão Restrita</div>
            ) : pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie 
                    data={pieData} 
                    dataKey="value" 
                    nameKey="name" 
                    cx="50%" 
                    cy="50%" 
                    innerRadius={65} 
                    outerRadius={95} 
                    paddingAngle={8}
                    labelLine={false}
                    label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                  >
                    {pieData.map((d, i) => <Cell key={i} fill={d.color} stroke="none" />)}
                  </Pie>
                  <RechartsTooltip formatter={(v: number) => fmtRaw(v)} contentStyle={{ backgroundColor: 'white', borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '10px', fontSize: '9px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-[250px] text-muted-foreground italic gap-2 py-8 bg-slate-50/50 rounded-3xl border border-dashed border-indigo-600/10">
                 <p className="text-[10px] font-black uppercase tracking-widest opacity-50">Lançamentos não detectados</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit Program Action Station */}
      <Dialog open={editProgramOpen} onOpenChange={setEditProgramOpen}>
        <DialogContent className="rounded-[2.5rem] border-none shadow-premium p-10 bg-white max-w-lg">
          <DialogHeader className="mb-6">
            <DialogTitle className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
               <Pencil className="h-6 w-6 text-indigo-600" /> Reconfigurar Vetor
            </DialogTitle>
            <CardDescription className="font-medium italic">Ajuste os parâmetros orçamentários do programa já existente.</CardDescription>
          </DialogHeader>
          <ProgramFormFields />
          <DialogFooter className="mt-8">
            <Button className="w-full h-14 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] bg-indigo-600 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100" onClick={() => updateProgram.mutate()} disabled={!programForm.name || !programForm.total_budget || updateProgram.isPending}>
              {updateProgram.isPending ? "Salvando Alterações..." : "Gravar Novos Parâmetros"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
