import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Sparkles, FileText, CheckCircle, Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { exportToPdf } from "@/lib/exportPdf";

const REPORT_TYPES = [
  { value: "parecer_descritivo_bimestral", label: "Parecer Descritivo Bimestral" },
  { value: "relatorio_desenvolvimento_pcd", label: "Relatório de Desenvolvimento PcD" },
  { value: "parecer_aee", label: "Parecer AEE" },
  { value: "relatorio_adaptacao_curricular", label: "Relatório de Adaptação Curricular" },
  { value: "laudo_encaminhamento_saude", label: "Laudo de Encaminhamento (Saúde)" },
  { value: "relatorio_busca_ativa", label: "Relatório de Busca Ativa" },
  { value: "parecer_conselho_classe", label: "Parecer do Conselho de Classe" },
  { value: "relatorio_socioemocional", label: "Relatório Socioemocional" },
  { value: "relatorio_altas_habilidades", label: "Relatório Altas Habilidades/Superdotação" },
];

export default function AIReportGenerator() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [reportType, setReportType] = useState("");
  const [aiDraft, setAiDraft] = useState("");
  const [editedText, setEditedText] = useState("");
  const [reportId, setReportId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const { data: students = [] } = useQuery({
    queryKey: ["ai-report-students"],
    queryFn: async () => {
      const { data, error } = await supabase.from("students").select("id, full_name, school_id, has_disability, disability_type, schools(name)").eq("has_disability", true).order("full_name");
      if (error) throw error;
      return (data || []).filter(s => s.id && String(s.id).trim() !== "");
    },
  });

  const { data: savedReports = [] } = useQuery({
    queryKey: ["ai-generated-reports"],
    queryFn: async () => {
      const { data, error } = await supabase.from("ai_generated_reports").select("*, students(full_name)").order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data || [];
    },
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      if (!selectedStudent || !reportType) throw new Error("Selecione aluno e tipo");
      setGenerating(true);
      const student = students.find((s: any) => s.id === selectedStudent) as any;

      // Collect student data
      const [gradesRes, attendanceRes, peiRes, goalsRes, aeeRes, profileRes] = await Promise.all([
        supabase.from("grades").select("*").eq("student_id", selectedStudent).order("evaluation_period"),
        supabase.from("attendance").select("status").eq("student_id", selectedStudent),
        supabase.from("pei_plans").select("*").eq("student_id", selectedStudent).eq("status", "Ativo"),
        supabase.from("pei_goals").select("*").in("pei_id", (await supabase.from("pei_plans").select("id").eq("student_id", selectedStudent)).data?.map((p: any) => p.id) || []),
        supabase.from("aee_sessions").select("*").eq("student_id", selectedStudent).order("session_date", { ascending: false }).limit(10),
        supabase.from("student_inclusion_profiles").select("*").eq("student_id", selectedStudent).maybeSingle(),
      ]);

      const grades = gradesRes.data || [];
      const attendance = attendanceRes.data || [];
      const peis = peiRes.data || [];
      const goals = goalsRes.data || [];
      const sessions = aeeRes.data || [];
      const profile = profileRes.data;

      const presentCount = attendance.filter((a: any) => a.status === "Presente").length;
      const freqPct = attendance.length > 0 ? Math.round((presentCount / attendance.length) * 100) : 0;

      const inputData = {
        student_name: student?.full_name,
        school_name: student?.schools?.name,
        disability_type: student?.disability_type,
        diagnosis: profile?.primary_diagnosis,
        tea_level: profile?.tea_support_level,
        frequency_pct: freqPct,
        grades_count: grades.length,
        pei_active: peis.length > 0,
        goals_total: goals.length,
        goals_achieved: goals.filter((g: any) => g.progress_status === "alcançada").length,
        aee_sessions: sessions.length,
        aee_present: sessions.filter((s: any) => s.attendance_status === "Presente").length,
      };

      // Call edge function
      const { data, error } = await supabase.functions.invoke("generate-ai-report", {
        body: {
          student_id: selectedStudent,
          report_type: reportType,
          input_data: inputData,
          student_name: student?.full_name,
          school_name: student?.schools?.name,
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      setAiDraft(data.ai_draft || "");
      setEditedText(data.ai_draft || "");
      setReportId(data.report_id || null);
      setGenerating(false);
      toast.success("Parecer gerado pela IA — revise antes de aprovar");
    },
    onError: (e: any) => {
      setGenerating(false);
      toast.error(e.message || "Erro ao gerar parecer");
    },
  });

  const approveMutation = useMutation({
    mutationFn: async () => {
      if (!reportId) throw new Error("Relatório não encontrado");
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("ai_generated_reports").update({
        human_edited_text: editedText,
        edited_by: user?.id || null,
        edited_at: new Date().toISOString(),
        status: "aprovado",
        approved_by: user?.id || null,
        approved_at: new Date().toISOString(),
      }).eq("id", reportId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ai-generated-reports"] });
      toast.success("Parecer aprovado!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const handleExportPdf = () => {
    const student = students.find((s: any) => s.id === selectedStudent) as any;
    const typeLabel = REPORT_TYPES.find(r => r.value === reportType)?.label || reportType;
    exportToPdf({
      title: typeLabel,
      subtitle: `${student?.full_name} — ${student?.schools?.name || ""}`,
      filename: `parecer-${student?.full_name?.replace(/\s+/g, "-").toLowerCase()}.pdf`,
      headers: [""],
      rows: editedText.split("\n").filter(Boolean).map(line => [line]),
      summary: [{ label: "Gerado por", value: "IA + Revisão Humana" }],
    });
    toast.success("PDF exportado");
  };

  const typeLabel = (v: string) => REPORT_TYPES.find(r => r.value === v)?.label || v;
  const statusColor = (s: string) => s === "aprovado" ? "default" : s === "revisado" ? "secondary" : "outline";

  return (
    <div className="max-w-7xl mx-auto px-4 space-y-10 animate-in fade-in duration-700">
      <div className="bg-white/70 backdrop-blur-xl rounded-[3rem] p-10 border border-slate-200/50 flex flex-col md:flex-row items-center justify-between gap-8 shadow-xl">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-500 flex items-center justify-center text-white shadow-lg shadow-amber-100">
            <Sparkles className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-black text-slate-950 tracking-tighter uppercase">Inteligência Pedagógica</h3>
            <p className="text-[10px] font-bold text-amber-600/60 uppercase tracking-widest leading-none italic">Geração de Laudos e Pareceres Especializados</p>
          </div>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="h-14 rounded-2xl bg-slate-950 hover:bg-slate-800 text-white font-black text-[10px] uppercase tracking-widest px-10 shadow-xl transition-all active:scale-95">
              <Sparkles className="h-4 w-4 mr-2" /> Novo Parecer IA
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto rounded-[3rem] border-none shadow-2xl bg-white/95 backdrop-blur-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black text-slate-950 tracking-tighter uppercase">Motor de Inteligência SigEscolar</DialogTitle>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none italic">A IA analisará o histórico do aluno para sugerir um rascunho técnico</p>
            </DialogHeader>
            <div className="space-y-8 py-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Aluno PcD *</Label>
                  <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                    <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50 focus:ring-indigo-500/20">
                      <SelectValue placeholder="Selecione o aluno" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-none shadow-premium">
                      {students.filter((s: any) => s.id).map((s: any) => <SelectItem key={s.id} value={s.id} className="text-xs font-bold uppercase">{s.full_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Tipo de Parecer *</Label>
                  <Select value={reportType} onValueChange={setReportType}>
                    <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50 focus:ring-indigo-500/20">
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-none shadow-premium">
                      {REPORT_TYPES.map(r => <SelectItem key={r.value} value={r.value} className="text-xs font-bold uppercase">{r.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {!aiDraft && (
                <Button 
                  onClick={() => generateMutation.mutate()} 
                  disabled={generating || !selectedStudent || !reportType} 
                  className="w-full h-16 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-100"
                >
                  {generating ? <><Loader2 className="h-5 w-5 mr-2 animate-spin" />Processando Dados do Aluno...</> : <><Sparkles className="h-5 w-5 mr-2" />Gerar Rascunho Estruturado</>}
                </Button>
              )}

              {aiDraft && (
                <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                  <div className="rounded-[2rem] border-2 border-dashed border-indigo-100 bg-indigo-50/30 p-8">
                    <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <FileText className="h-4 w-4" /> Rascunho Sugerido (Editável)
                    </p>
                    <Textarea 
                      value={editedText} 
                      onChange={e => setEditedText(e.target.value)} 
                      rows={12} 
                      className="font-medium text-sm text-slate-800 leading-relaxed bg-transparent border-none focus-visible:ring-0 resize-none p-0" 
                    />
                  </div>
                  <div className="flex gap-4">
                    <Button 
                      onClick={() => approveMutation.mutate()} 
                      disabled={approveMutation.isPending} 
                      className="flex-1 h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] uppercase tracking-widest shadow-lg shadow-emerald-100"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />Aprovar e Salvar
                    </Button>
                    <Button variant="outline" onClick={handleExportPdf} className="h-14 rounded-2xl border-slate-200 text-slate-600 font-black text-[10px] uppercase tracking-widest px-8">
                      <FileText className="h-4 w-4 mr-2" />PDF
                    </Button>
                    <Button variant="ghost" onClick={() => { setAiDraft(""); setEditedText(""); setReportId(null); }} className="h-14 rounded-2xl text-slate-400 font-black text-[10px] uppercase tracking-widest">Descartar</Button>
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Saved reports gallery */}
      {savedReports.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedReports.map((r: any) => (
            <Card key={r.id} className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] p-6 group hover:bg-white transition-all overflow-hidden relative border border-primary/5">
              <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                <FileText className="h-12 w-12 text-slate-400" />
              </div>
              <CardHeader className="p-0 mb-6">
                <Badge variant={statusColor(r.status)} className="rounded-full px-3 py-0.5 text-[8px] font-black uppercase tracking-widest mb-3">
                  {r.status}
                </Badge>
                <CardTitle className="text-base font-black text-slate-950 tracking-tighter uppercase truncate pr-8">{r.students?.full_name || "—"}</CardTitle>
                <p className="text-[10px] font-bold text-indigo-600/60 uppercase tracking-widest italic truncate">{typeLabel(r.report_type)}</p>
              </CardHeader>
              <CardContent className="p-0">
                <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    {r.created_at ? format(new Date(r.created_at), "dd/MM/yyyy") : ""}
                  </span>
                  <Button variant="ghost" size="sm" className="h-8 w-8 rounded-lg hover:bg-indigo-50 text-indigo-600">
                    <FileText className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {savedReports.length === 0 && (
        <div className="py-20 flex flex-col items-center justify-center opacity-20">
           <Sparkles className="h-12 w-12 mb-4" />
           <p className="text-[10px] font-black uppercase tracking-[0.2em]">Nenhum parecer gerado recentemente</p>
        </div>
      )}
    </div>
  );
}
