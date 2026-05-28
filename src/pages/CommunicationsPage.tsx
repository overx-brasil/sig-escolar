import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { validateRequired } from "@/lib/validators";
import { 
  Megaphone, Download, BarChart3, Bell, Send, 
  Sparkles, LayoutGrid,
  Zap, Clock, TrendingUp, History
} from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";

import QueryStateHandler from "@/components/QueryStateHandler";
import { logAudit } from "@/lib/auditLog";
import { isAfter, parseISO, subDays, differenceInHours } from "date-fns";
import { isMasterRole } from "@/lib/roleHelpers";
import { useNotifications } from "@/hooks/useNotifications";
import CommunicationListTab from "@/components/comunicados/CommunicationListTab";
import CommunicationAnalyticsTab from "@/components/comunicados/CommunicationAnalyticsTab";
import CommunicationFormDialog, { type CommunicationFormData } from "@/components/comunicados/CommunicationFormDialog";
import { PageTransition } from "@/components/ui/page-transition";
import { cn } from "@/lib/utils";

const ROLE_LABELS: Record<string, string> = {
  secretaria_educacao: "Secretaria de Educação", diretor: "Diretor", secretario_escolar: "Secretário Escolar",
  professor: "Professor", pai_responsavel: "Pai/Responsável", monitor: "Monitor", contador: "Contador", bibliotecario: "Bibliotecário",
};

interface Communication {
  id: string; author_id: string; school_id: string | null; title: string; message: string;
  priority: string; target_roles: string[]; is_published: boolean; created_at: string;
  requires_read_confirmation?: boolean; hide_content_until_confirmed?: boolean; content_preview?: string;
}

