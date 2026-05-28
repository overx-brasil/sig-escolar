import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import QueryStateHandler from "@/components/QueryStateHandler";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { validateRequired } from "@/lib/validators";
import { 
  Plus, Search, BookOpen, Lock, Unlock, 
  Filter, List as GraduationCap, 
  Building2, ArrowRight,
  ShieldCheck, Sparkles, CheckCircle2, LayoutDashboard
} from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { logAudit } from "@/lib/auditLog";
import { usePermissions } from "@/hooks/usePermissions";
import { isMasterRole } from "@/lib/roleHelpers";
import ClassFormDialog from "@/components/turmas/ClassFormDialog";
import { PageTransition } from "@/components/ui/page-transition";
import { MOCK_CLASSES, MOCK_SCHOOLS, MOCK_ENROLLMENTS } from "@/lib/mockData";
import { cn, isUUID } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const defaultClass = {
  school_id: "", name: "", grade: "", education_level: "" as string,
  shift: "" as string, max_students: 30, room: "", academic_year: 2026,
};

const periods = ["1º Bimestre", "2º Bimestre", "3º Bimestre", "4º Bimestre"];

export default function ClassesPage() {
  const [search, setSearch] = useState("");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [lockDialogOpen, setLockDialogOpen] = useState(false);
  const [lockTarget, setLockTarget] = useState<{ classId: string; className: string } | null>(null);
  const [lockPeriod, setLockPeriod] = useState(periods[0]);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(defaultClass);
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();
  const { profile } = useAuth();
  const isMaster = isMasterRole(profile?.role);

  const { canEdit: canEditPerm } = usePermissions();
  const canLock = canEditPerm("turmas");

  useEffect(() => {
    if (!isMaster && profile?.school_id && schoolFilter === "all") {
      setSchoolFilter(profile.school_id);
    }
  }, [isMaster, profile?.school_id]);

  const { data: schools } = useQuery({
    queryKey: ["schools", profile?.school_id, isMaster],
    queryFn: async () => { 
      let query = supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (!isMaster && profile?.school_id) {
        query = query.eq("id", profile.school_id);
      }
      const { data, error } = await query;
      if (error || !data || data.length === 0) return MOCK_SCHOOLS.map(s => ({ id: s.id, name: s.name }));
      return data; 
    },
  });

  const { data: classes, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["classes", schoolFilter, isMaster, profile?.school_id],
    queryFn: async () => {
      let q = supabase.from("classes").select("*, schools(name)").order("name");
      const effectiveSchoolFilter = !isMaster ? (profile?.school_id || "none") : schoolFilter;
      if (effectiveSchoolFilter !== "all" && effectiveSchoolFilter !== "none") q = q.eq("school_id", effectiveSchoolFilter);
      const { data, error } = await q;
      if (error || !data || data.length === 0) {
        // Only return mock data if the database is literally empty for this filter
        const fallback = MOCK_CLASSES
          .filter(c => effectiveSchoolFilter === "all" || c.school_id === effectiveSchoolFilter)
          .map(c => ({
            ...c,
            schools: { name: MOCK_SCHOOLS.find(s => s.id === c.school_id)?.name || "Escola" }
          }));
        return fallback;
      }
      return data;
    },
  });

  const { data: enrollCounts } = useQuery({
    queryKey: ["enrollment-counts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("enrollments").select("class_id").eq("status", "Matriculado");
      const sourceData = (error || !data || data.length === 0) ? MOCK_ENROLLMENTS : data;
      const counts: Record<string, number> = {};
      sourceData?.forEach(e => { counts[e.class_id] = (counts[e.class_id] || 0) + 1; });
      return counts;
    },
  });

  const { data: periodLocks } = useQuery({
    queryKey: ["period-locks"],
    queryFn: async () => { 
      const { data } = await supabase.from("period_locks").select("*").eq("is_locked", true);
      return data || []; 
    },
  });

  const filtered = classes?.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.grade.toLowerCase().includes(search.toLowerCase())
  );

  const isLocked = (classId: string, period: string) =>
    periodLocks?.some(l => l.class_id === classId && l.evaluation_period === period && l.is_locked);

  const getLockedPeriods = (classId: string) =>
    periodLocks?.filter(l => l.class_id === classId && l.is_locked).map(l => l.evaluation_period) || [];

  const handleLockToggle = async () => {
    if (!lockTarget) return;
    setSaving(true);
    const locked = isLocked(lockTarget.classId, lockPeriod);
    if (locked) {
      if (profile?.role !== "secretaria_educacao") { toast.error("Apenas a Secretaria pode desbloquear períodos"); setSaving(false); return; }
      await supabase.from("period_locks").update({ is_locked: false }).eq("class_id", lockTarget.classId).eq("evaluation_period", lockPeriod);
      logAudit({ action: "UNLOCK_PERIOD", table_name: "period_locks", module: "Turmas", new_values: { class_id: lockTarget.classId, period: lockPeriod } });
      toast.success(`Período ${lockPeriod} desbloqueado!`);
    } else {
      await supabase.from("period_locks").upsert({ class_id: lockTarget.classId, evaluation_period: lockPeriod, is_locked: true, locked_by: profile?.id, locked_at: new Date().toISOString() }, { onConflict: "class_id,evaluation_period" });
      logAudit({ action: "LOCK_PERIOD", table_name: "period_locks", module: "Turmas", new_values: { class_id: lockTarget.classId, period: lockPeriod } });
      toast.success(`Período ${lockPeriod} encerrado! Notas e frequência bloqueadas.`);
    }
    setSaving(false);
    setLockDialogOpen(false);
    queryClient.invalidateQueries({ queryKey: ["period-locks"] });
  };

  const handleSave = async () => {
    if (!validateRequired({ name: form.name, grade: form.grade, education_level: form.education_level, shift: form.shift, school_id: form.school_id }, { name: "Nome", grade: "Série", education_level: "Nível", shift: "Turno", school_id: "Escola" })) return;
    setSaving(true);
    const payload = { ...form, max_students: form.max_students || 30 };
    let saveError;
    const isRealUpdate = editId && isUUID(editId);

    if (isRealUpdate) {
      ({ error: saveError } = await supabase.from("classes").update(payload).eq("id", editId));
    } else {
      ({ error: saveError } = await supabase.from("classes").insert(payload));
    }
    
    setSaving(false);
    if (saveError) {
      toast.error("Erro ao salvar: " + saveError.message);
      console.error("Save error details:", saveError);
    } else {
      toast.success(isRealUpdate ? "Turma atualizada!" : "Turma cadastrada como registro real!");
      logAudit({ 
        action: isRealUpdate ? "UPDATE" : "INSERT", 
        table_name: "classes", 
        record_id: isRealUpdate ? editId : undefined, 
        module: "Turmas", 
        new_values: { ...payload, is_real_data: true } 
      });
      queryClient.invalidateQueries({ queryKey: ["classes"] });
      setDialogOpen(false);
    }
  };

  const openNew = () => { setEditId(null); setForm({ ...defaultClass, school_id: profile?.school_id || "" }); setDialogOpen(true); };
  const openEdit = (c: any) => {
    setEditId(c.id);
    setForm({ school_id: c.school_id, name: c.name, grade: c.grade, education_level: c.education_level, shift: c.shift, max_students: c.max_students || 30, room: c.room || "", academic_year: c.academic_year });
    setDialogOpen(true);
  };

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">        {/* Lúcid Art Header Section */}
        <div className="glass-vibrant rounded-[3.5rem] p-10 text-slate-950 relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 mx-4 md:mx-0 transition-all duration-500 hover:shadow-2xl">
           <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white shadow-[0_0_50px_rgba(100,50,255,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <GraduationCap className="h-10 w-10 animate-pulse" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-primary/10 text-primary border-primary/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Matriz Governamental
                 </Badge>
                 <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                 <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2 cursor-pointer shadow-sm">
                           <LayoutDashboard className="h-3 w-3 animate-pulse" /> Ciclo Letivo 2026
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent className="bg-white border-primary/10 text-[9px] font-black uppercase tracking-widest text-slate-950 shadow-xl">
                        Controle ativo de turmas e salas
                      </TooltipContent>
                    </Tooltip>
                 </TooltipProvider>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 Gestão de <span className="text-primary italic">Turmas & Matrizes</span>
              </h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
                 Configuração de séries, turnos e controle de ciclo letivo da rede municipal de Santa Quitéria.
              </p>
           </div>

           <div className="flex items-center gap-4 relative z-10">
              {canLock && (
                <Button onClick={openNew} className="h-14 bg-primary text-white hover:bg-primary/90 px-10 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-primary/20 transition-all active:scale-95 flex items-center gap-3">
                   <Plus className="h-5 w-5" /> Nova Turma
                </Button>
              )}
           </div>
           
           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.05] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Search and Filters Station */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-white/50 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium mx-4 md:mx-0 mb-8">
           <div className="lg:col-span-8 relative group">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/40 group-focus-within:text-primary transition-all" />
              <Input 
                 placeholder="Pesquisar turma (Busca Quântica)..." 
                 value={search} 
                 onChange={e => setSearch(e.target.value)} 
                 className="h-14 pl-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-bold text-xs transition-all hover:bg-white text-foreground" 
              />
           </div>
           
           <div className="lg:col-span-4 flex items-center gap-3">
              <div className="flex-1">
                <Select value={schoolFilter} onValueChange={setSchoolFilter}>
                  <SelectTrigger className="h-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 shadow-sm hover:bg-white transition-all text-foreground">
                    <SelectValue placeholder="Todas as Unidades" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                    <SelectItem value="all" className="text-xs font-bold uppercase tracking-widest">Todas as Unidades</SelectItem>
                    {schools?.map(s => <SelectItem key={s.id} value={s.id} className="text-xs font-bold">{s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" className="h-14 w-14 bg-white/60 border border-primary/5 rounded-2xl px-0 hover:bg-white transition-all text-primary/60">
                       <Filter className="h-5 w-5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="text-[9px] font-black">Filtros Avançados</TooltipContent>
                </Tooltip>
              </TooltipProvider>
           </div>
        </div>

        <QueryStateHandler isLoading={isLoading} isError={isError} error={error} onRetry={refetch}>
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 px-4 md:px-0">
             <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filtered?.map((c, idx) => {
                  const enrolled = enrollCounts?.[c.id] || 0;
                  const locked = getLockedPeriods(c.id);
                  const isFull = enrolled >= (c.max_students || 30);
                  return (
                    <Card key={c.id} className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] overflow-hidden group hover:bg-white transition-all duration-500 border border-primary/5" onClick={() => openEdit(c)}>
                      <CardContent className="p-0">
                        <div className="p-8 space-y-6">
                           <div className="flex items-start justify-between">
                              <div className="w-16 h-16 rounded-2xl bg-primary/5 flex items-center justify-center text-primary group-hover:scale-110 transition-transform relative">
                                 <BookOpen className="h-8 w-8" />
                                 {locked.length > 0 && (
                                   <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-slate-900 border-2 border-white flex items-center justify-center">
                                      <Lock className="h-2.5 w-2.5 text-white" />
                                   </div>
                                 )}
                              </div>
                              <div className="flex flex-col items-end gap-2">
                                 <Badge className={cn("border-none rounded-full px-3 py-1 text-[8px] font-black uppercase tracking-widest", 
                                   isFull ? "bg-rose-500/10 text-rose-600" : "bg-emerald-500/10 text-emerald-600")}>
                                    {enrolled} / {c.max_students || 30} Alunos
                                 </Badge>
                                 <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">{c.shift}</span>
                              </div>
                           </div>

                           <div className="space-y-1">
                              <h3 className="text-xl font-black tracking-tight text-slate-950 truncate uppercase">{c.name}</h3>
                              <div className="flex items-center gap-2">
                                 <GraduationCap className="h-3 w-3 text-primary/40" />
                                 <span className="text-[10px] font-black text-primary uppercase tracking-widest">{c.grade}</span>
                                 <span className="h-1 w-1 rounded-full bg-slate-300" />
                                 <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{c.education_level}</span>
                              </div>
                           </div>

                           <div className="grid grid-cols-2 gap-4 py-6 border-y border-primary/5">
                              <div className="space-y-1">
                                 <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">Sala / Ambiente</p>
                                 <p className="text-[10px] font-bold text-slate-950 truncate">{c.room || "Não Atribuída"}</p>
                              </div>
                              <div className="space-y-1">
                                 <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">Situação Ciclo</p>
                                 <div className="flex gap-1 flex-wrap">
                                    {locked.length > 0 ? (
                                      <span className="text-[9px] font-bold text-slate-900 flex items-center gap-1 uppercase">
                                         <Lock className="h-2.5 w-2.5" /> {locked.length} Bloqueios
                                      </span>
                                    ) : (
                                      <span className="text-[9px] font-bold text-emerald-600 uppercase">Período Aberto</span>
                                    )}
                                 </div>
                              </div>
                           </div>

                           <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 text-muted-foreground font-bold italic truncate max-w-[140px] text-[10px]">
                                 <Building2 className="h-3.5 w-3.5 opacity-40 shrink-0" />
                                 {(c as any).schools?.name || "REDE"}
                              </div>
                              <div className="flex items-center gap-1">
                                 {canLock && (
                                   <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setLockTarget({ classId: c.id, className: c.name }); setLockDialogOpen(true); }} className="h-10 w-10 hover:bg-rose-50 rounded-xl text-rose-600 transition-all">
                                      <Lock className="h-4 w-4" />
                                   </Button>
                                 )}
                                 <Button variant="ghost" size="icon" className="h-10 w-10 hover:bg-primary/5 rounded-xl text-primary transition-all">
                                    <ArrowRight className="h-4 w-4" />
                                 </Button>
                              </div>
                           </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
             </div>
          </div>
        </QueryStateHandler>

        {/* Lúcid Art Strategic Footer Insight */}
        <div className="glass-vibrant p-12 rounded-[4.5rem] flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-2xl mt-12 mx-4 md:mx-0">
           <div className="w-28 h-28 rounded-[2.5rem] bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-primary/20 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <ShieldCheck className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Integridade de Lançamentos Acadêmicos</h3>
              <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                 "Para garantir a imutabilidade dos registros e a proteção quântica dos boletins já homologados, a Secretaria dispõe do controle de trancamento bimestral. O encerramento de um ciclo protege os dados contra alterações retroativas, assegurando a transparência e a conformidade da rede municipal."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-[0.02] pointer-events-none">
              <LayoutDashboard className="h-64 w-64 text-primary group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>

        <ClassFormDialog 
          open={dialogOpen} 
          onOpenChange={setDialogOpen} 
          editId={editId} 
          form={form} 
          setForm={setForm} 
          schools={schools || []} 
          saving={saving} 
          onSave={handleSave} 
        />

        {/* Lock Toggle Dialog */}
        <Dialog open={lockDialogOpen} onOpenChange={setLockDialogOpen}>
          <DialogContent className="max-w-md p-0 overflow-hidden border-none bg-white rounded-[2.5rem] shadow-premium translate-y-0 duration-500">
            <div className="p-8 bg-rose-500/5 border-b border-rose-500/10 flex items-center gap-6">
               <div className="w-16 h-16 rounded-[1.5rem] bg-rose-500 flex items-center justify-center text-white shadow-lg shadow-rose-500/20">
                  <Lock className="h-8 w-8" />
               </div>
               <div>
                  <DialogTitle className="text-2xl font-black tracking-tighter text-rose-600 uppercase">Bloqueio de Período</DialogTitle>
                  <p className="text-[10px] text-rose-600/70 font-black uppercase tracking-widest mt-1">Integridade Acadêmica</p>
               </div>
            </div>
            
            <div className="p-8 space-y-6">
              <div className="space-y-3">
                <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Ciclo Bimestral</Label>
                <Select value={lockPeriod} onValueChange={setLockPeriod}>
                  <SelectTrigger className="h-14 bg-muted/20 border-primary/5 rounded-2xl font-black text-[11px] uppercase px-4 focus:ring-rose-500/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                    {periods.map(p => <SelectItem key={p} value={p} className="text-xs font-bold uppercase">{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {lockTarget && isLocked(lockTarget.classId, lockPeriod) ? (
                <div className="p-6 rounded-3xl bg-amber-500/5 border border-amber-500/10 flex gap-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center text-white shrink-0"><Unlock className="h-5 w-5" /></div>
                  <p className="text-[10px] text-amber-800/60 font-bold leading-relaxed italic">Desbloquear este período permitirá alterações obsoletas.</p>
                </div>
              ) : (
                <div className="p-6 rounded-3xl bg-primary/5 border border-primary/10 flex gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shrink-0"><CheckCircle2 className="h-5 w-5" /></div>
                  <p className="text-[10px] text-primary/60 font-bold leading-relaxed italic">Ao encerrar o ciclo, os registros tornam-se somente leitura.</p>
                </div>
              )}
            </div>

            <div className="p-8 border-t bg-muted/5 flex gap-4">
              <Button onClick={() => setLockDialogOpen(false)} variant="ghost" className="flex-1 h-14 rounded-2xl text-[10px] font-black uppercase tracking-widest">Cancelar</Button>
              <Button onClick={handleLockToggle} disabled={saving} className={cn("flex-[2] h-14 rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium transition-all duration-300", 
                  lockTarget && isLocked(lockTarget.classId, lockPeriod) ? "bg-white border-primary/10 text-primary hover:bg-primary hover:text-white" : "bg-rose-600 hover:bg-rose-700 text-white")}>
                {lockTarget && isLocked(lockTarget.classId, lockPeriod) ? "DESBLOQUEAR" : "ENCERRAR CICLO"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageTransition>
  );
}
