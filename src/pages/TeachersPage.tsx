import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import QueryStateHandler from "@/components/QueryStateHandler";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { formatCPF } from "@/lib/validators";
import MecField from "@/components/MecField";
import MecBanner from "@/components/MecBanner";
import { 
  Plus, Search, Users, UserCheck, 
  BarChart3, School, List, 
  ArrowRight,
  ShieldCheck, Sparkles, GraduationCap, Building2,
  Clock, Calendar,
  UserCircle, Briefcase, Activity, UserX, User, Database, LayoutDashboard
} from "lucide-react";

import { logAudit } from "@/lib/auditLog";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";
import { isMasterRole } from "@/lib/roleHelpers";
import TeacherDashboardTab from "@/components/professores/TeacherDashboardTab";
import TeachersBySchoolTab from "@/components/professores/TeachersBySchoolTab";
import { PageTransition } from "@/components/ui/page-transition";
import { MOCK_TEACHERS, MOCK_SCHOOLS, MOCK_TEACHER_SCHOOLS } from "@/lib/mockData";
import { cn, isUUID } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const roleTypes = ["Regente", "Especialista", "AEE", "Monitor", "Coordenador", "Auxiliar", "Diretor", "Administrativo"];
const _employmentTypes = ["Efetivo", "Contratado", "Temporário", "Designado", "Estagiário"];
const statusTypes = ["Ativo", "Licença Médica", "Férias", "Afastado", "Readaptado", "Cedido", "Inativo"];

const F = ({ label, icon: Icon, children }: any) => (
  <div className="space-y-3">
    <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1 flex items-center gap-2">
      {Icon && <Icon className="h-3.5 w-3.5 text-primary/40" />}
      {label}
    </Label>
    {children}
  </div>
);

const statusConfig: Record<string, { bg: string, text: string, icon: any }> = {
  Ativo: { bg: "bg-emerald-500/10", text: "text-emerald-600", icon: UserCheck },
  "Licença Médica": { bg: "bg-rose-500/10", text: "text-rose-600", icon: Activity },
  Férias: { bg: "bg-blue-500/10", text: "text-blue-600", icon: Calendar },
  Afastado: { bg: "bg-slate-500/10", text: "text-slate-600", icon: ShieldCheck },
  Inativo: { bg: "bg-rose-500/10", text: "text-rose-600", icon: UserX },
};

const defaultTeacher = {
  full_name: "", cpf: "", registration_number: "", role_type: "Regente",
  employment_type: "Efetivo", hire_date: "", weekly_hours: 40,
  education_degree: "", education_field: "", specializations: "",
  functional_status: "Ativo", origin_state: "", origin_city: "",
  phone: "", email: "", notes: "",
};

