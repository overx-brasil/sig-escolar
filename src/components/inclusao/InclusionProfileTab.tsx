import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Plus, Search, Heart, Brain, Eye, Ear, Accessibility, Loader2, ShieldCheck, BadgeDollarSign, Users, Sparkles, CheckCircle2, AlertCircle } from "lucide-react";
import { cadunicoService, type CadUnicoResponse } from "@/services/gov/cadunicoService";
import { useGovApi } from "@/hooks/useGovApi";
import { logAudit } from "@/lib/auditLog";
import { format } from "date-fns";
import QueryStateHandler from "@/components/QueryStateHandler";

const DISABILITY_CATEGORIES = [
  "Intelectual", "Física", "Visual", "Auditiva", "Múltipla",
  "TEA", "TDAH", "Altas Habilidades", "Dislexia", "Discalculia", "Outro"
];

const MEDIATOR_TYPES = [
  "Profissional de Apoio", "Mediador Escolar", "Cuidador", "Intérprete LIBRAS", "Guia-Intérprete"
];

const COMMUNICATION_LEVELS = [
  "Verbal fluente", "Verbal limitado", "Não-verbal com CAA", "Não-verbal", "LIBRAS", "Leitura labial"
];

const MOBILITY_LEVELS = [
  "Independente", "Parcialmente dependente", "Cadeirante", "Dependente total"
];

const TEA_LEVELS = ["Nível 1 - Leve", "Nível 2 - Moderado", "Nível 3 - Severo"];

const SENSORY_OPTIONS = [
  "Som alto", "Luzes fortes", "Texturas", "Multidões", "Cheiros", "Toque", "Mudanças de rotina"
];

const categoryIcon = (cat: string) => {
  if (cat === "TEA" || cat === "TDAH") return <Brain className="h-3 w-3" />;
  if (cat === "Visual") return <Eye className="h-3 w-3" />;
  if (cat === "Auditiva") return <Ear className="h-3 w-3" />;
  if (cat === "Física" || cat === "Cadeirante") return <Accessibility className="h-3 w-3" />;
  return <Heart className="h-3 w-3" />;
};

const categoryColor = (cat: string): string => {
  const colors: Record<string, string> = {
    "TEA": "border-blue-100 text-blue-600 bg-blue-50",
    "TDAH": "border-purple-100 text-purple-600 bg-purple-50",
    "Visual": "border-amber-100 text-amber-600 bg-amber-50",
    "Auditiva": "border-cyan-100 text-cyan-600 bg-cyan-50",
    "Física": "border-rose-100 text-rose-600 bg-rose-50",
    "Intelectual": "border-emerald-100 text-emerald-600 bg-emerald-50",
    "Altas Habilidades": "border-yellow-100 text-yellow-600 bg-yellow-50",
  };
  return colors[cat] || "border-slate-100 text-slate-400 bg-slate-50";
};

