import { useState, useMemo } from "react";
import { Navigate } from "react-router-dom";
import QueryStateHandler from "@/components/QueryStateHandler";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  BookOpen, Pencil, Copy, CheckCircle,
  Calendar, BarChart3, Plus, Search, Target, Activity, ShieldCheck,
  GraduationCap, Compass, Cpu, Loader2, LayoutDashboard,
  Sparkles, FileDown
} from "lucide-react";
import { exportToPdf } from "@/lib/exportPdf";
import { getBnccDescription } from "@/config/bnccSkills";
import { logAudit } from "@/lib/auditLog";
import { isMasterRole } from "@/lib/roleHelpers";
import { usePermissions } from "@/hooks/usePermissions";
import PlanListTab from "@/components/planejamento/PlanListTab";
import PlanDashboardTab from "@/components/planejamento/PlanDashboardTab";
import { PageTransition } from "@/components/ui/page-transition";
import { GammaAIButton } from "@/components/ui/GammaAIButton";
import { MOCK_LESSON_PLANS, MOCK_BNCC_SKILLS, MOCK_CIEB_SKILLS } from "@/lib/mockData";
import { lessonPlanListSchema, bnccSkillListSchema, ciebSkillListSchema, type LessonPlan } from "@/schemas/planningSchema";
import { cn } from "@/lib/utils";

const _COMPUTING_SUBJECTS = ["computação", "informática", "tecnologia", "cultura digital", "pensamento computacional", "robótica"];

const EMPTY_FORM = {
  title: "", objectives: "", content: "", methodology: "", resources: "", evaluation: "",
  plan_date: new Date().toISOString().split("T")[0], class_id: "", subject_id: "",
  bncc_skills: [] as string[], cieb_skill_codes: [] as string[],
};

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
  </div>
);

