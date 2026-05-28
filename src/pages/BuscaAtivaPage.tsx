import { useState, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { format, differenceInDays, subMonths, startOfMonth } from "date-fns";
import { AlertTriangle, CheckCircle, Search, Users, Loader2, Download, Clock, Shield, BarChart3, TrendingUp, UserPlus, History, Sparkles, Filter, Megaphone, ShieldAlert, Building2, SearchCode, Fingerprint, Info, AlertCircle, Zap, LayoutList, ChevronRight } from "lucide-react";
import { useGovApi } from "@/hooks/useGovApi";
import { exportToCsv } from "@/lib/exportCsv";
import { cn } from "@/lib/utils";
import QueryStateHandler from "@/components/QueryStateHandler";
import { logAudit } from "@/lib/auditLog";
import { isMasterRole } from "@/lib/roleHelpers";
import { usePermissions } from "@/hooks/usePermissions";
import { drawStandardHeader, drawStandardFooter } from "@/lib/pdfReportGenerator";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import ActiveSearchDashboardTab from "@/components/busca-ativa/ActiveSearchDashboardTab";
import ActiveSearchCasesTab from "@/components/busca-ativa/ActiveSearchCasesTab";
import { PageTransition } from "@/components/ui/page-transition";

function getUrgencyLevel(consecutiveAbsences: number, daysOpen: number) {
  if (consecutiveAbsences >= 10 || daysOpen >= 30) return { label: "Crítico", color: "destructive" as const, priority: 3, hex: "#F43F5E", bg: "bg-rose-500/10" };
  if (consecutiveAbsences >= 7 || daysOpen >= 15) return { label: "Alto", color: "destructive" as const, priority: 2, hex: "#F59E0B", bg: "bg-amber-500/10" };
  if (consecutiveAbsences >= 5 || daysOpen >= 7) return { label: "Médio", color: "default" as const, priority: 1, hex: "#6366F1", bg: "bg-indigo-500/10" };
  return { label: "Baixo", color: "secondary" as const, priority: 0, hex: "#10B981", bg: "bg-emerald-500/10" };
}

export default function BuscaAtivaPage() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const schoolId = profile?.school_id;
  const isSecretaria = isMasterRole(profile?.role);
  const { canCreate, canEdit } = usePermissions();
  const canManage = canCreate("busca_ativa") || canEdit("busca_ativa");

  const [filterStatus, setFilterStatus] = useState("all");
  const [filterUrgency, setFilterUrgency] = useState("all");
  const [filterSchool, setFilterSchool] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [newCaseDialog, setNewCaseDialog] = useState(false);
  const [newCaseForm, setNewCaseForm] = useState({ student_id: "", consecutive_absences: 3 });
  const [activeTab, setActiveTab] = useState("casos");
  const [studentSearch, setStudentSearch] = useState("");
  const [cadunicoResults, setCadunicoResults] = useState<Record<string, any>>({});
  const [checkingRisk, setCheckingRisk] = useState(false);
  const govCadunico = useGovApi("cadunico");

  const handleCadunicoCheck = async (caseId: string, cpf: string | null) => {
    if (!cpf) { toast.error("Aluno sem CPF cadastrado"); return; }
    const result = await govCadunico.invoke({ cpf: cpf.replace(/\D/g, "") });
    if (result.success) {
      setCadunicoResults(prev => ({ ...prev, [caseId]: result.data }));
      toast.success(`CadÚnico consultado (${result.source || "gov.br"})`);
    } else {
      toast.warning(result.error || "Não foi possível consultar CadÚnico");
    }
  };

  const { data: cases = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["busca-ativa-cases", schoolId, isSecretaria],
    queryFn: async () => {
      let query = supabase.from("busca_ativa_cases").select("*, students(full_name, cpf, guardian_phone, guardian_name, guardian_email, school_id, nis_number, schools(name))").order("opened_at", { ascending: false });
      if (!isSecretaria) query = query.eq("school_id", schoolId!);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: isSecretaria || !!schoolId,
  });

  const { data: actions = [] } = useQuery({
    queryKey: ["busca-ativa-actions", cases.map((c: any) => c.id).join(",")],
    queryFn: async () => {
      const caseIds = cases.map((c: any) => c.id);
      if (caseIds.length === 0) return [];
      const { data, error } = await supabase.from("busca_ativa_actions").select("*").in("case_id", caseIds).order("action_date", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: cases.length > 0,
  });

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (error) throw error;
      return data;
    },
    enabled: isSecretaria,
  });

  const { data: riskAnalysis = [] } = useQuery({
    queryKey: ["dropout-risk-analysis", schoolId],
    queryFn: async () => {
      let query = supabase.from("dropout_risk_analysis").select("*, students(full_name, schools(name))").order("risk_score", { ascending: false });
      if (!isSecretaria) query = query.eq("school_id", schoolId!);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!profile,
  });

  const { data: studentsForNewCase = [] } = useQuery({
    queryKey: ["students-for-busca-ativa", newCaseDialog],
    queryFn: async () => {
      let query = supabase.from("students").select("id, full_name, school_id, schools(name)").eq("is_active", true).order("full_name").limit(500);
      if (!isSecretaria && schoolId) query = query.eq("school_id", schoolId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: newCaseDialog,
  });

  const addAction = useMutation({
    mutationFn: async ({ caseId, actionType, description }: { caseId: string; actionType: string; description: string }) => {
      const { error } = await supabase.from("busca_ativa_actions").insert({ case_id: caseId, action_type: actionType, description: description || null, performed_by: profile?.id });
      if (error) throw error;
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["busca-ativa-actions"] });
      logAudit({ action: "INSERT", table_name: "busca_ativa_actions", module: "busca_ativa", new_values: { case_id: vars.caseId, action_type: vars.actionType } });
      toast.success("Ação registrada!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao registrar ação"),
  });

  const closeCase = useMutation({
    mutationFn: async ({ caseId, resolution }: { caseId: string; resolution: string }) => {
      const { error } = await supabase.from("busca_ativa_cases").update({ status: "Resolvido", closed_at: new Date().toISOString(), resolution }).eq("id", caseId);
      if (error) throw error;
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["busca-ativa-cases"] });
      logAudit({ action: "UPDATE", table_name: "busca_ativa_cases", record_id: vars.caseId, module: "busca_ativa", new_values: { status: "Resolvido", resolution: vars.resolution } });
      toast.success("Caso encerrado!");
    },
  });

  const createCase = useMutation({
    mutationFn: async () => {
      const student = studentsForNewCase.find((s: any) => s.id === newCaseForm.student_id);
      if (!student) throw new Error("Selecione um aluno");
      const { error } = await supabase.from("busca_ativa_cases").insert({ student_id: newCaseForm.student_id, school_id: (student as any).school_id, consecutive_absences: newCaseForm.consecutive_absences, status: "Aberto", created_by: profile?.id });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["busca-ativa-cases"] });
      logAudit({ action: "INSERT", table_name: "busca_ativa_cases", module: "busca_ativa", new_values: { student_id: newCaseForm.student_id } });
      setNewCaseDialog(false);
      setNewCaseForm({ student_id: "", consecutive_absences: 3 });
      toast.success("Caso aberto com sucesso!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao abrir caso"),
  });

  const handleCheckDropoutRisk = async () => {
    setCheckingRisk(true);
    try {
      // Chamando o novo worker de análise preditiva 
      const { data, error } = await supabase.functions.invoke("predictive-dropout-worker");
      if (error) throw error;
      
      toast.success(`Análise preditiva concluída! ${data?.results?.length || 0} alunos com risco detectado.`);
      queryClient.invalidateQueries({ queryKey: ["busca-ativa-cases"] });
      queryClient.invalidateQueries({ queryKey: ["dropout-risk-analysis"] });
    } catch (e: any) {
      toast.error(e.message || "Erro na análise preditiva");
    } finally {
      setCheckingRisk(false);
    }
  };

  // Computed metrics
  const openCases = cases.filter((c: any) => c.status === "Aberto" || c.status === "Em andamento");
  const resolvedCases = cases.filter((c: any) => c.status === "Resolvido");
  const criticalCases = openCases.filter((c: any) => {
    if (!c.opened_at) return false;
    const days = differenceInDays(new Date(), new Date(c.opened_at));
    return c.consecutive_absences >= 10 || days >= 30;
  });
  const avgAbsences = openCases.length > 0 ? Math.round(openCases.reduce((s: number, c: any) => s + (c.consecutive_absences || 0), 0) / openCases.length) : 0;
  const resolutionRate = cases.length > 0 ? Math.round((resolvedCases.length / cases.length) * 100) : 0;
  const avgResolutionDays = resolvedCases.length > 0
    ? Math.round(resolvedCases.reduce((s: number, c: any) => {
        if (!c.closed_at || !c.opened_at) return s;
        return s + differenceInDays(new Date(c.closed_at), new Date(c.opened_at));
      }, 0) / resolvedCases.length) : 0;

  const filteredCases = useMemo(() => {
    return cases.filter((c: any) => {
      if (filterStatus !== "all" && c.status !== filterStatus) return false;
      if (filterSchool !== "all" && c.school_id !== filterSchool) return false;
      if (filterUrgency !== "all") {
        if (!c.opened_at) return false;
        const days = differenceInDays(new Date(), new Date(c.opened_at));
        const urg = getUrgencyLevel(c.consecutive_absences, days);
        if (urg.label !== filterUrgency) return false;
      }
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const name = (c.students?.full_name || "").toLowerCase();
        const guardian = (c.students?.guardian_name || "").toLowerCase();
        const school = ((c.students as any)?.schools?.name || "").toLowerCase();
        if (!name.includes(term) && !guardian.includes(term) && !school.includes(term)) return false;
      }
      return true;
    });
  }, [cases, filterStatus, filterSchool, filterUrgency, searchTerm]);

  const sortedCases = [...filteredCases].sort((a: any, b: any) => {
    if (a.status === "Aberto" && b.status !== "Aberto") return -1;
    if (a.status !== "Aberto" && b.status === "Aberto") return 1;
    return (b.consecutive_absences || 0) - (a.consecutive_absences || 0);
  });

  const urgencyDistribution = useMemo(() => {
    const counts = { Crítico: 0, Alto: 0, Médio: 0, Baixo: 0 };
    openCases.forEach((c: any) => {
      if (!c.opened_at) return;
      const days = differenceInDays(new Date(), new Date(c.opened_at));
      const urg = getUrgencyLevel(c.consecutive_absences, days);
      counts[urg.label as keyof typeof counts]++;
    });
    return Object.entries(counts).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));
  }, [openCases]);

  const casesBySchool = useMemo(() => {
    const schoolMap = new Map<string, { open: number; resolved: number }>();
    cases.forEach((c: any) => {
      const schoolName = (c.students as any)?.schools?.name || "Sem escola";
      const entry = schoolMap.get(schoolName) || { open: 0, resolved: 0 };
      if (c.status === "Resolvido") entry.resolved++; else entry.open++;
      schoolMap.set(schoolName, entry);
    });
    return Array.from(schoolMap.entries())
      .map(([name, data]) => { const short = name.replace("E.M.E.F. ", ""); return { name: short.length > 20 ? short.slice(0, 18) + "…" : short, ...data }; })
      .sort((a, b) => (b.open + b.resolved) - (a.open + a.resolved)).slice(0, 8);
  }, [cases]);

  const actionTypeDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    actions.forEach((a: any) => { counts.set(a.action_type, (counts.get(a.action_type) || 0) + 1); });
    return Array.from(counts.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [actions]);

  const monthlyTrend = useMemo(() => {
    const months: { month: string; abertos: number; resolvidos: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(new Date(), i);
      const ms = startOfMonth(d);
      const me = startOfMonth(subMonths(new Date(), i - 1));
      const monthLabel = format(d, "MMM/yy");
      const opened = cases.filter((c: any) => { const od = new Date(c.opened_at); return od >= ms && od < me; }).length;
      const closed = cases.filter((c: any) => { if (!c.closed_at) return false; const cd = new Date(c.closed_at); return cd >= ms && cd < me; }).length;
      months.push({ month: monthLabel, abertos: opened, resolvidos: closed });
    }
    return months;
  }, [cases]);

  const handleConselhoTutelarPDF = (caseData: any) => {
    const caseActions = actions.filter((a: any) => a.case_id === caseData.id);
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const config = { title: "Notificação ao Conselho Tutelar", subtitle: "Aluno em situação de infrequência escolar — Art. 56, ECA", filename: `conselho_tutelar_${caseData.students?.full_name?.replace(/\s/g, "_") || "aluno"}.pdf`, municipio: "Santa Quitéria" };
    let y = drawStandardHeader(doc, config);
    const margin = 14;
    const pw = doc.internal.pageSize.getWidth();

    doc.setFillColor(245, 247, 250);
    doc.roundedRect(margin, y, pw - margin * 2, 32, 2, 2, "F");
    doc.setFontSize(10); doc.setFont("helvetica", "bold"); doc.setTextColor(27, 79, 114);
    doc.text("DADOS DO ALUNO", margin + 4, y + 6);
    doc.setFontSize(8); doc.setFont("helvetica", "normal"); doc.setTextColor(60, 60, 60);
    const studentName = caseData.students?.full_name || "—";
    const schoolName = (caseData.students as any)?.schools?.name || "—";
    doc.text(`Nome: ${studentName}`, margin + 4, y + 12);
    doc.text(`Escola: ${schoolName}`, margin + 4, y + 17);
    doc.text(`Responsável: ${caseData.students?.guardian_name || "—"}`, margin + 4, y + 22);
    doc.text(`Telefone: ${caseData.students?.guardian_phone || "—"}`, margin + 4, y + 27);
    doc.text(`Faltas Consecutivas: ${caseData.consecutive_absences}`, pw / 2, y + 12);
    doc.text(`Caso aberto em: ${format(new Date(caseData.opened_at), "dd/MM/yyyy")}`, pw / 2, y + 17);
    const daysOpen = differenceInDays(new Date(), new Date(caseData.opened_at));
    doc.text(`Dias em aberto: ${daysOpen}`, pw / 2, y + 22);
    const urgency = getUrgencyLevel(caseData.consecutive_absences, daysOpen);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(urgency.priority >= 2 ? 231 : 201, urgency.priority >= 2 ? 76 : 149, urgency.priority >= 2 ? 60 : 43);
    doc.text(`Nível de Urgência: ${urgency.label}`, pw / 2, y + 27);
    y += 36;

    doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.setTextColor(27, 79, 114);
    doc.text("FUNDAMENTAÇÃO LEGAL", margin, y); y += 5;
    doc.setFontSize(7.5); doc.setFont("helvetica", "normal"); doc.setTextColor(60, 60, 60);
    const legalText = [
      "Art. 56 do ECA (Lei 8.069/90): Os dirigentes de estabelecimentos de ensino fundamental comunicarão ao Conselho Tutelar os casos de:",
      "I - maus-tratos envolvendo seus alunos;",
      "II - reiteração de faltas injustificadas e de evasão escolar, esgotados os recursos escolares;",
      "III - elevados níveis de repetência.", "",
      "Art. 12 da LDB (Lei 9.394/96): Os estabelecimentos de ensino, respeitadas as normas comuns e as do seu sistema de ensino, terão a incumbência de:",
      "VIII - notificar ao Conselho Tutelar do Município a relação dos alunos que apresentem quantidade de faltas acima de 30% do percentual permitido em lei.",
    ];
    legalText.forEach(line => { doc.text(line, margin, y, { maxWidth: pw - margin * 2 }); y += line === "" ? 3 : 4; });
    y += 4;

    if (caseActions.length > 0) {
      doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.setTextColor(27, 79, 114);
      doc.text("AÇÕES REALIZADAS PELA ESCOLA", margin, y); y += 3;
      autoTable(doc, {
        startY: y, margin: { left: margin, right: margin },
        head: [["Data", "Tipo", "Descrição"]],
        body: caseActions.map((a: any) => [format(new Date(a.action_date), "dd/MM/yyyy"), a.action_type, a.description || "—"]),
        headStyles: { fillColor: [27, 79, 114], fontSize: 7 }, bodyStyles: { fontSize: 7 },
        alternateRowStyles: { fillColor: [245, 247, 250] },
      });
      y = (doc as any).lastAutoTable?.finalY + 6 || y + 30;
    }

    if (y > 240) { doc.addPage(); y = 30; }
    y += 10;
    doc.setDrawColor(100, 100, 100);
    doc.line(margin, y, margin + 70, y);
    doc.line(pw - margin - 70, y, pw - margin, y);
    doc.setFontSize(7); doc.setFont("helvetica", "normal"); doc.setTextColor(100, 100, 100);
    doc.text("Diretor(a) da Unidade Escolar", margin, y + 4);
    doc.text("Conselheiro(a) Tutelar", pw - margin - 70, y + 4);
    y += 10;
    doc.text(`${schoolName}, ${format(new Date(), "dd 'de' MMMM 'de' yyyy")}`, margin, y);
    drawStandardFooter(doc);
    doc.save(config.filename);
    toast.success("Notificação para Conselho Tutelar gerada em PDF");
  };

  const filteredStudents = studentsForNewCase.filter((s: any) => s.full_name.toLowerCase().includes(studentSearch.toLowerCase())).slice(0, 50);

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">
        {/* White-First Header Section */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5 mx-4 md:mx-0">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <SearchCode className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-indigo-100 text-indigo-600 border-indigo-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Proteção Social & Educação
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <Badge className="bg-rose-500 text-white border-none rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em]">
                  ECA Art. 56
              </Badge>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
              Busca Ativa <span className="text-indigo-600 italic">Escolar Digital</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic text-balance">
              Monitoramento preditivo e intervenção direta para garantia do direito à aprendizagem e combate à evasão.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
            <div className="flex bg-slate-50 p-1.5 rounded-2xl border border-primary/5 shadow-sm">
               <button 
                 title="Exportar Base de Dados"
                 onClick={() => {
                    const h = ["Aluno", "Escola", "Faltas", "Responsável", "Status", "Urgência"];
                    const r = cases.map((c: any) => {
                      const days = differenceInDays(new Date(), new Date(c.opened_at));
                      const urg = getUrgencyLevel(c.consecutive_absences, days);
                      return [c.students?.full_name, (c.students as any)?.schools?.name, c.consecutive_absences, c.students?.guardian_name, c.status, urg.label];
                    });
                    exportToCsv("busca_ativa.csv", h, r);
                  }} 
                 className="h-10 px-4 hover:bg-white rounded-xl transition-all text-indigo-600/60 hover:text-indigo-600 font-black text-[10px] uppercase tracking-widest flex items-center gap-2"
               >
                  <Download className="h-4 w-4" /> Exportar
               </button>
            </div>

            {canManage && (
              <div className="flex items-center gap-3">
                <Button 
                  variant="ghost" 
                  onClick={() => setNewCaseDialog(true)} 
                  className="h-12 bg-white/60 border border-primary/5 rounded-2xl px-6 text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all shadow-sm"
                >
                  <UserPlus className="h-4 w-4 mr-2" /> Caso Manual
                </Button>
                <Button 
                  onClick={handleCheckDropoutRisk} 
                  disabled={checkingRisk} 
                  className="h-12 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-indigo-100 transition-all px-8"
                >
                  {checkingRisk ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />} 
                  IA PREVENTIVA
                </Button>
              </div>
            )}
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-indigo-500/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <QueryStateHandler isLoading={isLoading} isError={isError} error={error} onRetry={refetch}>
          <div className="space-y-8">
            {/* KPI Monitoring Station Lucid Art */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 px-4 md:px-0">
              {[
                { title: "Casos Abertos", value: openCases.length, icon: AlertCircle, color: "rose" },
                { title: "Limite Crítico", value: criticalCases.length, icon: ShieldAlert, color: "rose" },
                { title: "Recuperados", value: resolvedCases.length, icon: CheckCircle, color: "emerald" },
                { title: "Ciclo Médio", value: `${avgResolutionDays}d`, icon: Clock, color: "indigo" },
                { title: "Resolução", value: `${resolutionRate}%`, icon: TrendingUp, color: "primary" },
                { title: "Média Faltas", value: `${avgAbsences}d`, icon: Info, color: "amber" }
              ].map((kpi, idx) => (
                <Card key={idx} className="border-none shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-8 group hover:bg-white transition-all overflow-hidden relative border border-primary/5">
                  <div className="flex flex-col items-center text-center gap-4 relative z-10">
                    <div className={cn("w-16 h-16 rounded-[1.5rem] flex items-center justify-center transition-all duration-700 group-hover:scale-110 group-hover:-rotate-6 shadow-sm", 
                      kpi.color === "rose" ? "bg-rose-50 text-rose-600" : 
                      kpi.color === "emerald" ? "bg-emerald-50 text-emerald-600" :
                      kpi.color === "amber" ? "bg-amber-50 text-amber-600" :
                      kpi.color === "indigo" ? "bg-indigo-50 text-indigo-600" : "bg-primary/10 text-primary")}>
                      <kpi.icon className="h-8 w-8" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] leading-none mb-2">{kpi.title}</p>
                      <p className="text-3xl font-black text-slate-950 tracking-tighter">{kpi.value}</p>
                    </div>
                  </div>
                  <div className={cn("absolute -right-6 -bottom-6 opacity-[0.03] pointer-events-none group-hover:scale-125 group-hover:rotate-12 transition-all duration-1000", 
                    kpi.color === "rose" ? "text-rose-500" : kpi.color === "emerald" ? "text-emerald-500" : "text-primary")}>
                     <kpi.icon className="h-24 w-24" />
                  </div>
                </Card>
              ))}
            </div>

            {/* Emergency Protocol Advanced Banner Lucid Art */}
            {criticalCases.length > 0 && (
              <div className="relative group mx-4 md:mx-0">
                <div className="absolute -inset-1 bg-gradient-to-r from-rose-600 to-rose-400 rounded-[3rem] blur-2xl opacity-20 group-hover:opacity-30 transition-all duration-1000"></div>
                <div className="relative bg-white/70 backdrop-blur-3xl border border-rose-500/10 p-10 rounded-[3rem] flex flex-col xl:flex-row items-center gap-10 shadow-premium overflow-hidden">
                  <div className="w-24 h-24 rounded-[2rem] bg-rose-600 flex items-center justify-center text-white shrink-0 shadow-2xl shadow-rose-600/30 relative z-10 overflow-hidden group-hover:scale-105 transition-transform duration-700">
                    <AlertTriangle className="h-10 w-10 animate-pulse relative z-10" />
                    <div className="absolute inset-0 bg-gradient-to-tr from-rose-700 to-rose-500 opacity-50"></div>
                    <Sparkles className="absolute -top-3 -right-3 h-8 w-8 text-rose-200/50 rotate-12" />
                  </div>
                  
                  <div className="space-y-3 flex-1 text-center xl:text-left relative z-10">
                    <div className="flex flex-wrap items-center justify-center xl:justify-start gap-3">
                      <Badge className="bg-rose-600 text-white border-none rounded-full px-4 h-6 text-[10px] font-black uppercase tracking-[0.2em]">Prioridade Máxima</Badge>
                      <span className="text-[10px] font-black text-rose-600 uppercase tracking-widest flex items-center gap-2">
                        <Zap className="h-3 w-3 fill-rose-600" /> Gatilho de Abandono Detectado
                      </span>
                    </div>
                    <h2 className="text-3xl font-black text-slate-950 tracking-tighter uppercase leading-tight">
                       Protocolo de <span className="text-rose-600">Alta Vulnerabilidade</span> Escolar
                    </h2>
                    <p className="text-sm text-slate-500 font-bold max-w-3xl leading-relaxed italic">
                       Detectamos <strong>{criticalCases.length} ocorrências</strong> de infrequência severa. A omissão de resposta administrativa fere o Art. 56 da Lei 8.069/90. É imperativa a notificação imediata ao Conselho Tutelar.
                    </p>
                  </div>
                  
                  <div className="shrink-0 flex flex-col sm:flex-row gap-4 relative z-10">
                    <Button variant="ghost" className="h-14 px-8 rounded-2xl bg-white border border-rose-500/10 text-rose-600 hover:bg-rose-600 hover:text-white text-[10px] font-black uppercase tracking-[0.2em] transition-all shadow-sm group/btn">
                       Visualizar Cluster 
                       <ChevronRight className="h-4 w-4 ml-2 group-hover/btn:translate-x-1 transition-transform" />
                    </Button>
                    <Button className="h-14 px-10 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black uppercase tracking-[0.3em] transition-all shadow-xl shadow-rose-200 active:scale-95">
                       Acionar Conselho Tutelar
                    </Button>
                  </div>
                  
                  {/* Decorative Elements */}
                  <ShieldAlert className="absolute -right-10 -bottom-10 h-64 w-64 text-rose-600/5 -rotate-12 pointer-events-none group-hover:scale-110 transition-transform duration-1000" />
                </div>
              </div>
            )}

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full px-4 md:px-0">
              <div className="overflow-x-auto pb-4 scrollbar-hide">
                <TabsList className="h-16 p-2 bg-white/70 backdrop-blur-md border border-primary/5 rounded-[2rem] inline-flex min-w-full sm:min-w-0 shadow-premium">
                  <TabsTrigger value="casos" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-10 text-[10px] font-black uppercase tracking-[0.2em] gap-3 transition-all flex-1 md:flex-none">
                    <History className="h-4 w-4" /> Dossier de Acompanhamento
                    <Badge className="ml-2 h-6 px-2 text-[10px] font-black bg-white text-indigo-600 border-none rounded-full shadow-sm">{sortedCases.length}</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="dashboard" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-10 text-[10px] font-black uppercase tracking-[0.2em] gap-3 transition-all flex-1 md:flex-none">
                    <BarChart3 className="h-4 w-4" /> Analítica da Rede
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <TabsContent value="dashboard">
                  <ActiveSearchDashboardTab
                    urgencyDistribution={urgencyDistribution}
                    monthlyTrend={monthlyTrend}
                    casesBySchool={casesBySchool}
                    actionTypeDistribution={actionTypeDistribution}
                    riskAnalysis={riskAnalysis}
                  />
                </TabsContent>

                <TabsContent value="casos" className="space-y-8">
                   {/* Search Glass Station Lucid Art */}
                   <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center bg-white/70 backdrop-blur-md p-6 rounded-[3rem] border border-primary/5 shadow-premium">
                      <div className="lg:col-span-9 relative group">
                         <Search className="absolute left-8 top-1/2 -translate-y-1/2 h-5 w-5 text-indigo-600/40 group-focus-within:text-indigo-600 transition-all duration-500" />
                         <Input 
                            placeholder="Motor de busca biunívoco: nome, CPF responsável ou NIS..." 
                            value={searchTerm} 
                            onChange={e => setSearchTerm(e.target.value)}
                            className="h-16 pl-16 bg-white border-primary/5 shadow-sm focus:ring-indigo-600/5 rounded-[1.5rem] font-bold text-xs transition-all placeholder:text-muted-foreground/40 hover:bg-slate-50"
                         />
                      </div>
                      <div className="lg:col-span-3">
                        <Button variant="ghost" className="w-full h-16 bg-white border border-primary/5 rounded-[1.5rem] px-8 text-[10px] font-black uppercase tracking-[0.3em] hover:bg-slate-50 transition-all flex gap-3 text-indigo-900/40 hover:text-indigo-600 shadow-sm">
                           <Filter className="h-5 w-5" /> Filtros Deep
                        </Button>
                      </div>
                   </div>

                  <ActiveSearchCasesTab
                    sortedCases={sortedCases}
                    actions={actions}
                    schools={schools}
                    isSecretaria={isSecretaria}
                    canManage={canManage}
                    filterStatus={filterStatus} setFilterStatus={setFilterStatus}
                    filterUrgency={filterUrgency} setFilterUrgency={setFilterUrgency}
                    filterSchool={filterSchool} setFilterSchool={setFilterSchool}
                    searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                    onAddAction={(caseId, actionType, description) => addAction.mutate({ caseId, actionType, description })}
                    onCloseCase={(caseId, resolution) => closeCase.mutate({ caseId, resolution })}
                    onConselhoTutelarPDF={handleConselhoTutelarPDF}
                    onCadunicoCheck={handleCadunicoCheck}
                    cadunicoResults={cadunicoResults}
                    cadunicoLoading={govCadunico.loading}
                    addActionPending={addAction.isPending}
                  />
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </QueryStateHandler>

        {/* White-First Footer Insight */}
        <div className="mt-16 p-12 rounded-[4rem] bg-white border border-primary/10 shadow-premium relative overflow-hidden group mx-4 md:mx-0">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
           <div className="relative z-10 flex flex-col md:flex-row items-center gap-12">
             <div className="w-28 h-28 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-premium relative shrink-0 group-hover:rotate-12 transition-transform duration-700">
                <Shield className="h-12 w-12 animate-pulse" />
             </div>
             <div className="space-y-4 text-center md:text-left">
                <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase leading-none">Observatório de Proteção à Aprendizagem</h3>
                <p className="text-sm text-slate-500 font-medium max-w-5xl leading-relaxed italic">
                   "Este protocolo utiliza heurísticas avançadas para detectar precocemente o risco de exclusão escolar. A integração com o CadÚnico e órgãos de proteção permite uma vigilância ativa e humanizada, assegurando que nenhum direito seja negligenciado na rede municipal de ensino."
                </p>
             </div>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
              <SearchCode className="h-64 w-64 text-indigo-600 group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>
    </PageTransition>
  );
}