const InclusionProfileTab = () => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const govPcd = useGovApi("pcd");
  const govBpc = useGovApi("bpc");
  const [pcdResults, setPcdResults] = useState<Record<string, any>>({});
  const [bpcChecking, setBpcChecking] = useState<string | null>(null);
  const [cadResults, setCadResults] = useState<Record<string, CadUnicoResponse>>({});
  const [cadLoading, setCadLoading] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [form, setForm] = useState({
    primary_diagnosis: "",
    diagnosis_cid: "",
    tea_support_level: "",
    disability_categories: [] as string[],
    needs_mediator: false,
    mediator_name: "",
    mediator_type: "",
    communication_level: "",
    mobility_level: "",
    sensory_sensitivities: [] as string[],
    calming_strategies: "",
    takes_medication_at_school: false,
    therapy_schedule: "",
    emergency_procedures: "",
    autonomy_notes: "",
  });

  const studentsQuery = useQuery({
    queryKey: ["students-pcd"],
    queryFn: async () => {
      const { data, error } = await supabase.from("students").select("id, full_name, cpf, has_disability, disability_type, school_id, schools(name)").eq("has_disability", true).order("full_name");
      if (error) throw error;
      return data || [];
    },
  });

  const allStudentsQuery = useQuery({
    queryKey: ["all-students-for-inclusion"],
    queryFn: async () => {
      const { data, error } = await supabase.from("students").select("id, full_name, school_id").eq("has_disability", true).order("full_name");
      if (error) throw error;
      return data || [];
    },
  });

  const profilesQuery = useQuery({
    queryKey: ["inclusion-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("student_inclusion_profiles").select("*");
      if (error) throw error;
      return data || [];
    },
  });

  const checkBpc = async (studentId: string, profileId?: string) => {
    const student = (studentsQuery.data || []).find((s: any) => s.id === studentId);
    const cpf = student?.cpf?.replace(/\D/g, "");
    if (!cpf) return;
    setBpcChecking(studentId);
    try {
      const result = await govBpc.invoke({ cpf });
      const bpcStatus = result.success ? (result.data?.beneficio_ativo ? "ativo" : "inativo") : (result.error?.includes("não configurada") ? "erro" : "nao_encontrado");
      const targetId = profileId || (profilesQuery.data || []).find((p: any) => p.student_id === studentId)?.id;
      if (targetId) {
        await supabase.from("student_inclusion_profiles").update({
          bpc_status: bpcStatus,
          bpc_verified_at: new Date().toISOString(),
          bpc_data: result.data || null,
        }).eq("id", targetId);
        queryClient.invalidateQueries({ queryKey: ["inclusion-profiles"] });
      }
      if (bpcStatus === "ativo") toast.success("BPC verificado: Benefício ativo");
      else if (bpcStatus === "inativo") toast.info("BPC: Sem benefício registrado");
      else toast.warning("BPC: Não foi possível verificar");
    } catch { toast.error("Erro ao consultar BPC"); } finally { setBpcChecking(null); }
  };

  const createMutation = useMutation({
    mutationFn: async (values: any) => {
      const { data, error } = await supabase.from("student_inclusion_profiles").insert({
        student_id: selectedStudentId,
        primary_diagnosis: values.primary_diagnosis,
        diagnosis_cid: values.diagnosis_cid || null,
        tea_support_level: values.tea_support_level || null,
        disability_categories: values.disability_categories,
        needs_mediator: values.needs_mediator,
        mediator_name: values.mediator_name || null,
        mediator_type: values.mediator_type || null,
        communication_level: values.communication_level || null,
        mobility_level: values.mobility_level || null,
        sensory_sensitivities: values.sensory_sensitivities,
        calming_strategies: values.calming_strategies || null,
        takes_medication_at_school: values.takes_medication_at_school,
        therapy_schedule: values.therapy_schedule || null,
        emergency_procedures: values.emergency_procedures || null,
        autonomy_notes: values.autonomy_notes || null,
        last_updated_by: profile?.id,
      }).select("id").single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["inclusion-profiles"] });
      logAudit({ action: "INSERT", table_name: "student_inclusion_profiles" });
      toast.success("Perfil de inclusão criado com sucesso");
      setDialogOpen(false);
      if (selectedStudentId && data?.id) checkBpc(selectedStudentId, data.id);
      resetForm();
    },
    onError: (e: any) => toast.error(e.message),
  });

  const resetForm = () => {
    setSelectedStudentId("");
    setForm({
      primary_diagnosis: "", diagnosis_cid: "", tea_support_level: "",
      disability_categories: [], needs_mediator: false, mediator_name: "",
      mediator_type: "", communication_level: "", mobility_level: "",
      sensory_sensitivities: [], calming_strategies: "",
      takes_medication_at_school: false, therapy_schedule: "",
      emergency_procedures: "", autonomy_notes: "",
    });
  };

  const toggleCategory = (cat: string) => {
    setForm(f => ({
      ...f,
      disability_categories: f.disability_categories.includes(cat) ? f.disability_categories.filter(c => c !== cat) : [...f.disability_categories, cat],
    }));
  };

  const toggleSensory = (s: string) => {
    setForm(f => ({
      ...f,
      sensory_sensitivities: f.sensory_sensitivities.includes(s) ? f.sensory_sensitivities.filter(x => x !== s) : [...f.sensory_sensitivities, s],
    }));
  };

  const students = studentsQuery.data || [];
  const profiles = profilesQuery.data || [];
  const profileMap = new Map(profiles.map((p: any) => [p.student_id, p]));
  const filtered = students.filter((s: any) => s.full_name?.toLowerCase().includes(search.toLowerCase()));
  const existingIds = new Set(profiles.map((p: any) => p.student_id));
  const availableStudents = (allStudentsQuery.data || []).filter((s: any) => !existingIds.has(s.id));

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <div className="bg-white/50 backdrop-blur-xl rounded-[3rem] p-10 border border-slate-200/50 flex flex-col md:flex-row items-center justify-between gap-8 shadow-xl">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-100">
            <Heart className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-black text-slate-950 tracking-tighter uppercase">Perfis de Inclusão</h3>
            <p className="text-[10px] font-bold text-indigo-600/60 uppercase tracking-widest leading-none italic">Gerenciamento Individualizado e Validação Federal</p>
          </div>
        </div>
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input placeholder="Buscar por nome do aluno..." value={search} onChange={e => setSearch(e.target.value)} className="pl-12 h-14 rounded-2xl border-slate-100 bg-white/80 focus:bg-white shadow-sm transition-all" />
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="h-14 px-8 rounded-2xl bg-slate-950 hover:bg-slate-800 text-white font-black text-[10px] uppercase tracking-widest shadow-xl transition-all active:scale-95 gap-2">
                <Plus className="h-4 w-4" /> Novo Perfil
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl rounded-[3rem] border-none shadow-2xl bg-white/95 backdrop-blur-2xl p-0 overflow-hidden">
               <div className="p-10 max-h-[85vh] overflow-y-auto custom-scrollbar space-y-8">
                <DialogHeader>
                   <div className="flex items-center gap-4 mb-2">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-100"><Sparkles className="h-6 w-6" /></div>
                      <div className="space-y-0.5">
                         <DialogTitle className="text-2xl font-black text-slate-950 tracking-tighter uppercase leading-none">Novo Prontuário</DialogTitle>
                         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">Preenchimento de dados biopsicossociais</p>
                      </div>
                   </div>
                </DialogHeader>

                <div className="space-y-8">
                  <div className="space-y-3">
                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Aluno PcD *</Label>
                    <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                      <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50"><SelectValue placeholder="Selecione o aluno na base..." /></SelectTrigger>
                      <SelectContent className="rounded-xl border-none shadow-premium">
                        {availableStudents.map((s: any) => <SelectItem key={s.id} value={s.id} className="text-xs font-bold uppercase">{s.full_name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Diagnóstico Principal *</Label>
                      <Input value={form.primary_diagnosis} onChange={e => setForm(f => ({ ...f, primary_diagnosis: e.target.value }))} className="h-12 rounded-xl border-slate-100 bg-slate-50" placeholder="Ex: Transtorno do Espectro Autista" />
                    </div>
                    <div className="space-y-3">
                      <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">CID-10 / CID-11</Label>
                      <Input value={form.diagnosis_cid} onChange={e => setForm(f => ({ ...f, diagnosis_cid: e.target.value }))} className="h-12 rounded-xl border-slate-100 bg-slate-50 uppercase" placeholder="Ex: F84.0" />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Categorias de Deficiência</Label>
                    <div className="flex flex-wrap gap-2">
                      {DISABILITY_CATEGORIES.map(cat => (
                        <Badge key={cat} variant={form.disability_categories.includes(cat) ? "default" : "outline"} className={`cursor-pointer rounded-xl px-4 py-1.5 text-[9px] font-bold uppercase tracking-widest transition-all ${form.disability_categories.includes(cat) ? "bg-indigo-600 border-none shadow-lg shadow-indigo-100" : "border-slate-100 hover:bg-slate-50 text-slate-400"}`} onClick={() => toggleCategory(cat)}>
                          {categoryIcon(cat)} <span className="ml-2">{cat}</span>
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Comunicação</Label>
                      <Select value={form.communication_level} onValueChange={v => setForm(f => ({ ...f, communication_level: v }))}>
                        <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50"><SelectValue placeholder="Nível de fala..." /></SelectTrigger>
                        <SelectContent className="rounded-xl border-none shadow-premium">{COMMUNICATION_LEVELS.map(l => <SelectItem key={l} value={l} className="text-xs font-bold uppercase">{l}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-3">
                      <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Mobilidade</Label>
                      <Select value={form.mobility_level} onValueChange={v => setForm(f => ({ ...f, mobility_level: v }))}>
                        <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50"><SelectValue placeholder="Independência..." /></SelectTrigger>
                        <SelectContent className="rounded-xl border-none shadow-premium">{MOBILITY_LEVELS.map(l => <SelectItem key={l} value={l} className="text-xs font-bold uppercase">{l}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-[2rem] p-6 space-y-6 border border-slate-100">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label className="text-sm font-black text-slate-900 uppercase tracking-tighter">Apoio Especializado</Label>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Necessita de mediador ou cuidador escolar</p>
                      </div>
                      <Switch checked={form.needs_mediator} onCheckedChange={v => setForm(f => ({ ...f, needs_mediator: v }))} className="data-[state=checked]:bg-indigo-600" />
                    </div>
                    {form.needs_mediator && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in slide-in-from-top-2">
                        <Input value={form.mediator_name} onChange={e => setForm(f => ({ ...f, mediator_name: e.target.value }))} className="h-10 rounded-xl bg-white" placeholder="Nome do profissional" />
                        <Select value={form.mediator_type} onValueChange={v => setForm(f => ({ ...f, mediator_type: v }))}>
                          <SelectTrigger className="h-10 rounded-xl bg-white"><SelectValue placeholder="Tipo de apoio" /></SelectTrigger>
                          <SelectContent className="rounded-xl border-none">{MEDIATOR_TYPES.map(t => <SelectItem key={t} value={t} className="text-xs font-bold uppercase">{t}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Sensibilidades Sensoriais</Label>
                    <div className="flex flex-wrap gap-2">
                      {SENSORY_OPTIONS.map(s => (
                        <Badge key={s} variant={form.sensory_sensitivities.includes(s) ? "default" : "outline"} className={`cursor-pointer rounded-xl px-4 py-1.5 text-[9px] font-bold uppercase tracking-widest transition-all ${form.sensory_sensitivities.includes(s) ? "bg-rose-600 border-none shadow-lg shadow-rose-100" : "border-slate-100 hover:bg-slate-50 text-slate-400"}`} onClick={() => toggleSensory(s)}>{s}</Badge>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Procedimentos de Emergência</Label>
                    <Textarea value={form.emergency_procedures} onChange={e => setForm(f => ({ ...f, emergency_procedures: e.target.value }))} rows={3} className="rounded-[2rem] border-slate-100 bg-slate-50 focus-visible:ring-indigo-500/20 italic text-sm" placeholder="Instruções vitais em caso de crise ou emergência médica..." />
                  </div>

                  <div className="flex gap-4 pt-6">
                     <Button variant="ghost" onClick={() => setDialogOpen(false)} className="h-14 rounded-2xl flex-1 text-slate-400 font-black text-[10px] uppercase tracking-widest">Cancelar</Button>
                     <Button className="h-14 rounded-2xl flex-[2] bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-widest shadow-xl shadow-indigo-100 transition-all active:scale-95" disabled={!selectedStudentId || !form.primary_diagnosis || createMutation.isPending} onClick={() => createMutation.mutate(form)}>
                       {createMutation.isPending ? "Salvando..." : "Finalizar Perfil"} <CheckCircle2 className="h-4 w-4 ml-2" />
                     </Button>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <QueryStateHandler isLoading={studentsQuery.isLoading || profilesQuery.isLoading} isError={!!studentsQuery.error || !!profilesQuery.error} isEmpty={filtered.length === 0} emptyMessage="Nenhum aluno PcD encontrado">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((student: any) => {
            const inc = profileMap.get(student.id);
            const pcdData = pcdResults[student.id];
            const cadData = cadResults[student.id];

            return (
              <Card key={student.id} className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[3rem] overflow-hidden group hover:bg-white transition-all duration-500 flex flex-col">
                <CardHeader className="p-8 pb-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-600 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors shrink-0"><Users className="h-6 w-6" /></div>
                    <div className="min-w-0">
                      <CardTitle className="text-lg font-black text-slate-950 tracking-tighter uppercase truncate">{student.full_name}</CardTitle>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{(student as any).schools?.name}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-8 pt-4 flex-1 space-y-6">
                  {inc ? (
                    <>
                      <div className="space-y-3">
                         <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Diagnóstico</span>
                            {inc.diagnosis_cid && <Badge variant="outline" className="text-[8px] font-black border-slate-100 text-slate-500">{inc.diagnosis_cid}</Badge>}
                         </div>
                         <p className="text-sm font-bold text-slate-900 leading-tight">{inc.primary_diagnosis}</p>
                         <div className="flex flex-wrap gap-2 pt-1">
                            {(inc.disability_categories || []).map((cat: string) => (
                              <Badge key={cat} className={`rounded-full px-3 py-0.5 text-[8px] font-black uppercase tracking-widest border-none ${categoryColor(cat)}`}>
                                {categoryIcon(cat)} <span className="ml-1.5">{cat}</span>
                              </Badge>
                            ))}
                         </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 py-4 border-y border-slate-50">
                         <div className="space-y-1">
                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Mediador</span>
                            <p className="text-[10px] font-black text-slate-900 truncate uppercase">{inc.needs_mediator ? (inc.mediator_name || "Vinculado") : "N/A"}</p>
                         </div>
                         <div className="space-y-1 text-right">
                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Comunicação</span>
                            <p className="text-[10px] font-black text-slate-900 uppercase">{inc.communication_level || "Não inf."}</p>
                         </div>
                      </div>

                      <div className="space-y-3">
                         <div className="flex items-center justify-between">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Monitoramento Federal</span>
                            <div className="flex gap-1">
                               {inc.bpc_status === "ativo" && <Badge className="bg-emerald-500 text-white border-none text-[8px] font-black animate-pulse">BPC OK</Badge>}
                               {pcdData?.cadastrado && <Badge className="bg-blue-500 text-white border-none text-[8px] font-black">FEDERAL OK</Badge>}
                            </div>
                         </div>
                         
                         <div className="space-y-2">
                            <Button variant="ghost" size="sm" className="w-full justify-start h-10 rounded-xl bg-slate-50 hover:bg-slate-100 text-[9px] font-black uppercase tracking-widest text-slate-600 gap-3 px-4" onClick={async () => {
                               const cpf = student.cpf?.replace(/\D/g, "");
                               if (!cpf) { toast.error("Aluno sem CPF cadastrado"); return; }
                               const result = await govPcd.invoke({ cpf });
                               if (result.success) { setPcdResults(prev => ({ ...prev, [student.id]: result.data })); toast.success("Base Federal Validada"); }
                               else toast.warning(result.error || "Dados não encontrados");
                            }} disabled={govPcd.loading}>
                               {govPcd.loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} Consultar Base PcD
                            </Button>
                            
                            <Button variant="ghost" size="sm" className="w-full justify-start h-10 rounded-xl bg-slate-50 hover:bg-slate-100 text-[9px] font-black uppercase tracking-widest text-slate-600 gap-3 px-4" onClick={() => {
                               const cpf = student.cpf?.replace(/\D/g, "");
                               if (!cpf) { toast.error("Aluno sem CPF cadastrado"); return; }
                               checkBpc(student.id);
                            }} disabled={bpcChecking === student.id}>
                               {bpcChecking === student.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <BadgeDollarSign className="h-4 w-4" />} Verificar Benefício BPC
                            </Button>
                         </div>
                      </div>

                      {(pcdData || cadData) && (
                        <div className="p-5 rounded-[2rem] bg-emerald-50/50 border border-emerald-100/50 space-y-3 animate-in zoom-in-95 duration-500">
                           <div className="flex items-center gap-2 text-emerald-600">
                              <CheckCircle2 className="h-4 w-4" />
                              <span className="text-[10px] font-black uppercase tracking-tighter">Dados Externos Sincronizados</span>
                           </div>
                           {pcdData && <div className="text-[9px] font-bold text-emerald-800/80 leading-relaxed italic border-l-2 border-emerald-200 pl-3">CID Federal: {pcdData.cid || "S/ CID"} | {pcdData.tipo_deficiencia || "Deficiência Confirmada"}</div>}
                           {cadData && <div className="text-[9px] font-bold text-emerald-800/80 leading-relaxed italic border-l-2 border-emerald-200 pl-3">{cadData.beneficiario_bolsa_familia ? "✓ Família Beneficiária Bolsa Família" : "✓ Inscrito no CadÚnico"} | {cadData.faixa_renda_per_capita?.descricao}</div>}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center py-10 text-center space-y-4">
                       <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center text-slate-300"><AlertCircle className="h-6 w-6" /></div>
                       <div className="space-y-1">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Perfil Inexistente</p>
                          <p className="text-xs font-bold text-slate-300 italic px-8">Nenhum dado pedagógico ou biopsicossocial cadastrado.</p>
                       </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </QueryStateHandler>
    </div>
  );
};

export default InclusionProfileTab;