export default function PlanejamentoPage() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const schoolId = profile?.school_id;
  const isSecretaria = isMasterRole(profile?.role);
  const { canView, canCreate, canEdit, rolePermissions, userPermissions } = usePermissions();
  const isPermLoading = !isSecretaria && rolePermissions.length === 0 && userPermissions.length === 0 && !!profile?.role;
  const canManage = canCreate("planejamento") || canEdit("planejamento");
  const hasViewAccess = canView("planejamento");

  const [planDialog, setPlanDialog] = useState(false);
  const [planForm, setPlanForm] = useState({ ...EMPTY_FORM });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewPlan, setViewPlan] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [ciebSearch, setCiebSearch] = useState("");
  const [bnccSearch, setBnccSearch] = useState("");
  const [bnccLevelFilter, setBnccLevelFilter] = useState("all");

  const { data: ciebSkills = [] } = useQuery({
    queryKey: ["cieb-skills-all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("cieb_skills").select("id, code, skill_description, axis_code, grade, is_active").eq("is_active", true).order("code");
      if (error || !data || data.length === 0) return MOCK_CIEB_SKILLS;
      const result = ciebSkillListSchema.safeParse(data);
      return result.success ? result.data : MOCK_CIEB_SKILLS;
    },
  });

  const { data: plans = [], isLoading: plansLoading, isError: plansError, error: plansErr, refetch: refetchPlans } = useQuery({
    queryKey: ["lesson-plans", schoolId],
    queryFn: async () => {
      let query = supabase.from("lesson_plans").select("*, classes(name, grade), subjects(name), teachers(full_name)").order("plan_date", { ascending: false });
      if (!isSecretaria && schoolId) query = query.eq("school_id", schoolId);
      const { data, error } = await query;
      if (error || !data || data.length === 0) {
        return MOCK_LESSON_PLANS.filter(p => isSecretaria || p.school_id === schoolId);
      }
      const result = lessonPlanListSchema.safeParse(data);
      return result.success ? result.data : MOCK_LESSON_PLANS.filter(p => isSecretaria || p.school_id === schoolId);
    },
    enabled: isSecretaria || !!schoolId,
  });

  const { data: classes = [] } = useQuery({
    queryKey: ["plan-classes", schoolId],
    queryFn: async () => {
      let query = supabase.from("classes").select("id, name, grade").eq("is_active", true);
      if (!isSecretaria && schoolId) query = query.eq("school_id", schoolId);
      const { data, error } = await query;
      return data || [];
    },
    enabled: isSecretaria || !!schoolId,
  });

  const { data: subjects = [] } = useQuery({
    queryKey: ["plan-subjects"],
    queryFn: async () => {
      const { data, error } = await supabase.from("subjects").select("id, name, is_active, bncc_skills").eq("is_active", true).order("name");
      if (error || !data) return [];
      return data;
    },
    staleTime: 1000 * 60 * 15,
  });

  const { data: allBnccSkills = [] } = useQuery({
    queryKey: ["bncc-skills-db"],
    queryFn: async () => {
      const { data, error } = await supabase.from("bncc_skills").select("*").eq("is_active", true).order("code");
      if (error || !data || data.length === 0) return MOCK_BNCC_SKILLS;
      const result = bnccSkillListSchema.safeParse(data);
      return result.success ? result.data : MOCK_BNCC_SKILLS;
    },
    staleTime: 1000 * 60 * 30,
  });

  const selectedSubject = subjects.find((s: any) => s.id === planForm.subject_id);

  const availableBncc: any[] = useMemo(() => allBnccSkills.filter((skill: any) => {
    if (planForm.subject_id && selectedSubject) {
      const subjectName = selectedSubject.name?.toLowerCase() || "";
      const skillComponent = skill.component?.toLowerCase() || "";
      const skillArea = skill.area?.toLowerCase() || "";
      if (!subjectName) return false;
      const matches = skillComponent.includes(subjectName) || skillArea.includes(subjectName)
        || subjectName.includes("infantil") && skill.education_level === "Educação Infantil"
        || (subjectName === "arte" || subjectName === "artes") && (skillComponent.includes("arte") || skillArea.includes("arte"))
        || subjectName.includes("ciência") && skillComponent.includes("ciência")
        || subjectName.includes("educação física") && skillComponent.includes("educação física");
      if (!matches) return false;
    }
    if (bnccLevelFilter !== "all" && skill.education_level !== bnccLevelFilter) return false;
    if (bnccSearch.trim()) { const q = bnccSearch.toLowerCase(); return skill.code.toLowerCase().includes(q) || skill.skill_description.toLowerCase().includes(q); }
    return true;
  }), [allBnccSkills, planForm.subject_id, selectedSubject, bnccLevelFilter, bnccSearch]);

  const _filteredCieb = useMemo(() => {
    if (!ciebSearch.trim()) return ciebSkills;
    const q = ciebSearch.toLowerCase();
    return ciebSkills.filter((s: any) => s.code.toLowerCase().includes(q) || s.skill_description.toLowerCase().includes(q));
  }, [ciebSkills, ciebSearch]);

  const filteredPlans = useMemo(() => {
    if (!plans.length && statusFilter === "all" && subjectFilter === "all" && !search.trim()) return plans;
    return plans.filter((p: any) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (subjectFilter !== "all" && p.subject_id !== subjectFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return p.title?.toLowerCase().includes(q) || p.subjects?.name?.toLowerCase().includes(q) || p.classes?.name?.toLowerCase().includes(q);
      }
      return true;
    });
  }, [plans, statusFilter, subjectFilter, search]);

  const stats = useMemo(() => ({
    total: plans.length,
    approved: (plans as LessonPlan[]).filter(p => p.status === "Aprovado").length,
    bncc: (plans as LessonPlan[]).filter(p => (p.bncc_skills?.length ?? 0) > 0).length,
    computing: (plans as LessonPlan[]).filter(p => (p.cieb_skill_codes?.length ?? 0) > 0).length
  }), [plans]);

  const toggleBncc = (skill: string) => setPlanForm(p => ({ ...p, bncc_skills: p.bncc_skills.includes(skill) ? p.bncc_skills.filter(s => s !== skill) : [...p.bncc_skills, skill] }));
  const _toggleCieb = (code: string) => setPlanForm(p => ({ ...p, cieb_skill_codes: p.cieb_skill_codes.includes(code) ? p.cieb_skill_codes.filter(c => c !== code) : [...p.cieb_skill_codes, code] }));

  const savePlan = useMutation({
    mutationFn: async () => {
      if (!planForm.title.trim()) throw new Error("Título é obrigatório");
      const payload = { title: planForm.title, objectives: planForm.objectives || null, content: planForm.content || null, methodology: planForm.methodology || null, resources: planForm.resources || null, evaluation: planForm.evaluation || null, plan_date: planForm.plan_date, class_id: planForm.class_id || null, subject_id: planForm.subject_id || null, bncc_skills: planForm.bncc_skills.length > 0 ? planForm.bncc_skills : null, cieb_skill_codes: planForm.cieb_skill_codes.length > 0 ? planForm.cieb_skill_codes : null, bncc_computing_aligned: planForm.cieb_skill_codes.length > 0 };
      if (editingId) { const { error } = await supabase.from("lesson_plans").update(payload).eq("id", editingId); if (error) throw error; }
      else { if (!schoolId) throw new Error("Escola não identificada"); const { error } = await supabase.from("lesson_plans").insert({ ...payload, school_id: schoolId!, academic_year: new Date().getFullYear() } as any); if (error) throw error; }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["lesson-plans"] }); logAudit({ action: editingId ? "UPDATE" : "INSERT", table_name: "lesson_plans", record_id: editingId || undefined, module: "planejamento", new_values: { title: planForm.title } }); setPlanDialog(false); setPlanForm({ ...EMPTY_FORM }); setEditingId(null); toast.success(editingId ? "Plano atualizado!" : "Plano criado!"); },
    onError: (e: any) => toast.error(e.message || "Erro ao salvar plano"),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => { const { error } = await supabase.from("lesson_plans").update({ status }).eq("id", id); if (error) throw error; },
    onSuccess: (_data, vars) => { queryClient.invalidateQueries({ queryKey: ["lesson-plans"] }); logAudit({ action: "UPDATE", table_name: "lesson_plans", record_id: vars.id, module: "planejamento", new_values: { status: vars.status } }); toast.success("Status atualizado!"); },
  });

  const openEdit = (plan: any) => {
    setPlanForm({ title: plan.title || "", objectives: plan.objectives || "", content: plan.content || "", methodology: plan.methodology || "", resources: plan.resources || "", evaluation: plan.evaluation || "", plan_date: plan.plan_date || new Date().toISOString().split("T")[0], class_id: plan.class_id || "", subject_id: plan.subject_id || "", bncc_skills: plan.bncc_skills || [], cieb_skill_codes: plan.cieb_skill_codes || [] });
    setEditingId(plan.id);
    setPlanDialog(true);
  };

  const duplicatePlan = (plan: any) => {
    setPlanForm({ title: `${plan.title} (cópia)`, objectives: plan.objectives || "", content: plan.content || "", methodology: plan.methodology || "", resources: plan.resources || "", evaluation: plan.evaluation || "", plan_date: new Date().toISOString().split("T")[0], class_id: "", subject_id: plan.subject_id || "", bncc_skills: plan.bncc_skills || [], cieb_skill_codes: plan.cieb_skill_codes || [] });
    setEditingId(null);
    setPlanDialog(true);
  };

  if (isPermLoading) return <PageLoader />;
  if (!hasViewAccess && !isSecretaria) return <Navigate to="/" replace />;

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto p-6 pb-12">
        <div className="bg-slate-950 p-10 rounded-[3rem] text-white shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-white/10">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-primary/5 to-transparent pointer-events-none" />
           <div className="w-24 h-24 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-[0_20px_50px_rgba(79,70,229,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <BookOpen className="h-12 w-12" />
           </div>
           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em]">Gestão Pedagógica</Badge>
                 <span className="h-1 w-1 rounded-full bg-slate-700" />
                 <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">BNCC & CIEB Alinhados</span>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-white">Planejamento <span className="text-indigo-400 italic font-medium">& Estratégia</span></h1>
              <p className="text-sm text-slate-400 font-medium max-w-2xl leading-relaxed italic text-balance">Central de planos de aula integrados à Base Nacional Comum Curricular e competências de cultura digital.</p>
           </div>
           <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
              {plans.length > 0 && (
                <Button onClick={() => exportToPdf({ title: "Relatório de Planejamento", headers: ["Título", "Turma", "Disciplina", "Data", "Status"], rows: plans.map((p: any) => [p.title, p.classes?.name, p.subjects?.name, p.plan_date, p.status]), filename: "planejamento.pdf" })} variant="outline" className="h-14 bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 backdrop-blur-md">
                  <FileDown className="h-4 w-4 mr-2" /> PDF Geral
                </Button>
              )}
              <GammaAIButton 
                prompt="Gere um plano de ação para alinhar as matrizes curriculares municipais à BNCC 2024 e às novas diretrizes de Educação Digital do CIEB, focado em Santa Quitéria CE."
                buttonText="Insights Pedagógicos"
                variant="outline"
                className="h-14 bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 backdrop-blur-md"
              />
              {canManage && (
                <Button onClick={() => { setPlanForm({ ...EMPTY_FORM }); setEditingId(null); setPlanDialog(true); }} className="h-14 px-8 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-500/20 gap-2">
                  <Plus className="h-4 w-4" /> Novo Plano
                </Button>
              )}
           </div>
           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-white/[0.02] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
           <Card className="border-none bg-slate-900 shadow-xl relative overflow-hidden group p-8 text-white">
              <div className="absolute top-0 right-0 p-6 opacity-10"><BookOpen className="h-20 w-20" /></div>
              <div className="relative z-10 h-full flex flex-col justify-between">
                 <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Volume de Produção</p>
                 <div><h3 className="text-4xl font-black tracking-tighter">{stats.total}</h3><p className="text-[10px] font-bold opacity-80 mt-1 uppercase italic">Planos totais na rede</p></div>
              </div>
           </Card>
           <Card className="border-none bg-indigo-600 shadow-xl relative overflow-hidden group p-8 text-white">
              <div className="absolute top-0 right-0 p-6 opacity-10"><CheckCircle className="h-20 w-20" /></div>
              <div className="relative z-10 h-full flex flex-col justify-between">
                 <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Taxa de Aprovação</p>
                 <div><h3 className="text-4xl font-black tracking-tighter">{stats.approved}</h3><p className="text-[10px] font-bold opacity-80 mt-1 uppercase italic">Homologados pela coordenação</p></div>
                 <Progress value={(stats.approved / (stats.total || 1)) * 100} className="h-1.5 mt-4 bg-white/20 [&>div]:bg-white" />
              </div>
           </Card>
           <Card className="border-none bg-emerald-600 shadow-xl relative overflow-hidden group p-8 text-white">
              <div className="absolute top-0 right-0 p-6 opacity-10"><Target className="h-20 w-20" /></div>
              <div className="relative z-10 h-full flex flex-col justify-between">
                 <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Aderência BNCC</p>
                 <div><h3 className="text-4xl font-black tracking-tighter">{stats.bncc}</h3><p className="text-[10px] font-bold opacity-80 mt-1 uppercase italic">Alinhados às competências</p></div>
                 <Progress value={(stats.bncc / (stats.total || 1)) * 100} className="h-1.5 mt-4 bg-white/20 [&>div]:bg-white" />
              </div>
           </Card>
           <Card className="border-none bg-slate-50 border border-slate-200 shadow-sm relative overflow-hidden group p-8 text-slate-900">
              <div className="absolute top-0 right-0 p-6 opacity-5 text-indigo-600"><Cpu className="h-20 w-20" /></div>
              <div className="relative z-10 h-full flex flex-col justify-between">
                 <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Cultura Digital</p>
                 <div><h3 className="text-4xl font-black tracking-tighter">{stats.computing}</h3><p className="text-[10px] font-bold text-slate-500 mt-1 uppercase italic">Integração CIEB/Tecnologia</p></div>
              </div>
           </Card>
        </div>

        <QueryStateHandler isLoading={plansLoading} isError={plansError} error={plansErr} onRetry={refetchPlans}>
          <Tabs defaultValue="planos" className="w-full space-y-8">
            <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto">
              <TabsList className="bg-transparent h-12 gap-1.5">
                <TabsTrigger value="planos" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                  <LayoutDashboard className="h-4 w-4" /> Lista de Planos
                </TabsTrigger>
                <TabsTrigger value="dashboard" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                  <BarChart3 className="h-4 w-4" /> Visão Analítica
                </TabsTrigger>
              </TabsList>
            </div>
            <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
              <TabsContent value="planos" className="focus-visible:outline-none">
                <PlanListTab plans={plans} filteredPlans={filteredPlans} subjects={subjects} search={search} setSearch={setSearch} statusFilter={statusFilter} setStatusFilter={setStatusFilter} subjectFilter={subjectFilter} setSubjectFilter={setSubjectFilter} canManage={canManage} onNewPlan={() => { setPlanForm({ ...EMPTY_FORM }); setEditingId(null); setPlanDialog(true); }} onViewPlan={setViewPlan} onEditPlan={openEdit} onDuplicate={duplicatePlan} onApprove={(id) => updateStatus.mutate({ id, status: "Aprovado" })} />
              </TabsContent>
              <TabsContent value="dashboard" className="focus-visible:outline-none">
                <PlanDashboardTab plans={plans} />
              </TabsContent>
            </div>
          </Tabs>
        </QueryStateHandler>

        <Dialog open={planDialog} onOpenChange={v => { if (!v) { setPlanDialog(false); setEditingId(null); } else setPlanDialog(true); }}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-[3rem] p-0 border-none shadow-2xl">
            <div className="p-10 space-y-8">
              <div className="flex items-center justify-between">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                       {editingId ? <Pencil className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
                    </div>
                    <div>
                       <DialogTitle className="text-2xl font-black uppercase tracking-tighter">{editingId ? "Editar Planejamento" : "Novo Planejamento"}</DialogTitle>
                       <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Preencha os requisitos pedagógicos</p>
                    </div>
                 </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Título do Plano</label>
                      <Input placeholder="Ex: Introdução ao Pensamento Computacional" value={planForm.title} onChange={e => setPlanForm(p => ({ ...p, title: e.target.value }))} className="h-12 rounded-2xl bg-slate-50 border-none focus:ring-2 ring-indigo-500/20" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div className="space-y-2">
                         <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Turma</label>
                         <Select value={planForm.class_id} onValueChange={v => setPlanForm(p => ({ ...p, class_id: v }))}>
                           <SelectTrigger className="h-12 rounded-2xl bg-slate-50 border-none"><SelectValue placeholder="Selecionar" /></SelectTrigger>
                           <SelectContent className="rounded-2xl border-none shadow-xl">
                             {classes.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                           </SelectContent>
                         </Select>
                       </div>
                       <div className="space-y-2">
                         <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Disciplina</label>
                         <Select value={planForm.subject_id} onValueChange={v => setPlanForm(p => ({ ...p, subject_id: v }))}>
                           <SelectTrigger className="h-12 rounded-2xl bg-slate-50 border-none"><SelectValue placeholder="Selecionar" /></SelectTrigger>
                           <SelectContent className="rounded-2xl border-none shadow-xl">
                             {subjects.filter((s: any, i: number, arr: any[]) => arr.findIndex((x: any) => x.name === s.name) === i).map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                           </SelectContent>
                         </Select>
                       </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Data da Aula</label>
                      <Input type="date" value={planForm.plan_date} onChange={e => setPlanForm(p => ({ ...p, plan_date: e.target.value }))} className="h-12 rounded-2xl bg-slate-50 border-none" />
                    </div>
                 </div>
                 <div className="space-y-6">
                    <div className="p-6 bg-slate-900 rounded-[2rem] text-white space-y-4">
                       <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                             <Compass className="h-4 w-4 text-indigo-400" />
                             <span className="text-[10px] font-black uppercase tracking-widest text-white/60">Alinhamento BNCC</span>
                          </div>
                          <Badge className="bg-indigo-500 text-white border-none rounded-full px-2 text-[8px] font-black">{availableBncc.length}</Badge>
                       </div>
                       <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/20" />
                          <Input placeholder="Buscar código..." value={bnccSearch} onChange={e => setBnccSearch(e.target.value)} className="h-10 bg-white/5 border-white/10 rounded-xl pl-9 text-xs text-white" />
                       </div>
                       <div className="max-h-40 overflow-y-auto space-y-2 scrollbar-hide">
                          {availableBncc.slice(0, 10).map((skill: any) => (
                            <label key={skill.code} className="flex items-start gap-3 p-3 bg-white/5 rounded-xl cursor-pointer hover:bg-white/10 transition-all border border-white/5">
                              <Checkbox checked={planForm.bncc_skills.includes(skill.code)} onCheckedChange={() => toggleBncc(skill.code)} className="mt-0.5 border-white/20" />
                              <div className="flex-1 min-w-0"><span className="text-[9px] font-black text-indigo-400">{skill.code}</span><p className="text-[10px] text-white/60 mt-0.5 leading-tight line-clamp-2">{skill.skill_description}</p></div>
                            </label>
                          ))}
                       </div>
                    </div>
                 </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 {[
                   { id: 'objectives', label: 'Objetivos', placeholder: 'O que o aluno deve aprender?' },
                   { id: 'content', label: 'Conteúdo', placeholder: 'Tópicos abordados na aula' },
                   { id: 'methodology', label: 'Metodologia', placeholder: 'Estratégias pedagógicas' },
                   { id: 'evaluation', label: 'Avaliação', placeholder: 'Como medir o sucesso?' }
                 ].map(field => (
                   <div key={field.id} className="space-y-2">
                     <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">{field.label}</label>
                     <Textarea placeholder={field.placeholder} value={(planForm as any)[field.id]} onChange={e => setPlanForm(p => ({ ...p, [field.id]: e.target.value }))} className="min-h-[100px] rounded-[1.5rem] bg-slate-50 border-none p-4 text-sm" />
                   </div>
                 ))}
              </div>
              <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-100">
                <Button variant="ghost" onClick={() => setPlanDialog(false)} className="rounded-xl font-black text-[10px] uppercase tracking-widest text-slate-400">Descartar</Button>
                <Button onClick={() => savePlan.mutate()} disabled={!planForm.title || savePlan.isPending} className="h-12 px-8 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-500/20">
                  {savePlan.isPending ? "Processando..." : editingId ? "Salvar Alterações" : "Publicar Plano"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={!!viewPlan} onOpenChange={v => { if (!v) setViewPlan(null); }}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-[3.5rem] p-0 border-none shadow-premium">
            {viewPlan && (
              <div className="p-12 space-y-10">
                <div className="flex flex-col md:flex-row items-start justify-between gap-6">
                   <div className="flex items-center gap-5">
                      <div className="w-16 h-16 rounded-[1.75rem] bg-indigo-600 flex items-center justify-center text-white shadow-xl">
                         <BookOpen className="h-8 w-8" />
                      </div>
                      <div>
                         <h3 className="text-3xl font-black uppercase tracking-tighter text-slate-900 leading-tight">{viewPlan.title}</h3>
                         <div className="flex flex-wrap gap-2 mt-3">
                            <Badge className="bg-slate-100 text-slate-500 border-none rounded-full px-4 text-[9px] font-black uppercase tracking-widest">{viewPlan.subjects?.name}</Badge>
                            <Badge className="bg-slate-100 text-slate-500 border-none rounded-full px-4 text-[9px] font-black uppercase tracking-widest">{viewPlan.classes?.name}</Badge>
                            <Badge className="bg-indigo-50 text-indigo-600 border-none rounded-full px-4 text-[9px] font-black uppercase tracking-widest"><Calendar className="h-3 w-3 mr-2" /> {format(new Date(viewPlan.plan_date), "dd/MM/yyyy")}</Badge>
                         </div>
                      </div>
                   </div>
                   <Badge className={cn("rounded-full px-6 py-2 text-[10px] font-black uppercase tracking-[0.2em] border-none shadow-sm", viewPlan.status === "Aprovado" ? "bg-emerald-500 text-white" : "bg-amber-500 text-white")}>{viewPlan.status}</Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                   <div className="space-y-8">
                      {[{ label: "Objetivos de Aprendizagem", value: viewPlan.objectives }, { label: "Metodologia Pedagógica", value: viewPlan.methodology }, { label: "Critérios de Avaliação", value: viewPlan.evaluation }].filter(f => f.value).map(f => (
                        <div key={f.label} className="space-y-3">
                           <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-indigo-600" /><h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">{f.label}</h4></div>
                           <div className="p-6 bg-slate-50 rounded-[2rem] text-sm text-slate-600 leading-relaxed font-medium">{f.value}</div>
                        </div>
                      ))}
                   </div>
                   <div className="space-y-8">
                      {viewPlan.bncc_skills?.length > 0 && (
                        <div className="p-8 bg-slate-900 rounded-[3rem] text-white shadow-2xl relative overflow-hidden group">
                           <div className="absolute top-0 right-0 p-8 opacity-5"><Target className="h-24 w-24" /></div>
                           <div className="flex items-center gap-3 mb-6 relative z-10"><Compass className="h-5 w-5 text-indigo-400" /><h4 className="text-sm font-black uppercase tracking-widest">Competências BNCC</h4></div>
                           <div className="space-y-3 relative z-10">
                              {viewPlan.bncc_skills.map((code: string) => {
                                const skill = allBnccSkills.find((s: any) => s.code === code);
                                return <div key={code} className="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-start gap-4"><Badge className="bg-indigo-500 text-white text-[8px] font-black shrink-0">{code}</Badge><span className="text-[10px] font-medium text-white/70 leading-snug">{skill?.skill_description || getBnccDescription(code)}</span></div>;
                              })}
                           </div>
                        </div>
                      )}
                      {viewPlan.cieb_skill_codes?.length > 0 && (
                        <div className="p-8 bg-emerald-600 rounded-[3rem] text-white shadow-2xl relative overflow-hidden group">
                           <div className="absolute top-0 right-0 p-8 opacity-10"><Cpu className="h-24 w-24" /></div>
                           <div className="flex items-center gap-3 mb-6 relative z-10"><Activity className="h-5 w-5 text-white" /><h4 className="text-sm font-black uppercase tracking-widest">Cultura Digital (CIEB)</h4></div>
                           <div className="space-y-3 relative z-10">
                              {viewPlan.cieb_skill_codes.map((code: string) => {
                                const skill = ciebSkills.find((s: any) => s.code === code);
                                return <div key={code} className="p-4 bg-white/10 border border-white/20 rounded-2xl flex items-start gap-4"><Badge className="bg-white text-emerald-600 text-[8px] font-black shrink-0">{code}</Badge><span className="text-[10px] font-medium text-white leading-snug">{skill?.skill_description || code}</span></div>;
                              })}
                           </div>
                        </div>
                      )}
                   </div>
                </div>
                <div className="flex items-center justify-between pt-10 border-t border-slate-100">
                   <div className="flex items-center gap-2">
                      <Button variant="ghost" onClick={() => { setViewPlan(null); duplicatePlan(viewPlan); }} className="rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-indigo-600"><Copy className="h-4 w-4 mr-2" /> Clonar Plano</Button>
                      {canManage && <Button variant="ghost" onClick={() => { setViewPlan(null); openEdit(viewPlan); }} className="rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-indigo-600"><Pencil className="h-4 w-4 mr-2" /> Editar Conteúdo</Button>}
                   </div>
                   <div className="flex items-center gap-3">
                      <Button variant="outline" onClick={() => setViewPlan(null)} className="rounded-xl font-black text-[10px] uppercase tracking-widest px-8">Fechar</Button>
                      {canManage && viewPlan.status === "Rascunho" && <Button onClick={() => { updateStatus.mutate({ id: viewPlan.id, status: "Aprovado" }); setViewPlan(null); }} className="h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-xs uppercase tracking-widest px-10 shadow-lg shadow-emerald-500/20">Aprovar & Homologar</Button>}
                   </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
        <div className="p-12 rounded-[4rem] bg-slate-50 border border-slate-200 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-sm">
           <div className="w-28 h-28 rounded-[2.5rem] bg-slate-900 flex items-center justify-center text-white shrink-0 shadow-2xl relative z-10 group-hover:rotate-6 transition-transform duration-700"><ShieldCheck className="h-12 w-12" /></div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase mb-2">Pedagogia de Alto Desempenho</h3>
              <p className="text-sm text-slate-500 font-medium max-w-5xl leading-relaxed italic text-balance">"O planejamento não é uma burocracia, mas o roteiro para o sucesso do aluno. Ao integrar a BNCC de forma nativa e permitir o monitoramento em tempo real pela coordenação, garantimos que cada aula na rede municipal contribua para a elevação sistemática do IDEB e para a formação integral do cidadão."</p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none"><GraduationCap className="h-64 w-64 text-slate-400 group-hover:scale-110 transition-transform duration-1000" /></div>
        </div>
      </div>
    </PageTransition>
  );
}
