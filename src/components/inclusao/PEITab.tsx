import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, FileText, Target, ChevronLeft, ChevronRight, Check, Search, Sparkles, Brain, Scale, Users, LayoutDashboard } from "lucide-react";
import { logAudit } from "@/lib/auditLog";
import QueryStateHandler from "@/components/QueryStateHandler";

const STRATEGIES = [
  "Rotina visual", "Antecipação de mudanças", "Suporte visual para instruções",
  "Tempo adicional para atividades", "Redução de estímulos", "Pareamento com colega tutor",
  "Fragmentação de comandos", "Uso de timer visual", "Ambiente calmo para avaliações",
  "Reforço positivo", "Comunicação alternativa", "Material concreto/manipulável",
  "Pausas sensoriais", "Agenda visual do dia"
];

const GOAL_AREAS = [
  "Acadêmica - Língua Portuguesa", "Acadêmica - Matemática", "Acadêmica - Outras disciplinas",
  "Comunicação e Linguagem", "Interação Social", "Comportamento e Autorregulação",
  "Autonomia e Vida Diária", "Motor - Coordenação Fina", "Motor - Coordenação Grossa",
  "Sensorial", "Cognitiva", "Socioemocional"
];

const ADAPTATION_TYPES = ["Conteúdo", "Metodologia", "Avaliação", "Tempo", "Material", "Objetivo"];

const STATUS_CONFIG: Record<string, { label: string; icon: any; color: string; dot: string }> = {
  rascunho: { label: "Rascunho", icon: FileText, color: "text-blue-600 bg-blue-50 border-blue-100", dot: "bg-blue-400" },
  em_revisao: { label: "Em Revisão", icon: Search, color: "text-amber-600 bg-amber-50 border-amber-100", dot: "bg-amber-400" },
  ativo: { label: "Ativo", icon: Check, color: "text-emerald-600 bg-emerald-50 border-emerald-100", dot: "bg-emerald-400" },
  encerrado: { label: "Encerrado", icon: Scale, color: "text-slate-400 bg-slate-50 border-slate-100", dot: "bg-slate-300" },
};

const PROGRESS_COLORS: Record<string, string> = {
  não_iniciada: "text-slate-400",
  em_andamento: "text-blue-600",
  avançando: "text-indigo-600",
  estagnada: "text-rose-600",
  alcançada: "text-emerald-600",
  reformulada: "text-purple-600",
};

interface Adaptation { subject: string; type: string; description: string; }
interface GoalDraft { area: string; description: string; baseline: string; target: string; timeframe: string; responsible: string; linked_bncc_code: string; }

const STEP_LABELS = ["Identificação", "Perfil do Aluno", "Avaliação Inicial", "Adaptações Curriculares", "Metas SMART", "Finalização"];