export default function TeachersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(defaultTeacher);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [allocationDialog, setAllocationDialog] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null);
  const [allocSchoolId, setAllocSchoolId] = useState("");
  const [allocHours, setAllocHours] = useState(20);
  const queryClient = useQueryClient();
  const { profile } = useAuth();
  const { canCreate: canCreatePerm, canEdit: canEditPerm } = usePermissions();
  const canManage = canCreatePerm("professores") || canEditPerm("professores");

  const { data: teachers, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["teachers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("teachers").select("*").order("full_name");
      if (error || !data || data.length === 0) {
        let fallback = MOCK_TEACHERS;
        if (!isMasterRole(profile?.role) && profile?.school_id) {
           const mySchoolTeacherIds = MOCK_TEACHER_SCHOOLS
             .filter(ts => ts.school_id === profile?.school_id)
             .map(ts => ts.teacher_id);
           fallback = MOCK_TEACHERS.filter(t => mySchoolTeacherIds.includes(t.id));
        }
        return fallback;
      }
      return data;
    },
  });

  const { data: teacherSchools } = useQuery({
    queryKey: ["teacher_schools"],
    queryFn: async () => {
      const { data, error } = await supabase.from("teacher_schools").select("*, schools(name)");
      if (error) return MOCK_TEACHER_SCHOOLS.map(ts => ({ ...ts, schools: { name: MOCK_SCHOOLS.find(s => s.id === ts.school_id)?.name || "Escola" } }));
      return data || [];
    },
  });

  const { data: schools } = useQuery({
    queryKey: ["schools"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (error || !data || data.length === 0) return MOCK_SCHOOLS.map(s => ({ id: s.id, name: s.name }));
      return data;
    },
  });

  const filtered = teachers?.filter(t => {
    const searchLower = search.toLowerCase();
    const matchSearch = 
      (t.full_name || "").toLowerCase().includes(searchLower) || 
      (t.cpf || "").includes(search) || 
      (t.registration_number || "").includes(search);
    const matchRole = roleFilter === "all" || t.role_type === roleFilter;
    const matchStatus = statusFilter === "all" || t.functional_status === statusFilter;
    return matchSearch && matchRole && matchStatus;
  });

  const handleSave = async () => {
    if (!form.full_name || !form.cpf || !form.hire_date) { setShowErrors(true); toast.error("Preencha os campos obrigatórios (INEP)"); return; }
    setSaving(true);
    let saveError;
    const isRealUpdate = editId && isUUID(editId);

    if (isRealUpdate) {
      ({ error: saveError } = await supabase.from("teachers").update(form).eq("id", editId));
    } else {
      ({ error: saveError } = await supabase.from("teachers").insert(form));
    }
    
    setSaving(false);
    if (saveError) {
      toast.error("Erro ao salvar: " + saveError.message);
      console.error("Save error details:", saveError);
    } else {
      toast.success(isRealUpdate ? "Prontuário atualizado!" : "Servidor cadastrado como registro real!");
      logAudit({ 
        action: isRealUpdate ? "UPDATE" : "INSERT", 
        table_name: "teachers", 
        record_id: isRealUpdate ? editId : undefined, 
        module: "professores",
        new_values: { full_name: form.full_name, is_real_data: true }
      });
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
      setDialogOpen(false);
    }
  };

  const handleAllocate = async () => {
    if (!selectedTeacherId || !allocSchoolId) return;
    
    if (!isUUID(selectedTeacherId) || !isUUID(allocSchoolId)) {
      toast.error("Alocação indisponível para registros de teste. Crie registros reais primeiro.");
      return;
    }

    const { error } = await supabase.from("teacher_schools").insert({ 
      teacher_id: selectedTeacherId, 
      school_id: allocSchoolId, 
      allocated_hours: allocHours 
    });
    
    if (error) toast.error("Erro na alocação: " + error.message);
    else {
      toast.success("Lotação confirmada!");
      queryClient.invalidateQueries({ queryKey: ["teacher_schools"] });
      setAllocationDialog(false);
    }
  };

  const openNew = () => { setEditId(null); setForm(defaultTeacher); setShowErrors(false); setDialogOpen(true); };
  const openEdit = (t: any) => {
    setEditId(t.id);
    setForm({ ...defaultTeacher, ...t });
    setDialogOpen(true);
  };

  const getSchoolNames = (teacherId: string) => {
    return teacherSchools?.filter(ts => ts.teacher_id === teacherId).map(ts => ts.schools?.name).join(", ") || "Sem lotação";
  };

  const getAllocatedHours = (teacherId: string) => {
    return teacherSchools?.filter(ts => ts.teacher_id === teacherId).reduce((acc, ts) => acc + (ts.allocated_hours || 0), 0) || 0;
  };

  const mecMissing = (v: string) => showErrors && !v?.trim();

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">
        
        {/* Lúcid Art Header Section */}
        <div className="glass-vibrant rounded-[3.5rem] p-10 text-slate-950 relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 mx-4 md:mx-0 transition-all duration-500 hover:shadow-2xl">
           <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white shadow-[0_0_50px_rgba(100,50,255,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <Users className="h-10 w-10 animate-pulse" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-primary/10 text-primary border-primary/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Capital Humano SMED
                 </Badge>
                 <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                 <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2 cursor-pointer shadow-sm">
                           <GraduationCap className="h-3 w-3 animate-pulse" /> Formação Plena
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent className="bg-white border-primary/10 text-[9px] font-black uppercase tracking-widest text-slate-950 shadow-xl">
                        Corpo docente qualificado e certificado
                      </TooltipContent>
                    </Tooltip>
                 </TooltipProvider>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 Gestão de <span className="text-primary italic">Professores & Equipe</span>
              </h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
                 Monitoramento de carga horária, alocações e status funcional do quadro de servidores da educação de Santa Quitéria.
              </p>
           </div>

           <div className="flex items-center gap-4 relative z-10">
              {canManage && (
                <Button onClick={openNew} className="h-14 bg-primary text-white hover:bg-primary/90 px-10 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-primary/20 transition-all active:scale-95 flex items-center gap-3">
                   <Plus className="h-5 w-5" /> Novo Registro
                </Button>
              )}
           </div>
           
           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.05] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <Tabs defaultValue="listagem" className="w-full space-y-10">
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto mx-4 md:mx-0">
            <TabsList className="bg-transparent h-12 gap-1.5 min-w-max">
              <TabsTrigger value="listagem" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                 <List className="h-4 w-4" /> Listagem
              </TabsTrigger>
              <TabsTrigger value="dashboard" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <BarChart3 className="h-4 w-4" /> Analítico
              </TabsTrigger>
              <TabsTrigger value="por-escola" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <School className="h-4 w-4" /> Lotação Unidade
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <TabsContent value="listagem" className="focus-visible:outline-none">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-white/50 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium mb-8 mx-4 md:mx-0">
                 <div className="lg:col-span-6 relative group">
                    <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/40 group-focus-within:text-primary transition-all" />
                    <Input 
                       placeholder="Buscar por nome ou CPF..." 
                       value={search} 
                       onChange={e => setSearch(e.target.value)} 
                       className="h-14 pl-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-bold text-xs transition-all hover:bg-white text-foreground" 
                    />
                 </div>
                 <div className="lg:col-span-3">
                    <Select value={roleFilter} onValueChange={setRoleFilter}>
                       <SelectTrigger className="h-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 shadow-sm hover:bg-white transition-all text-foreground">
                          <SelectValue placeholder="Função" />
                       </SelectTrigger>
                       <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                          <SelectItem value="all" className="text-xs font-bold uppercase tracking-widest">Todas as Funções</SelectItem>
                          {roleTypes.map(r => <SelectItem key={r} value={r} className="text-xs font-bold">{r}</SelectItem>)}
                       </SelectContent>
                    </Select>
                 </div>
                 <div className="lg:col-span-3 flex gap-3">
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                       <SelectTrigger className="h-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 shadow-sm hover:bg-white transition-all text-foreground">
                          <SelectValue placeholder="Status" />
                       </SelectTrigger>
                       <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                          <SelectItem value="all" className="text-xs font-bold uppercase tracking-widest">Todos os Status</SelectItem>
                          {statusTypes.map(s => <SelectItem key={s} value={s} className="text-xs font-bold">{s}</SelectItem>)}
                       </SelectContent>
                    </Select>
                 </div>
              </div>

              <QueryStateHandler isLoading={isLoading} isError={isError} error={error} onRetry={refetch}>
                <div className="px-4 md:px-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {filtered?.map((t: any) => {
                       const allocHrs = getAllocatedHours(t.id);
                       const statusStyle = statusConfig[t.functional_status || "Ativo"] || { bg: "bg-muted", text: "text-muted-foreground", icon: UserCheck };
                       return (
                         <Card key={t.id} className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] overflow-hidden group hover:bg-white transition-all duration-500 border border-primary/5" onClick={() => openEdit(t)}>
                            <CardContent className="p-0">
                              <div className="p-8 space-y-6">
                                 <div className="flex items-start justify-between">
                                    <div className="w-16 h-16 rounded-2xl bg-primary/5 flex items-center justify-center text-primary group-hover:scale-110 transition-transform relative">
                                       <UserCircle className="h-8 w-8" />
                                       <div className={cn("absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white", t.functional_status === "Ativo" ? "bg-emerald-500" : "bg-rose-500")} />
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                       <Badge className={cn("border-none rounded-full px-3 py-1 text-[8px] font-black uppercase tracking-widest", statusStyle.bg, statusStyle.text)}>
                                          {t.functional_status}
                                       </Badge>
                                       <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">MAT: {t.registration_number || "S/M"}</span>
                                    </div>
                                 </div>

                                 <div className="space-y-1">
                                    <h3 className="text-xl font-black tracking-tight text-slate-950 truncate uppercase">{t.full_name}</h3>
                                    <div className="flex items-center gap-2">
                                       <Briefcase className="h-3 w-3 text-primary/40" />
                                       <span className="text-[10px] font-black text-primary uppercase tracking-widest">{t.role_type}</span>
                                       <span className="h-1 w-1 rounded-full bg-slate-200" />
                                       <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{t.employment_type}</span>
                                    </div>
                                 </div>

                                 <div className="grid grid-cols-2 gap-4 py-6 border-y border-primary/5">
                                    <div className="space-y-1">
                                       <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">Formação</p>
                                       <p className="text-[10px] font-bold text-slate-950 truncate">{t.education_degree || "Não Inf."}</p>
                                    </div>
                                    <div className="space-y-1">
                                       <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">Lotação (INEP)</p>
                                       <div className="flex items-center gap-1">
                                          <Clock className={cn("h-3 w-3", allocHrs > (t.weekly_hours || 40) ? "text-rose-500" : "text-emerald-500")} />
                                          <p className={cn("text-[10px] font-bold", allocHrs > (t.weekly_hours || 40) ? "text-rose-600" : "text-slate-950")}>
                                             {allocHrs}H / {t.weekly_hours || 40}H
                                          </p>
                                       </div>
                                    </div>
                                 </div>

                                 <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-muted-foreground font-bold italic truncate max-w-[140px] text-[10px]">
                                       <Building2 className="h-3.5 w-3.5 opacity-40 shrink-0" />
                                       {getSchoolNames(t.id)}
                                    </div>
                                    <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setSelectedTeacherId(t.id); setAllocationDialog(true); }} className="h-10 px-4 rounded-xl text-[9px] font-black uppercase tracking-[0.2em] group-hover:bg-primary/5 transition-all">
                                       <ArrowRight className="h-3.5 w-3.5 mr-2" /> Lotação
                                    </Button>
                                 </div>
                              </div>
                            </CardContent>
                         </Card>
                       );
                    })}
                  </div>
                </div>
              </QueryStateHandler>
            </TabsContent>
            
            <TabsContent value="dashboard" className="mt-0 focus-visible:outline-none">
              <TeacherDashboardTab />
            </TabsContent>
            
            <TabsContent value="por-escola" className="mt-0 focus-visible:outline-none">
              <TeachersBySchoolTab schools={schools || []} />
            </TabsContent>
          </div>
        </Tabs>

        {/* Lúcid Art Strategic Footer Insight */}
        <div className="glass-vibrant p-12 rounded-[4.5rem] flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-2xl mt-12 mx-4 md:mx-0">
           <div className="w-28 h-28 rounded-[2.5rem] bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-primary/20 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Database className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Observatório de Capital Humano</h3>
              <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                 "O sucesso pedagógico é diretamente proporcional à valorização e à alocação correta do corpo docente. O monitoramento de lotação excedente e a correta alocação por unidade escolar garantem o cumprimento das diretrizes do FUNDEB e a qualidade do atendimento direto ao aluno."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-[0.02] pointer-events-none">
              <LayoutDashboard className="h-64 w-64 text-primary group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>

        {/* Teacher Form Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-3xl p-0 overflow-hidden border-none bg-white rounded-[2.5rem] shadow-premium max-h-[95vh] flex flex-col scale-100 duration-500">
            <div className="p-8 bg-primary/5 border-b border-primary/10 flex items-center justify-between shrink-0">
               <div className="flex items-center gap-6">
                  <div className="w-16 h-16 rounded-[1.5rem] bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
                     <UserCircle className="h-8 w-8" />
                  </div>
                  <div>
                     <DialogTitle className="text-2xl font-black tracking-tighter text-indigo-950 uppercase">
                        {editId ? "Prontuário Funcional" : "Admissão de Servidor"}
                     </DialogTitle>
                     <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-1 flex items-center gap-2">
                        <ShieldCheck className="h-3.5 w-3.5" /> Governança de RH SIGESCOLAR
                     </p>
                  </div>
               </div>
               <div className="hidden md:block"><MecBanner compact /></div>
            </div>
            
            <Tabs defaultValue="pessoal" className="flex-1 flex flex-col overflow-hidden">
              <div className="px-8 pt-6 pb-2 bg-white sticky top-0 z-20 border-b border-primary/5">
                <TabsList className="w-full justify-start h-12 bg-primary/5 p-1 rounded-2xl gap-2">
                  <TabsTrigger value="pessoal" className="rounded-xl font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6">Identidade</TabsTrigger>
                  <TabsTrigger value="funcional" className="rounded-xl font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6">Funcional</TabsTrigger>
                  <TabsTrigger value="formacao" className="rounded-xl font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6">Formação</TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-y-auto scrollbar-hide p-8 space-y-8">
                <TabsContent value="pessoal" className="space-y-8 mt-0 focus-visible:ring-0">
                   <div className="space-y-6">
                      <MecField label="Nome Completo" required mec showError={mecMissing(form.full_name)}>
                         <div className="relative group">
                            <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40" />
                            <Input value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} className="h-14 pl-11 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs" />
                         </div>
                      </MecField>
                      <div className="grid grid-cols-2 gap-4">
                        <MecField label="CPF" required mec showError={mecMissing(form.cpf)}>
                           <Input value={form.cpf} onChange={e => setForm({...form, cpf: formatCPF(e.target.value)})} className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs px-6" />
                        </MecField>
                        <F label="Telefone"><Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs px-6" /></F>
                      </div>
                      <F label="E-mail"><Input value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs px-6" /></F>
                   </div>
                </TabsContent>
                <TabsContent value="funcional" className="space-y-8 mt-0 focus-visible:ring-0">
                  <div className="grid grid-cols-2 gap-4">
                     <F label="Matrícula"><Input value={form.registration_number} onChange={e => setForm({...form, registration_number: e.target.value})} className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs px-6" /></F>
                     <MecField label="Admissão" required mec showError={mecMissing(form.hire_date)}><Input type="date" value={form.hire_date} onChange={e => setForm({...form, hire_date: e.target.value})} className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs px-6" /></MecField>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                     <F label="Função"><Select value={form.role_type} onValueChange={v => setForm({...form, role_type: v})}><SelectTrigger className="h-12 bg-muted/20 rounded-2xl"><SelectValue /></SelectTrigger><SelectContent>{roleTypes.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></F>
                     <F label="Carga Horária"><Input type="number" value={form.weekly_hours} onChange={e => setForm({...form, weekly_hours: Number(e.target.value)})} className="h-12 bg-muted/20 rounded-2xl font-black px-6" /></F>
                  </div>
                </TabsContent>
                <TabsContent value="formacao" className="space-y-8 mt-0 focus-visible:ring-0">
                  <F label="Graduação"><Input value={form.education_degree} onChange={e => setForm({...form, education_degree: e.target.value})} className="h-12 bg-muted/20 rounded-2xl font-bold px-6" /></F>
                  <F label="Especializações"><Textarea value={form.specializations} onChange={e => setForm({...form, specializations: e.target.value})} className="min-h-[100px] bg-muted/20 rounded-[2rem] p-6 text-xs font-bold" /></F>
                </TabsContent>
              </div>
            </Tabs>
            <DialogFooter className="p-8 bg-muted/5 border-t border-primary/5 flex gap-4 shrink-0">
              <Button variant="ghost" onClick={() => setDialogOpen(false)} className="flex-1 h-14 rounded-2xl text-[10px] font-black uppercase tracking-widest">Cancelar</Button>
              <Button onClick={handleSave} disabled={saving} className="flex-[2] h-14 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium transition-all">
                {saving ? "Salvando..." : "Homologar Servidor"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Allocation Dialog */}
        <Dialog open={allocationDialog} onOpenChange={setAllocationDialog}>
          <DialogContent className="max-w-md p-0 overflow-hidden border-none bg-white rounded-[2.5rem] shadow-premium">
            <div className="p-8 bg-emerald-500/5 border-b border-emerald-500/10 flex items-center gap-6">
                <div className="w-16 h-16 rounded-[1.5rem] bg-emerald-500 flex items-center justify-center text-white shadow-lg"><UserCheck className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black tracking-tighter text-emerald-600 uppercase">Alocação</DialogTitle></div>
            </div>
            <div className="p-8 space-y-6">
              <F label="Escola"><Select value={allocSchoolId} onValueChange={setAllocSchoolId}><SelectTrigger className="h-14 bg-muted/20 rounded-2xl"><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{schools?.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select></F>
              <F label="Horas"><Input type="number" value={allocHours} onChange={e => setAllocHours(Number(e.target.value))} className="h-14 bg-muted/20 rounded-2xl font-black" /></F>
            </div>
            <div className="p-8 border-t bg-muted/5 flex gap-4">
              <Button onClick={() => setAllocationDialog(false)} variant="ghost" className="flex-1 h-14 rounded-2xl uppercase font-black text-[10px]">Cancelar</Button>
              <Button onClick={handleAllocate} className="flex-[2] h-14 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black uppercase text-xs shadow-premium">Confirmar Lotação</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageTransition>
  );
}