export default function CommunicationsPage() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const { createNotification } = useNotifications();
  const [search, setSearch] = useState("");
  const [filterSchool, setFilterSchool] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterDateRange, setFilterDateRange] = useState("all");
  const [filterReadStatus, setFilterReadStatus] = useState("all");
  const [readDetailsDialog, setReadDetailsDialog] = useState<string | null>(null);

  const isMaster = isMasterRole(profile?.role);
  const { canCreate: canCreatePerm, canEdit: canEditPerm } = usePermissions();
  const canManage = canCreatePerm("comunicados") || canEditPerm("comunicados");

  useEffect(() => {
    if (!isMaster && profile?.school_id && filterSchool === "all") {
      setFilterSchool(profile.school_id);
    }
  }, [isMaster, profile?.school_id]);

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-list", profile?.school_id, isMaster],
    queryFn: async () => { 
      let query = supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (!isMaster && profile?.school_id) query = query.eq("id", profile.school_id);
      const { data, error } = await query;
      if (error) throw error; 
      return data; 
    },
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ["author-profiles", profile?.school_id, isMaster],
    queryFn: async () => { 
      let query = supabase.from("profiles").select("id, full_name, role, school_id").order("full_name");
      if (!isMaster && profile?.school_id) query = query.eq("school_id", profile.school_id);
      const { data } = await query;
      return data || []; 
    },
  });

  const { data: allComms = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["communications", profile?.school_id, isMaster],
    queryFn: async () => { 
      let query = supabase.from("communications").select("*").order("created_at", { ascending: false });
      if (!isMaster) query = query.or(`school_id.is.null,school_id.eq.${profile?.school_id || 'none'}`);
      const { data, error } = await query;
      if (error) throw error; 
      return (data || []) as Communication[]; 
    },
  });

  const communications = useMemo(() => {
    return allComms.filter(c => {
      if (search.trim() && !c.title.toLowerCase().includes(search.toLowerCase()) && !c.message.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterSchool !== "all") { if (filterSchool === "global" && c.school_id !== null) return false; if (filterSchool !== "global" && c.school_id !== filterSchool) return false; }
      if (filterPriority !== "all" && c.priority !== filterPriority) return false;
      if (filterDateRange !== "all") { const days = parseInt(filterDateRange); if (!isAfter(parseISO(c.created_at), subDays(new Date(), days))) return false; }
      return true;
    });
  }, [allComms, search, filterSchool, filterPriority, filterDateRange]);

  const { data: myReads = [] } = useQuery({
    queryKey: ["my-comm-reads", profile?.id],
    queryFn: async () => { if (!profile?.id) return []; const { data } = await supabase.from("communication_reads").select("*").eq("user_id", profile.id); return data || []; },
    enabled: !!profile?.id,
  });

  const { data: allReads = [] } = useQuery({
    queryKey: ["all-comm-reads"],
    queryFn: async () => { const { data } = await supabase.from("communication_reads").select("communication_id, user_id, read_confirmed, confirmed_at"); return data || []; },
    enabled: canManage,
  });

  const myReadMap = new Map(myReads.map((r: any) => [r.communication_id, r]));

  const filteredComms = useMemo(() => {
    if (filterReadStatus === "all") return communications;
    return communications.filter(c => {
      const read = myReadMap.get(c.id);
      if (filterReadStatus === "lido") return !!read?.read_confirmed;
      if (filterReadStatus === "nao_lido") return !read?.read_confirmed;
      return true;
    });
  }, [communications, filterReadStatus, myReadMap]);

  useEffect(() => {
    const channel = supabase.channel("communications-realtime").on("postgres_changes", { event: "*", schema: "public", table: "communications" }, () => {
      queryClient.invalidateQueries({ queryKey: ["communications"] });
    }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  const createMutation = useMutation({
    mutationFn: async (formData: CommunicationFormData) => {
      if (!validateRequired({ title: formData.title, message: formData.message }, { title: "Título", message: "Mensagem" })) throw new Error("Campos obrigatórios não preenchidos");
      const payload: Record<string, unknown> = { author_id: profile!.id, title: formData.title, message: formData.message, priority: formData.priority, target_roles: formData.targetRoles, school_id: formData.schoolId === "all" ? null : formData.schoolId, requires_read_confirmation: formData.requiresConfirmation, hide_content_until_confirmed: formData.hideContent, content_preview: formData.contentPreview || null };
      const { error } = await supabase.from("communications").insert(payload as any);
      if (error) throw error;
      return formData;
    },
    onSuccess: (formData) => {
      queryClient.invalidateQueries({ queryKey: ["communications"] });
      logAudit({ action: "INSERT", table_name: "communications", module: "comunicados", new_values: { title: formData.title, priority: formData.priority } });
      createNotification.mutate({ title: `📢 ${formData.priority === "urgente" ? "URGENTE: " : ""}${formData.title}`, message: formData.message.substring(0, 120) + (formData.message.length > 120 ? "..." : ""), type: formData.priority === "urgente" ? "warning" : "info", module: "comunicados", metadata: { priority: formData.priority } });
      toast.success("Comunicado enviado com sucesso!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao enviar comunicado."),
  });

  const confirmReadMutation = useMutation({
    mutationFn: async (commId: string) => {
      const { error } = await supabase.from("communication_reads").upsert({ communication_id: commId, user_id: profile!.id, read_confirmed: true, confirmed_at: new Date().toISOString() } as any, { onConflict: "communication_id,user_id" });
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["my-comm-reads"] }); queryClient.invalidateQueries({ queryKey: ["all-comm-reads"] }); toast.success("Leitura confirmada!"); },
  });

  const getAuthorName = (authorId: string) => profiles.find(p => p.id === authorId)?.full_name || "Usuário";
  const getSchoolName = (schoolId: string | null) => { if (!schoolId) return "Todas as escolas"; return schools.find(s => s.id === schoolId)?.name || "Escola"; };
  const getTargetUserCount = (comm: Communication) => {
    let targets = profiles;
    if (comm.target_roles.length > 0) targets = targets.filter(p => comm.target_roles.includes(p.role));
    if (comm.school_id) targets = targets.filter(p => p.school_id === comm.school_id);
    return Math.max(targets.length, 1);
  };

  const dashboardData = useMemo(() => {
    const withConfirmation = allComms.filter(c => c.requires_read_confirmation).length;
    const totalReads = allReads.filter(r => r.read_confirmed).length;
    const totalTargets = allComms.filter(c => c.requires_read_confirmation).reduce((sum, c) => sum + getTargetUserCount(c), 0);
    const readRate = totalTargets > 0 ? Math.round((totalReads / totalTargets) * 100) : 0;
    const byPriority = [
      { name: "Normal", value: allComms.filter(c => c.priority === "normal").length, fill: "#6366F1" },
      { name: "Importante", value: allComms.filter(c => c.priority === "importante").length, fill: "#F59E0B" },
      { name: "Urgente", value: allComms.filter(c => c.priority === "urgente").length, fill: "#EF4444" },
    ];
    const schoolMap: Record<string, number> = {};
    allComms.forEach(c => { const name = c.school_id ? (schools.find(s => s.id === c.school_id)?.name || "Outra") : "Global"; schoolMap[name] = (schoolMap[name] || 0) + 1; });
    const bySchool = Object.entries(schoolMap).map(([name, value]) => ({ name: name.length > 20 ? name.substring(0, 18) + "…" : name, value })).sort((a, b) => b.value - a.value).slice(0, 8);
    return { withConfirmation, readRate, byPriority, bySchool };
  }, [allComms, allReads, schools, profiles]);

  const overdueCount = useMemo(() => {
    let count = 0;
    allComms.filter(c => c.requires_read_confirmation).forEach(c => {
      const hrs = differenceInHours(new Date(), new Date(c.created_at));
      if (hrs <= 48) return;
      let targets = profiles;
      if (c.target_roles.length > 0) targets = targets.filter(p => c.target_roles.includes(p.role));
      if (c.school_id) targets = targets.filter(p => p.school_id === c.school_id);
      targets.forEach(t => { if (!allReads.find(r => r.communication_id === c.id && r.user_id === t.id && r.read_confirmed)) count++; });
    });
    return count;
  }, [allComms, allReads, profiles]);

  const stats = { total: filteredComms.length, urgente: filteredComms.filter(c => c.priority === "urgente").length, importante: filteredComms.filter(c => c.priority === "importante").length, normal: filteredComms.filter(c => c.priority === "normal").length };

  return (
    <PageTransition>
      <div className="space-y-10 pb-20 animate-in fade-in duration-700">
        {/* White-First Header Section */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5 mx-4 md:mx-0">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <Megaphone className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-indigo-100 text-indigo-600 border-indigo-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Mural de Avisos da Rede
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Canal de Transparência</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
              Comunicados <span className="text-indigo-600 italic">& Avisos</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic text-balance">
              Envie recados importantes para toda a escola e acompanhe quem já leu em tempo real.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
            <div className="flex bg-slate-50 p-1.5 rounded-2xl border border-primary/5 shadow-sm">
               <button aria-label="Exportar Frequências (CSV)" onClick={() => {
                   const h = ["Título", "Prioridade", "Escola", "Destinatários", "Data"];
                   const r = filteredComms.map(c => [c.title, c.priority, getSchoolName(c.school_id), c.target_roles.map(r => ROLE_LABELS[r] || r).join(", "), c.created_at]);
                   exportToCsv("comunicados.csv", h, r);
                 }} className="h-10 px-4 hover:bg-white rounded-xl transition-all text-indigo-600/60 hover:text-indigo-600 font-black text-[10px] uppercase tracking-widest flex items-center gap-2" title="Baixar Tabela">
                  <Download className="h-4 w-4" /> Baixar Tabela
               </button>
            </div>
            {canManage && (
              <CommunicationFormDialog
                schools={schools}
                onSubmit={(data) => createMutation.mutate(data)}
                isPending={createMutation.isPending}
                trigger={
                  <Button className="h-14 px-8 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100 transition-all active:scale-95 gap-3">
                    <Send className="h-5 w-5" />
                    <span>NOVO COMUNICADO</span>
                  </Button>
                }
              />
            )}
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-indigo-500/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

         {/* KPI Monitoring Station Lucid Art */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 px-4 md:px-0">
           {[
             { label: "Total de Avisos", value: allComms.length, sub: "Exercício 2024", icon: LayoutGrid, color: "indigo" },
             { label: "Avisos Urgentes", value: stats.urgente, sub: "Atenção Imediata", icon: Bell, color: "rose", isCritical: stats.urgente > 0 },
             { label: "Qualidade de Leitura", value: `${dashboardData.readRate}%`, sub: "Rede Engajada", icon: TrendingUp, color: "emerald" },
             { label: "Não Lidos (48h)", value: overdueCount, sub: "Mensagens Paradas", icon: Clock, color: "amber", isCritical: overdueCount > 0 }
           ].map((kpi, idx) => (
             <div key={idx} className={cn(
               "bg-white/70 backdrop-blur-xl p-8 rounded-[2.5rem] border border-primary/5 shadow-premium group hover:bg-white transition-all overflow-hidden relative",
               kpi.isCritical && "ring-2 ring-rose-500/10 bg-rose-500/[0.02]"
             )}>
                <div className="relative z-10">
                   <p className="text-[10px] font-black text-indigo-900/30 uppercase tracking-[0.2em] mb-4">{kpi.label}</p>
                   <div className="flex items-end gap-2">
                      <h3 className={cn("text-4xl font-black tracking-tighter leading-none", kpi.isCritical ? "text-rose-600" : "text-slate-950")}>{kpi.value}</h3>
                      <p className="text-[10px] font-bold text-indigo-600/40 uppercase mb-1">{kpi.sub}</p>
                   </div>
                </div>
                <kpi.icon className={cn("absolute -right-4 -bottom-4 h-24 w-24 opacity-5 group-hover:rotate-12 group-hover:scale-110 transition-all duration-500 rotate-12", 
                  kpi.color === "indigo" ? "text-indigo-600" : 
                  kpi.color === "rose" ? "text-rose-600" : 
                  kpi.color === "emerald" ? "text-emerald-600" : "text-amber-600")} />
             </div>
           ))}
        </div>

        <QueryStateHandler isLoading={isLoading} isError={isError} error={error} onRetry={refetch}>
          <div className="space-y-8 px-4 md:px-0">
            <Tabs defaultValue="lista" className="w-full">
              <div className="flex items-center justify-between gap-4 mb-8 bg-white/70 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium max-w-fit mx-auto lg:mx-0">
                <TabsList className="bg-transparent h-12 gap-1.5 px-1">
                  <TabsTrigger value="lista" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                    <History className="h-4 w-4" /> Mural de Avisos
                  </TabsTrigger>
                  {canManage && (
                    <TabsTrigger value="dashboard" className="rounded-2xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                      <BarChart3 className="h-4 w-4" /> Gráficos de Leitura
                    </TabsTrigger>
                  )}
                </TabsList>
              </div>

              <div className="mt-8">
                <TabsContent value="lista" className="animate-in fade-in slide-in-from-bottom-5 duration-700">
                  <CommunicationListTab
                    filteredComms={filteredComms} stats={stats}
                    search={search} setSearch={setSearch}
                    filterSchool={filterSchool} setFilterSchool={setFilterSchool}
                    filterPriority={filterPriority} setFilterPriority={setFilterPriority}
                    filterDateRange={filterDateRange} setFilterDateRange={setFilterDateRange}
                    filterReadStatus={filterReadStatus} setFilterReadStatus={setFilterReadStatus}
                    schools={schools} myReadMap={myReadMap} allReads={allReads}
                    profileId={profile?.id || ""} canManage={canManage}
                    getAuthorName={getAuthorName} getSchoolName={getSchoolName} getTargetUserCount={getTargetUserCount}
                    onConfirmRead={(commId) => confirmReadMutation.mutate(commId)}
                    onOpenReadDetails={(commId) => setReadDetailsDialog(commId)}
                  />
                </TabsContent>

                {canManage && (
                  <TabsContent value="dashboard" className="animate-in fade-in slide-in-from-bottom-5 duration-700">
                    <CommunicationAnalyticsTab
                      dashboardData={dashboardData}
                      allComms={allComms} allReads={allReads} profiles={profiles}
                      overdueCount={overdueCount}
                      totalConfirmed={allReads.filter(r => r.read_confirmed).length}
                      readDetailsDialog={readDetailsDialog}
                      setReadDetailsDialog={setReadDetailsDialog}
                      onSendReminder={(comm) => {
                        let targetUsers = profiles;
                        if (comm.target_roles?.length > 0) targetUsers = targetUsers.filter((p: any) => comm.target_roles.includes(p.role));
                        if (comm.school_id) targetUsers = targetUsers.filter((p: any) => p.school_id === comm.school_id);
                        const commReads = allReads.filter(r => r.communication_id === comm.id && r.read_confirmed);
                        const unread = targetUsers.filter(u => !commReads.find(r => r.user_id === u.id));
                        if (unread.length === 0) { toast.info("Todos já leram!"); return; }
                        createNotification.mutate({ title: `📢 Lembrete: ${comm.title}`, message: `Você ainda não confirmou a leitura deste comunicado.`, type: "warning", module: "comunicados" });
                        toast.success(`Lembrete enviado para ${unread.length} destinatário(s)!`);
                      }}
                    />
                  </TabsContent>
                )}
              </div>
            </Tabs>
          </div>
        </QueryStateHandler>

        {/* White-First Footer Insight */}
        <div className="p-12 rounded-[4rem] bg-white border border-primary/10 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-premium mt-12 mx-4 md:mx-0">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
           <div className="w-28 h-28 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-premium border border-indigo-500/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Zap className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Engajamento Institucional</h3>
              <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                 "A comunicação fluida é a base da gestão escolar moderna. Através deste mural digital, garantimos que as informações críticas alcancem todos os níveis da rede educacional, promovendo o engajamento de pais, professores e gestores em prol do sucesso estudantil."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
              <Megaphone className="h-64 w-64 text-indigo-600 group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>
    </PageTransition>
  );
}