const PEITab = () => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [selectedPeiId, setSelectedPeiId] = useState<string | null>(null);
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");

  // Wizard form state
  const [form, setForm] = useState({
    student_id: "", semester: "1",
    learning_style: "",
    initial_assessment: "", strengths: "", barriers: "",
    family_observations: "", family_meeting_date: "",
    next_review_date: "", pedagogical_strategies: [] as string[],
  });
  const [adaptations, setAdaptations] = useState<Adaptation[]>([]);
  const [goalDrafts, setGoalDrafts] = useState<GoalDraft[]>([{ area: "", description: "", baseline: "", target: "", timeframe: "", responsible: "", linked_bncc_code: "" }]);
  const [bnccSearch, setBnccSearch] = useState("");

  const bnccSkillsQuery = useQuery({
    queryKey: ["bncc-skills-for-pei"],
    queryFn: async () => {
      const { data, error } = await supabase.from("bncc_skills").select("code, skill_description").eq("is_active", true).order("code");
      if (error) throw error;
      return data || [];
    },
  });

  const [goalForm, setGoalForm] = useState({
    area: "", goal_description: "", baseline: "", target: "", timeframe: "", responsible_professional: "",
  });

  const studentsQuery = useQuery({
    queryKey: ["students-pcd-for-pei"],
    queryFn: async () => {
      const { data, error } = await supabase.from("students").select("id, full_name, school_id, disability_type, schools(name)").eq("has_disability", true).order("full_name");
      if (error) throw error;
      return (data || []).filter(s => s.id && String(s.id).trim() !== "");
    },
  });

  const profilesQuery = useQuery({
    queryKey: ["inclusion-profiles-for-pei"],
    queryFn: async () => {
      const { data, error } = await supabase.from("student_inclusion_profiles").select("*");
      if (error) throw error;
      return data || [];
    },
  });

  const peiQuery = useQuery({
    queryKey: ["pei-plans"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pei_plans").select("*, students(full_name, disability_type), schools(name)").order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const goalsQuery = useQuery({
    queryKey: ["pei-goals", selectedPeiId],
    queryFn: async () => {
      if (!selectedPeiId) return [];
      const { data, error } = await supabase.from("pei_goals").select("*").eq("pei_id", selectedPeiId).order("sort_order");
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedPeiId,
  });

  const profileMap = useMemo(() => new Map((profilesQuery.data || []).map((p: any) => [p.student_id, p])), [profilesQuery.data]);

  const selectedStudent = useMemo(() => (studentsQuery.data || []).find((s: any) => s.id === form.student_id), [studentsQuery.data, form.student_id]);
  const selectedProfile = useMemo(() => profileMap.get(form.student_id), [profileMap, form.student_id]);

  const createPeiMutation = useMutation({
    mutationFn: async () => {
      const student = selectedStudent as any;
      const { data: pei, error } = await supabase.from("pei_plans").insert({
        student_id: form.student_id,
        school_id: student?.school_id || "",
        academic_year: 2026,
        semester: parseInt(form.semester),
        initial_assessment: form.initial_assessment,
        strengths: form.strengths,
        barriers: form.barriers,
        learning_style: form.learning_style || null,
        pedagogical_strategies: form.pedagogical_strategies,
        family_observations: form.family_observations || null,
        family_meeting_date: form.family_meeting_date || null,
        next_review_date: form.next_review_date || null,
        curriculum_adaptations: adaptations as any,
        status: "rascunho",
      }).select("id").single();
      if (error) throw error;

      const validGoals = goalDrafts.filter(g => g.area && g.description && g.baseline && g.target);
      if (validGoals.length > 0) {
        const { error: gError } = await supabase.from("pei_goals").insert(
          validGoals.map((g, i) => ({
            pei_id: pei.id,
            area: g.area,
            goal_description: g.description,
            baseline: g.baseline,
            target: g.target,
            timeframe: g.timeframe || null,
            responsible_professional: g.responsible || null,
            sort_order: i,
          }))
        );
        if (gError) throw gError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pei-plans"] });
      logAudit({ action: "INSERT", table_name: "pei_plans" });
      toast.success("PEI criado com sucesso");
      setDialogOpen(false);
      resetWizard();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const updates: Record<string, any> = { status };
      if (status === "ativo") { updates.approved_by = profile?.id; updates.approved_at = new Date().toISOString(); }
      const { error } = await supabase.from("pei_plans").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["pei-plans"] }); toast.success("Status atualizado"); },
  });

  const resetWizard = () => {
    setStep(0);
    setForm({ student_id: "", semester: "1", learning_style: "", initial_assessment: "", strengths: "", barriers: "", family_observations: "", family_meeting_date: "", next_review_date: "", pedagogical_strategies: [] });
    setAdaptations([]);
    setGoalDrafts([{ area: "", description: "", baseline: "", target: "", timeframe: "", responsible: "", linked_bncc_code: "" }]);
  };

  const toggleStrategy = (s: string) => {
    setForm(f => ({ ...f, pedagogical_strategies: f.pedagogical_strategies.includes(s) ? f.pedagogical_strategies.filter(x => x !== s) : [...f.pedagogical_strategies, s] }));
  };

  const filteredPeis = useMemo(() => (peiQuery.data || []).filter((p: any) => {
    if (filterStatus !== "all" && p.status !== filterStatus) return false;
    if (search && !(p as any).students?.full_name?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [peiQuery.data, filterStatus, search]);

  const canAdvance = () => {
    if (step === 0) return !!form.student_id;
    if (step === 2) return !!form.initial_assessment && !!form.strengths && !!form.barriers;
    if (step === 4) return goalDrafts.filter(g => g.area && g.description && g.baseline && g.target).length >= 1;
    return true;
  };

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Estudante *</Label>
              <Select value={form.student_id} onValueChange={v => setForm(f => ({ ...f, student_id: v }))}>
                <SelectTrigger className="h-14 rounded-2xl border-slate-100 bg-slate-50"><SelectValue placeholder="Selecione o aluno..." /></SelectTrigger>
                <SelectContent className="rounded-2xl border-none shadow-premium">
                  {(studentsQuery.data || []).map((s: any) => <SelectItem key={s.id} value={s.id} className="text-xs font-bold uppercase">{s.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {selectedStudent && (
              <div className="p-6 rounded-[2rem] bg-indigo-50 border border-indigo-100 animate-in fade-in slide-in-from-top-2 duration-500">
                <div className="flex items-center gap-4 mb-4">
                   <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-indigo-600 shadow-sm"><Users className="h-5 w-5" /></div>
                   <div>
                      <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest leading-none">Dados de Origem</p>
                      <p className="text-sm font-bold text-slate-900">{(selectedStudent as any).schools?.name}</p>
                   </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-[8px] font-black text-indigo-300 uppercase tracking-widest">Deficiência Principal</p>
                    <p className="text-xs font-bold text-indigo-900">{(selectedStudent as any).disability_type || "Não informado"}</p>
                  </div>
                  {selectedProfile && (
                    <div className="space-y-1 text-right">
                      <p className="text-[8px] font-black text-indigo-300 uppercase tracking-widest">CID / Nível TEA</p>
                      <p className="text-xs font-bold text-indigo-900">{selectedProfile.diagnosis_cid || "—"} {selectedProfile.tea_support_level ? `| ${selectedProfile.tea_support_level}` : ""}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Vigência</Label>
                <Select value={form.semester} onValueChange={v => setForm(f => ({ ...f, semester: v }))}>
                  <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-xl border-none shadow-premium">
                    <SelectItem value="1" className="text-xs font-bold uppercase">1º Semestre / 2026</SelectItem>
                    <SelectItem value="2" className="text-xs font-bold uppercase">2º Semestre / 2026</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Estilo de Aprendizagem</Label>
                <Select value={form.learning_style} onValueChange={v => setForm(f => ({ ...f, learning_style: v }))}>
                  <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                  <SelectContent className="rounded-xl border-none shadow-premium">
                    {["Visual", "Auditivo", "Cinestésico", "Misto"].map(l => <SelectItem key={l} value={l} className="text-xs font-bold uppercase">{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        );

      case 1:
        return (
          <div className="space-y-6">
            {selectedProfile ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { label: "Diagnóstico", val: selectedProfile.primary_diagnosis, icon: Brain },
                    { label: "Comunicação", val: selectedProfile.communication_level, icon: Target },
                    { label: "Mobilidade", val: selectedProfile.mobility_level, icon: Users },
                    { label: "Apoio", val: selectedProfile.needs_mediator ? `${selectedProfile.mediator_name || "Sim"} (${selectedProfile.mediator_type || ""})` : "Não necessita", icon: Check },
                  ].map((item, i) => (
                    <div key={i} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 flex items-start gap-3">
                       <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-slate-400 shrink-0 shadow-sm"><item.icon className="h-4 w-4" /></div>
                       <div className="min-w-0">
                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{item.label}</p>
                          <p className="text-xs font-bold text-slate-900 truncate">{item.val || "—"}</p>
                       </div>
                    </div>
                  ))}
                </div>
                <div className="p-6 rounded-[2rem] bg-slate-900 text-white space-y-4">
                   <h5 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2">
                     <Sparkles className="h-3 w-3" /> Categorias e Necessidades
                   </h5>
                   <div className="flex flex-wrap gap-2">
                     {(selectedProfile.disability_categories || []).map((c: string) => <Badge key={c} className="bg-white/10 text-white border-none rounded-full px-4 text-[9px] font-black uppercase tracking-widest">{c}</Badge>)}
                   </div>
                   {selectedProfile.sensory_sensitivities && (
                     <p className="text-xs text-slate-400 font-medium italic">"Possui sensibilidades a: {(selectedProfile.sensory_sensitivities as string[]).join(", ").toLowerCase()}"</p>
                   )}
                </div>
              </div>
            ) : (
              <div className="py-12 flex flex-col items-center justify-center text-center space-y-4 bg-amber-50 rounded-[2.5rem] border border-amber-100">
                <div className="w-16 h-16 rounded-full bg-amber-200/50 flex items-center justify-center text-amber-600"><Search className="h-8 w-8" /></div>
                <div className="space-y-1">
                  <p className="text-sm font-black text-amber-900 uppercase">Perfil não cadastrado</p>
                  <p className="text-xs text-amber-700/60 font-medium max-w-[300px] leading-relaxed italic">Este aluno ainda não possui um perfil de inclusão detalhado. Você pode continuar, mas recomendamos o preenchimento para uma melhor análise.</p>
                </div>
              </div>
            )}
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
               <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Avaliação Diagnóstica Inicial *</Label>
               <Textarea value={form.initial_assessment} onChange={e => setForm(f => ({ ...f, initial_assessment: e.target.value }))} rows={4} className="rounded-2xl border-slate-100 bg-slate-50 focus-visible:ring-indigo-500/20" placeholder="Habilidades atuais, interesses e barreiras observadas..." />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                 <Label className="text-[10px] font-black text-emerald-600 uppercase tracking-widest ml-1">Pontos Fortes e Potencialidades</Label>
                 <Textarea value={form.strengths} onChange={e => setForm(f => ({ ...f, strengths: e.target.value }))} rows={3} className="rounded-2xl border-emerald-100 bg-emerald-50/30 text-emerald-950" placeholder="O que o aluno já domina..." />
              </div>
              <div className="space-y-2">
                 <Label className="text-[10px] font-black text-rose-600 uppercase tracking-widest ml-1">Barreiras à Aprendizagem</Label>
                 <Textarea value={form.barriers} onChange={e => setForm(f => ({ ...f, barriers: e.target.value }))} rows={3} className="rounded-2xl border-rose-100 bg-rose-50/30 text-rose-950" placeholder="Dificuldades e obstáculos..." />
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
            {adaptations.map((a, i) => (
              <div key={i} className="p-6 rounded-[2rem] border border-slate-100 bg-white shadow-sm space-y-4 relative group">
                <Button variant="ghost" size="sm" className="absolute top-4 right-4 h-8 w-8 rounded-full text-slate-300 hover:text-rose-500" onClick={() => setAdaptations(prev => prev.filter((_, idx) => idx !== i))}><Check className="h-4 w-4 rotate-45" /></Button>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Disciplina</Label>
                    <Input value={a.subject} onChange={e => { const copy = [...adaptations]; copy[i].subject = e.target.value; setAdaptations(copy); }} className="h-10 rounded-xl bg-slate-50 border-none" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Tipo</Label>
                    <Select value={a.type} onValueChange={v => { const copy = [...adaptations]; copy[i].type = v; setAdaptations(copy); }}>
                      <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none"><SelectValue /></SelectTrigger>
                      <SelectContent className="rounded-xl border-none shadow-premium">{ADAPTATION_TYPES.map(t => <SelectItem key={t} value={t} className="text-xs font-bold uppercase">{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                   <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Estratégia Técnica</Label>
                   <Textarea value={a.description} onChange={e => { const copy = [...adaptations]; copy[i].description = e.target.value; setAdaptations(copy); }} rows={2} className="rounded-xl bg-slate-50 border-none italic text-xs" />
                </div>
              </div>
            ))}
            <Button variant="outline" className="w-full h-14 rounded-2xl border-dashed border-2 border-indigo-100 text-indigo-500 font-black text-[10px] uppercase tracking-widest hover:bg-indigo-50 transition-all" onClick={() => setAdaptations(prev => [...prev, { subject: "", type: "", description: "" }])}>
              <Plus className="h-4 w-4 mr-2" /> Adicionar Adaptação Curricular
            </Button>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
            {goalDrafts.map((g, i) => (
              <div key={i} className="p-8 rounded-[2.5rem] border border-indigo-100 bg-white shadow-sm space-y-6 relative group">
                <div className="flex justify-between items-center">
                   <Badge className="bg-indigo-600 text-white rounded-full px-4 text-[8px] font-black uppercase tracking-widest">Meta Estratégica {i + 1}</Badge>
                   {goalDrafts.length > 1 && <Button variant="ghost" size="sm" className="h-8 w-8 rounded-full text-slate-300 hover:text-rose-500" onClick={() => setGoalDrafts(prev => prev.filter((_, idx) => idx !== i))}><Check className="h-4 w-4 rotate-45" /></Button>}
                </div>
                <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-2">
                      <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Área de Atuação</Label>
                      <Select value={g.area} onValueChange={v => { const copy = [...goalDrafts]; copy[i].area = v; setGoalDrafts(copy); }}>
                        <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl border-none shadow-premium">{GOAL_AREAS.map(a => <SelectItem key={a} value={a} className="text-xs font-bold uppercase">{a}</SelectItem>)}</SelectContent>
                      </Select>
                   </div>
                   <div className="space-y-2">
                      <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Prazo Estimado</Label>
                      <Select value={g.timeframe} onValueChange={v => { const copy = [...goalDrafts]; copy[i].timeframe = v; setGoalDrafts(copy); }}>
                        <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl border-none shadow-premium">
                          <SelectItem value="Curto prazo (1-2 meses)" className="text-xs font-bold uppercase">Curto prazo</SelectItem>
                          <SelectItem value="Médio prazo (3-4 meses)" className="text-xs font-bold uppercase">Médio prazo</SelectItem>
                          <SelectItem value="Longo prazo (semestre/ano)" className="text-xs font-bold uppercase">Longo prazo</SelectItem>
                        </SelectContent>
                      </Select>
                   </div>
                </div>
                <div className="space-y-2">
                   <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Objetivo SMART</Label>
                   <Textarea value={g.description} onChange={e => { const copy = [...goalDrafts]; copy[i].description = e.target.value; setGoalDrafts(copy); }} rows={2} className="rounded-xl bg-slate-50 border-none font-bold text-xs" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Onde estamos (Base)</Label>
                    <Input value={g.baseline} onChange={e => { const copy = [...goalDrafts]; copy[i].baseline = e.target.value; setGoalDrafts(copy); }} className="h-10 rounded-xl bg-slate-50 border-none text-xs" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Onde chegaremos (Alvo)</Label>
                    <Input value={g.target} onChange={e => { const copy = [...goalDrafts]; copy[i].target = e.target.value; setGoalDrafts(copy); }} className="h-10 rounded-xl bg-slate-50 border-none text-xs" />
                  </div>
                </div>
              </div>
            ))}
            <Button variant="outline" className="w-full h-14 rounded-2xl border-dashed border-2 border-indigo-100 text-indigo-500 font-black text-[10px] uppercase tracking-widest hover:bg-indigo-50 transition-all" onClick={() => setGoalDrafts(prev => [...prev, { area: "", description: "", baseline: "", target: "", timeframe: "", responsible: "", linked_bncc_code: "" }])}>
              <Plus className="h-4 w-4 mr-2" /> Adicionar Meta SMART
            </Button>
          </div>
        );

      case 5:
        return (
          <div className="space-y-8">
            <div className="p-8 rounded-[3rem] bg-slate-950 text-white relative overflow-hidden">
               <div className="relative z-10 space-y-4">
                  <Badge className="bg-indigo-500 text-white rounded-full px-4 text-[8px] font-black uppercase tracking-widest">Protocolo Final</Badge>
                  <h4 className="text-2xl font-black tracking-tighter uppercase leading-none">Revisão e Estratégias</h4>
                  <div className="grid grid-cols-2 gap-6 pt-4 border-t border-white/10">
                    <div className="space-y-1">
                      <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Metas Totais</p>
                      <p className="text-xl font-black">{goalDrafts.length}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Adaptações</p>
                      <p className="text-xl font-black">{adaptations.length}</p>
                    </div>
                  </div>
               </div>
               <Sparkles className="absolute -right-10 -bottom-10 h-40 w-40 text-white/5 opacity-50" />
            </div>
            
            <div className="space-y-4">
              <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Principais Estratégias Pedagógicas</Label>
              <div className="flex flex-wrap gap-2">
                {STRATEGIES.map(s => (
                  <Badge key={s} variant={form.pedagogical_strategies.includes(s) ? "default" : "outline"} className={`cursor-pointer rounded-xl px-4 py-1.5 text-[9px] font-bold uppercase tracking-widest transition-all ${form.pedagogical_strategies.includes(s) ? "bg-indigo-600 border-none" : "border-slate-100 hover:bg-slate-50"}`} onClick={() => toggleStrategy(s)}>{s}</Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2">
               <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Vencimento para Primeira Revisão</Label>
               <Input type="date" value={form.next_review_date} onChange={e => setForm(f => ({ ...f, next_review_date: e.target.value }))} className="h-12 rounded-xl border-slate-100 bg-slate-50" />
            </div>
          </div>
        );
    }
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      {/* Header Station */}
      <div className="bg-white/50 backdrop-blur-xl rounded-[3rem] p-10 border border-slate-200/50 flex flex-col md:flex-row items-center justify-between gap-8 shadow-xl">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-100">
            <LayoutDashboard className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-black text-slate-950 tracking-tighter uppercase">Planos Individuais (PEI)</h3>
            <p className="text-[10px] font-bold text-indigo-600/60 uppercase tracking-widest leading-none italic">Gerenciamento Pedagógico Especializado</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input placeholder="Buscar por aluno..." value={search} onChange={e => setSearch(e.target.value)} className="h-14 rounded-2xl border-none bg-slate-50 pl-12 text-sm font-bold shadow-inner" />
          </div>
          <Dialog open={dialogOpen} onOpenChange={(v) => { setDialogOpen(v); if (!v) resetWizard(); }}>
            <DialogTrigger asChild>
              <Button className="h-14 rounded-2xl bg-slate-950 hover:bg-slate-800 text-white font-black text-[10px] uppercase tracking-widest px-10 shadow-xl transition-all active:scale-95">
                <Plus className="h-4 w-4 mr-2" /> Novo PEI
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto rounded-[3.5rem] border-none shadow-2xl bg-white/95 backdrop-blur-2xl p-0 overflow-hidden">
               <div className="p-10 space-y-8">
                  <DialogHeader>
                    <div className="flex items-center justify-between mb-4">
                       <Badge className="bg-indigo-100 text-indigo-600 border-none rounded-full px-4 text-[8px] font-black uppercase tracking-widest">Passo {step + 1} de 6</Badge>
                       <DialogTitle className="text-2xl font-black text-slate-950 tracking-tighter uppercase">{STEP_LABELS[step]}</DialogTitle>
                    </div>
                    {/* Step indicator */}
                    <div className="flex gap-2 mb-4">
                      {STEP_LABELS.map((_, i) => (
                        <div key={i} className={`flex-1 h-1.5 rounded-full transition-all duration-700 ${i <= step ? "bg-indigo-600 shadow-[0_0_10px_rgba(79,70,229,0.3)]" : "bg-slate-100"}`} />
                      ))}
                    </div>
                  </DialogHeader>

                  <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                    {renderStep()}
                  </div>

                  <div className="flex justify-between items-center pt-8 border-t border-slate-50">
                    <Button variant="ghost" disabled={step === 0} onClick={() => setStep(s => s - 1)} className="h-14 rounded-2xl text-slate-400 font-black text-[10px] uppercase tracking-widest px-8 hover:bg-slate-50">
                      <ChevronLeft className="h-4 w-4 mr-2" /> Anterior
                    </Button>
                    {step < 5 ? (
                      <Button disabled={!canAdvance()} onClick={() => setStep(s => s + 1)} className="h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-widest px-10 shadow-lg shadow-indigo-100 transition-all">
                        Próximo Passo <ChevronRight className="h-4 w-4 ml-2" />
                      </Button>
                    ) : (
                      <Button disabled={createPeiMutation.isPending} onClick={() => createPeiMutation.mutate()} className="h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] uppercase tracking-widest px-12 shadow-lg shadow-emerald-100 transition-all">
                        {createPeiMutation.isPending ? "Processando..." : "Finalizar PEI"} <Check className="h-4 w-4 ml-2" />
                      </Button>
                    )}
                  </div>
               </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* PEI List Sidebar */}
        <div className="lg:col-span-7 space-y-6">
           <div className="flex items-center gap-4 mb-2 overflow-x-auto pb-2 custom-scrollbar">
             <button onClick={() => setFilterStatus("all")} className={`px-6 py-2 rounded-full text-[9px] font-black uppercase tracking-widest whitespace-nowrap transition-all ${filterStatus === "all" ? "bg-slate-950 text-white shadow-lg" : "bg-white text-slate-400 hover:bg-slate-50"}`}>Todos</button>
             {Object.entries(STATUS_CONFIG).map(([k, v]) => (
               <button key={k} onClick={() => setFilterStatus(k)} className={`px-6 py-2 rounded-full text-[9px] font-black uppercase tracking-widest whitespace-nowrap transition-all flex items-center gap-2 ${filterStatus === k ? "bg-slate-950 text-white shadow-lg" : "bg-white text-slate-400 hover:bg-slate-50"}`}>
                 <div className={`h-1.5 w-1.5 rounded-full ${v.dot}`} /> {v.label}
               </button>
             ))}
           </div>

           <QueryStateHandler isLoading={peiQuery.isLoading} isError={!!peiQuery.error} isEmpty={filteredPeis.length === 0} emptyMessage="Nenhum plano encontrado">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredPeis.map((pei: any) => {
                  const cfg = STATUS_CONFIG[pei.status] || STATUS_CONFIG.rascunho;
                  const isSelected = selectedPeiId === pei.id;
                  return (
                    <Card key={pei.id} onClick={() => setSelectedPeiId(isSelected ? null : pei.id)} className={`group relative cursor-pointer border-none rounded-[3rem] p-8 transition-all duration-500 overflow-hidden ${isSelected ? "bg-indigo-600 text-white shadow-2xl shadow-indigo-200 scale-[1.02]" : "bg-white/50 backdrop-blur-xl shadow-premium hover:bg-white"}`}>
                      {isSelected && <div className="absolute top-0 right-0 p-8 opacity-20"><FileText className="h-16 w-16" /></div>}
                      <div className="relative z-10 space-y-6">
                        <div className="flex items-center justify-between">
                           <Badge className={`rounded-full px-3 py-0.5 text-[8px] font-black uppercase tracking-widest border-none ${isSelected ? "bg-white/20 text-white" : cfg.color}`}>{cfg.label}</Badge>
                           <span className={`text-[10px] font-black uppercase tracking-widest ${isSelected ? "text-indigo-200" : "text-slate-400"}`}>2026/{pei.semester}º</span>
                        </div>
                        <div className="space-y-1">
                           <h4 className="text-lg font-black tracking-tighter uppercase leading-none truncate pr-4">{pei.students?.full_name}</h4>
                           <p className={`text-[10px] font-bold uppercase tracking-widest italic ${isSelected ? "text-indigo-200/60" : "text-indigo-600/40"}`}>{pei.schools?.name}</p>
                        </div>
                        <div className="space-y-3">
                           <div className={`h-px w-full ${isSelected ? "bg-white/10" : "bg-slate-50"}`} />
                           <div className="flex items-center justify-between">
                              <span className={`text-[9px] font-black uppercase tracking-widest ${isSelected ? "text-indigo-200" : "text-slate-400"}`}>Status do Fluxo</span>
                              {pei.status === "rascunho" && (
                                <Button size="sm" variant="ghost" className="h-8 rounded-xl bg-white/10 text-white font-black text-[8px] uppercase tracking-widest hover:bg-white/20" onClick={e => { e.stopPropagation(); updateStatusMutation.mutate({ id: pei.id, status: "em_revisao" }); }}>Enviar Revisão</Button>
                              )}
                              {pei.status === "em_revisao" && (
                                <Button size="sm" variant="ghost" className="h-8 rounded-xl bg-white/10 text-white font-black text-[8px] uppercase tracking-widest hover:bg-white/20" onClick={e => { e.stopPropagation(); updateStatusMutation.mutate({ id: pei.id, status: "ativo" }); }}>Aprovar Plano</Button>
                              )}
                           </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
           </QueryStateHandler>
        </div>

        {/* Goals / Details Panel */}
        <div className="lg:col-span-5">
           {selectedPeiId ? (
             <div className="space-y-6 animate-in slide-in-from-right-6 duration-700">
                <div className="p-10 rounded-[3.5rem] bg-slate-950 text-white shadow-2xl shadow-slate-200 relative overflow-hidden">
                   <div className="relative z-10 space-y-8">
                      <div className="flex items-center justify-between">
                         <h3 className="text-2xl font-black tracking-tighter uppercase leading-none">Mapa de Objetivos</h3>
                         <div className="w-12 h-12 rounded-2xl bg-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/20"><Target className="h-6 w-6" /></div>
                      </div>
                      <QueryStateHandler isLoading={goalsQuery.isLoading} isError={!!goalsQuery.error} isEmpty={goals.length === 0} emptyMessage="Nenhuma meta SMART definida">
                         <div className="space-y-6">
                            {goals.map((goal: any) => (
                               <div key={goal.id} className="p-6 rounded-[2rem] bg-white/5 border border-white/5 hover:bg-white/10 transition-all group/goal">
                                  <div className="flex items-center justify-between mb-3">
                                     <Badge className="bg-indigo-500/20 text-indigo-400 border-none rounded-full px-3 text-[7px] font-black uppercase tracking-widest">{goal.area}</Badge>
                                     <span className={`text-[8px] font-black uppercase tracking-widest ${PROGRESS_COLORS[goal.progress_status] || "text-slate-500"}`}>{goal.progress_status?.replace("_", " ")}</span>
                                  </div>
                                  <p className="text-xs font-bold leading-tight mb-4 group-hover/goal:text-indigo-300 transition-colors">{goal.goal_description}</p>
                                  <div className="space-y-2">
                                     <div className="flex items-center justify-between text-[8px] font-black uppercase tracking-widest text-slate-500">
                                        <span>Evolução da Meta</span>
                                        <span className="text-white">{goal.progress_pct || 0}%</span>
                                     </div>
                                     <Progress value={goal.progress_pct || 0} className="h-1.5 bg-white/5" />
                                  </div>
                               </div>
                            ))}
                         </div>
                      </QueryStateHandler>
                   </div>
                   <Sparkles className="absolute -left-20 -top-20 h-64 w-64 text-indigo-500 opacity-5" />
                </div>
             </div>
           ) : (
             <div className="h-full min-h-[400px] rounded-[3.5rem] border-2 border-dashed border-slate-100 flex flex-col items-center justify-center p-12 text-center space-y-6 opacity-40">
                <div className="w-24 h-24 rounded-full bg-slate-50 flex items-center justify-center text-slate-300"><FileText className="h-12 w-12" /></div>
                <div className="space-y-2">
                   <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest">Selecione um PEI</h4>
                   <p className="text-xs font-medium text-slate-500 italic max-w-xs">Escolha um plano ao lado para visualizar o mapa de metas, evoluções e estratégias implementadas.</p>
                </div>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default PEITab;
