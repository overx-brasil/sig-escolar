import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { logAudit } from "@/lib/auditLog";
import { validateRequired, isValidEmail } from "@/lib/validators";
import { 
  AlertTriangle, Shield, Copy, MessageCircle, 
  History, Users, UserPlus, Search, Filter, ShieldCheck, 
  Sparkles, KeyRound, Lock, UserCircle } from "lucide-react";
import QueryStateHandler from "@/components/QueryStateHandler";
import { isMasterRole } from "@/lib/roleHelpers";
import { usePermissions } from "@/hooks/usePermissions";
import UserListTab from "@/components/usuarios/UserListTab";
import UserFormDialog from "@/components/usuarios/UserFormDialog";
import GlobalLoginLogs from "@/components/usuarios/GlobalLoginLogs";
import RolePermissionsManager from "@/components/usuarios/RolePermissionsManager";
import UserProfileView from "@/components/usuarios/UserProfileView";

import { PageTransition } from "@/components/ui/page-transition";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

export default function UserManagementPage() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const isSecretaria = isMasterRole(profile?.role);
  const isDiretor = profile?.role === "diretor";
  const { canCreate: canCreateUsers, canEdit: canEditUsers } = usePermissions();
  const canManageUsers = canCreateUsers("usuarios") || canEditUsers("usuarios");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [viewingUser, setViewingUser] = useState<any>(null);
  const [confirmAction, setConfirmAction] = useState<{ type: string; user: any } | null>(null);
  const [mainTab, setMainTab] = useState("usuarios");
  const [credentials, setCredentials] = useState<{ email: string; password: string; phone?: string; name?: string } | null>(null);
  const [resettingUserId, setResettingUserId] = useState<string | null>(null);
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", role: "professor", school_id: "", is_active: true, password: "" });

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-list"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      return data || [];
    },
  });

  const { data: profiles = [], isLoading: loadingUsers, isError: isErrorUsers, error: errorUsers, refetch: refetchUsers } = useQuery({
    queryKey: ["all-users", profile?.school_id],
    queryFn: async () => {
      let query = supabase.from("profiles").select("*, schools(name)").order("full_name");
      if (isDiretor && profile?.school_id) query = query.eq("school_id", profile.school_id);
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
    enabled: isSecretaria || isDiretor,
  });

  const filtered = profiles.filter((p: any) => {
    if (search && !p.full_name?.toLowerCase().includes(search.toLowerCase()) && !p.email?.toLowerCase().includes(search.toLowerCase())) return false;
    if (roleFilter !== "all" && p.role !== roleFilter) return false;
    if (statusFilter === "active" && !p.is_active) return false;
    if (statusFilter === "inactive" && p.is_active) return false;
    if (schoolFilter !== "all" && p.school_id !== schoolFilter) return false;
    return true;
  });

  const toggleStatus = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("profiles").update({ is_active }).eq("id", id);
      if (error) throw error;
      await logAudit({ action: is_active ? "REACTIVATE" : "DEACTIVATE", table_name: "profiles", record_id: id, module: "usuarios" });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["all-users"] }); toast.success("Governança atualizada!"); },
    onError: (e: any) => toast.error(e.message),
  });

  const resetForm = () => {
    setForm({ full_name: "", email: "", phone: "", role: "professor", school_id: isDiretor ? (profile?.school_id || "") : "", is_active: true, password: "" });
    setEditingUser(null);
  };

  const openEdit = (user: any) => {
    setForm({ full_name: user.full_name, email: user.email, phone: user.phone || "", role: user.role, school_id: user.school_id || "", is_active: user.is_active, password: "" });
    setEditingUser(user);
    setShowForm(true);
  };

  const saveUser = useMutation({
    mutationFn: async () => {
      if (!validateRequired({ full_name: form.full_name, email: form.email }, { full_name: "Nome", email: "E-mail" })) throw new Error("Parâmetros obrigatórios ausentes");
      if (!isValidEmail(form.email)) throw new Error("E-mail com sintaxe inválida");
      const schoolId = form.role === "secretaria_educacao" ? null : (form.school_id || null);

      if (form.role === "diretor" && schoolId) {
        let query = supabase.from("profiles").select("id, full_name").eq("school_id", schoolId).eq("role", "diretor").eq("is_active", true);
        if (editingUser) query = query.neq("id", editingUser.id);
        const { data: existing } = await query;
        if (existing && existing.length > 0) {
          throw new Error(`Conflito de Lotação: Esta unidade já possui um Diretor Ativo: ${existing[0].full_name}.`);
        }
      }

      if (editingUser) {
        const { error } = await supabase.from("profiles").update({ full_name: form.full_name, phone: form.phone || null, role: form.role, school_id: schoolId, is_active: form.is_active }).eq("id", editingUser.id);
        if (error) throw error;
        await logAudit({ action: "UPDATE", table_name: "profiles", record_id: editingUser.id, module: "usuarios", new_values: form });
      } else {
        const { data, error } = await supabase.functions.invoke("create-managed-user", { body: { full_name: form.full_name, email: form.email, phone: form.phone || null, role: form.role, school_id: schoolId, password: form.password || undefined } });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
        if (data?.tempPassword) setCredentials({ email: form.email, password: data.tempPassword, phone: form.phone, name: form.full_name });
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["all-users"] }); toast.success(editingUser ? "Configuração atualizada!" : "Identidade federada criada!"); setShowForm(false); resetForm(); },
    onError: (e: any) => toast.error(e.message),
  });

  const resetPassword = useMutation({
    mutationFn: async (user: any) => {
      setResettingUserId(user.id);
      const { data, error } = await supabase.functions.invoke("create-managed-user", { body: { action: "reset_password", user_id: user.id } });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return { ...data, phone: user.phone, name: user.full_name };
    },
    onSuccess: (data) => { setCredentials({ email: data.email, password: data.tempPassword, phone: data.phone, name: data.name }); toast.success("Protocolo de recuperação gerado!"); setResettingUserId(null); },
    onError: (e: any) => { toast.error(e.message); setResettingUserId(null); },
  });

  if (loadingUsers || isErrorUsers) {
    return <QueryStateHandler isLoading={loadingUsers} isError={isErrorUsers} error={errorUsers} onRetry={refetchUsers}>{null}</QueryStateHandler>;
  }

  return (
    <PageTransition>
      <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-12">
        {/* Dynamic Header Lucid Art */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
               <ShieldCheck className="h-6 w-6 text-primary" /> Centro de Governança
            </h1>
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-muted-foreground">
                Gestão de identidades, matriz de permissões e segurança federada
              </p>
              <Badge className="bg-primary/5 text-primary border-none rounded-full px-2 py-0 h-5 text-[10px] font-black uppercase tracking-widest shadow-inner">
                 {profiles.length} Operadores Ativos
              </Badge>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-2 px-4 py-2 bg-white/40 backdrop-blur-md rounded-2xl border border-primary/5 shadow-sm">
               <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
               <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none">Firewall de Autenticação Ativo</span>
            </div>
            {canManageUsers && (
              <Button onClick={() => { resetForm(); setShowForm(true); }} className="h-12 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium hover:shadow-xl active:scale-95 transition-all px-8 ml-2">
                <UserPlus className="h-4 w-4 mr-2" /> Vincular Usuário
              </Button>
            )}
          </div>
        </div>

        <Tabs value={mainTab} onValueChange={setMainTab} className="w-full space-y-8">
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[1.5rem] border border-primary/5 shadow-soft w-fit">
            <TabsList className="bg-transparent h-11 gap-1">
              <TabsTrigger value="usuarios" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <Users className="h-3.5 w-3.5 mr-2" /> Operadores
              </TabsTrigger>
              {isSecretaria && (
                <TabsTrigger value="logs" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                  <History className="h-3.5 w-3.5 mr-2" /> Auditoria
                </TabsTrigger>
              )}
              {isSecretaria && (
                <TabsTrigger value="cargos" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                  <Shield className="h-3.5 w-3.5 mr-2" /> Permissões
                </TabsTrigger>
              )}
            </TabsList>
          </div>

          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <TabsContent value="usuarios" className="mt-0 focus-visible:outline-none space-y-8">
               {/* Unified Filter Bar Lucid Art */}
               <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-white/50 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium">
                  <div className="lg:col-span-8 relative group">
                     <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/40 group-focus-within:text-primary transition-all" />
                     <Input 
                        placeholder="Pesquisar por nome, e-mail institucional ou cargo..." 
                        value={search} 
                        onChange={e => setSearch(e.target.value)}
                        className="h-14 pl-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-bold text-xs transition-all hover:bg-white" 
                     />
                  </div>
                  <div className="lg:col-span-4 flex gap-3">
                     <Button variant="ghost" className="flex-1 h-14 bg-white/60 border border-primary/5 rounded-2xl px-6 text-[10px] font-black uppercase tracking-widest hover:bg-white transition-all text-primary/60 flex gap-2">
                        <Filter className="h-4 w-4" /> Filtros
                     </Button>
                     <Button variant="ghost" className="h-14 w-14 bg-white/60 border border-primary/5 rounded-2xl px-0 hover:bg-white transition-all text-primary/60">
                        <Sparkles className="h-5 w-5" />
                     </Button>
                  </div>
               </div>

              <UserListTab
                profiles={profiles} filtered={filtered}
                search={search} setSearch={setSearch}
                roleFilter={roleFilter} setRoleFilter={setRoleFilter}
                statusFilter={statusFilter} setStatusFilter={setStatusFilter}
                schoolFilter={schoolFilter} setSchoolFilter={setSchoolFilter}
                schools={schools} isSecretaria={isSecretaria}
                canManageUsers={canManageUsers} resettingUserId={resettingUserId}
                onNewUser={() => { resetForm(); setShowForm(true); }}
                onViewUser={setViewingUser}
                onEditUser={openEdit}
                onResetPassword={(user) => resetPassword.mutate(user)}
                onToggleStatus={(user) => setConfirmAction({ type: user.is_active ? "deactivate" : "reactivate", user })}
              />
            </TabsContent>

            {isSecretaria && (
              <TabsContent value="logs" className="mt-0 focus-visible:outline-none">
                <GlobalLoginLogs />
              </TabsContent>
            )}

            {isSecretaria && (
              <TabsContent value="cargos" className="mt-0 focus-visible:outline-none">
                <RolePermissionsManager />
              </TabsContent>
            )}
          </div>
        </Tabs>

        {/* Institutional Insight Lucid Art */}
        <div className="p-10 rounded-[3rem] bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent border border-primary/10 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden group shadow-inner mt-12">
           <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform">
              <KeyRound className="h-10 w-10 animate-sparkle" />
           </div>
           <div className="space-y-1 relative z-10 text-center md:text-left">
              <h3 className="text-xl font-black text-foreground tracking-tighter uppercase leading-none mb-2">Protocolo de Segurança Federada</h3>
              <p className="text-sm text-muted-foreground font-medium max-w-4xl leading-relaxed italic">
                 A integridade dos acessos é vital para a conformidade com a <strong>LGPD</strong>. Este Centro de Governança permite o controle granular de privilégios, a revogação instantânea de credenciais e a auditoria completa de cada transação realizada. A segurança da informação é o alicerce da confiança na gestão pública educacional.
              </p>
           </div>
           <Sparkles className="absolute -right-12 -top-12 h-64 w-64 text-primary/5 group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Dialogs Modernized contextually inside page as secondary components if they were simple, but they are external components. */}
        <UserFormDialog
          open={showForm}
          onOpenChange={(open) => { if (!open) { setShowForm(false); resetForm(); } }}
          form={form} setForm={setForm}
          editingUser={editingUser} schools={schools}
          saving={saveUser.isPending}
          onSave={() => saveUser.mutate()}
          onCancel={() => { setShowForm(false); resetForm(); }}
        />

        <Dialog open={!!viewingUser} onOpenChange={(open) => { if (!open) setViewingUser(null); }}>
          <DialogContent className="max-w-4xl p-0 overflow-hidden border-none bg-white rounded-[2.5rem] shadow-premium max-h-[90vh] flex flex-col">
            <div className="p-8 bg-primary/5 border-b border-primary/10 flex items-center justify-between shrink-0">
               <div className="flex items-center gap-6">
                  <div className="w-16 h-16 rounded-[1.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/20">
                     <UserCircle className="h-8 w-8" />
                  </div>
                  <div>
                     <DialogTitle className="text-2xl font-black tracking-tighter text-indigo-950 uppercase">Perfil do Operador</DialogTitle>
                     <p className="text-[10px] text-indigo-600/60 font-black uppercase tracking-widest mt-1">Identidade Federada & Auditoria</p>
                  </div>
               </div>
               <div className="flex bg-white/80 p-1.5 rounded-2xl border border-indigo-100 shadow-sm h-12 items-center px-4">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 mr-2" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Conexão Segura</span>
               </div>
            </div>
            <div className="flex-1 overflow-y-auto p-8 scrollbar-hide">
               {viewingUser && <UserProfileView user={viewingUser} schools={schools} onClose={() => setViewingUser(null)} isAdmin={isSecretaria || isDiretor} currentUserId={profile?.id || ""} />}
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={!!confirmAction} onOpenChange={(open) => { if (!open) setConfirmAction(null); }}>
          <DialogContent className="p-0 overflow-hidden border-none bg-white rounded-[2.5rem] shadow-premium max-w-md translate-y-0 duration-500">
            <div className={cn("p-8 border-b flex items-center gap-6", confirmAction?.type === "deactivate" ? "bg-rose-500/5 border-rose-500/10" : "bg-emerald-500/5 border-emerald-500/10")}>
               <div className={cn("w-16 h-16 rounded-[1.5rem] flex items-center justify-center text-white shadow-lg", confirmAction?.type === "deactivate" ? "bg-rose-500 shadow-rose-500/20" : "bg-emerald-500 shadow-emerald-500/20")}>
                  {confirmAction?.type === "deactivate" ? <AlertTriangle className="h-8 w-8" /> : <ShieldCheck className="h-8 w-8" />}
               </div>
               <div>
                  <DialogTitle className={cn("text-xl font-black tracking-tighter uppercase", confirmAction?.type === "deactivate" ? "text-rose-600" : "text-emerald-600")}>
                     {confirmAction?.type === "deactivate" ? "Revogar Acesso" : "Restaurar Acesso"}
                  </DialogTitle>
                  <p className={cn("text-[10px] font-black uppercase tracking-widest mt-1 opacity-60")}>Confirmação de Governança</p>
               </div>
            </div>
            <div className="p-8">
               <p className="text-sm text-foreground/80 font-bold leading-relaxed italic">
                  {confirmAction?.type === "deactivate"
                    ? `O acesso de ${confirmAction?.user?.full_name} será IMEDIATAMENTE revogado. Todas as sessões autenticadas serão encerradas pelo Firewall do sistema.`
                    : `Deseja restaurar as permissões e autorizar o reingresso do colaborador ${confirmAction?.user?.full_name} ao sistema?`}
               </p>
            </div>
            <div className="p-8 bg-muted/5 flex gap-4">
               <Button variant="ghost" className="flex-1 h-14 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-white" onClick={() => setConfirmAction(null)}>Desistir</Button>
               <Button 
                  className={cn("flex-[2] h-14 rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium transition-all", 
                    confirmAction?.type === "deactivate" ? "bg-rose-500 hover:bg-rose-600" : "bg-emerald-600 hover:bg-emerald-700")}
                  onClick={() => {
                    if (confirmAction) { toggleStatus.mutate({ id: confirmAction.user.id, is_active: confirmAction.type === "reactivate" }); setConfirmAction(null); }
                  }}>
                  Confirmar Protocolo
               </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Credentials Security Protocol Lucid Art */}
        <Dialog open={!!credentials} onOpenChange={(open) => { if (!open) setCredentials(null); }}>
          <DialogContent className="p-0 overflow-hidden border-none bg-white rounded-[3rem] shadow-premium max-w-md translate-y-0 duration-500">
            <div className="p-8 bg-emerald-500/5 border-b border-emerald-500/10 flex items-center gap-6">
               <div className="w-16 h-16 rounded-[1.5rem] bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                  <KeyRound className="h-8 w-8" />
               </div>
               <div>
                  <DialogTitle className="text-2xl font-black tracking-tighter text-emerald-600 uppercase">Credenciais Seguras</DialogTitle>
                  <p className="text-[10px] text-emerald-600/60 font-black uppercase tracking-widest mt-1">Protocolo de Admissão Digital</p>
               </div>
            </div>
            
            <div className="p-10 space-y-8">
               <div className="bg-slate-50 rounded-[2rem] p-8 border border-primary/5 shadow-inner space-y-6">
                  <div className="space-y-1">
                     <p className="text-[9px] font-black uppercase tracking-[0.2em] text-primary/40 px-1">Identificador de Acesso</p>
                     <div className="font-mono text-sm font-black text-foreground bg-white p-4 rounded-2xl border border-primary/5 shadow-sm overflow-x-auto whitespace-nowrap scrollbar-hide">{credentials?.email}</div>
                  </div>
                  <div className="space-y-1">
                     <p className="text-[9px] font-black uppercase tracking-[0.2em] text-primary/40 px-1">Chave Temporária (Token)</p>
                     <div className="font-mono text-xl font-black text-primary bg-primary/5 p-4 rounded-2xl border border-primary/20 tracking-[0.3em] uppercase text-center shadow-sm select-all">{credentials?.password}</div>
                  </div>
               </div>

               <div className="p-6 rounded-3xl bg-amber-500/5 border border-amber-500/10 flex gap-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center text-white shrink-0">
                     <Lock className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                     <p className="text-[10px] font-black text-amber-900 uppercase">Segurança de Primeiro Acesso</p>
                     <p className="text-[10px] text-amber-800/60 font-bold leading-relaxed italic">Esta credencial expira IMEDIATAMENTE após o login. O usuário será forçado a definir uma senha definitiva.</p>
                  </div>
               </div>
            </div>

            <div className="p-8 pb-4 bg-muted/5 flex gap-4">
               <Button 
                 variant="ghost" 
                 className="flex-1 h-14 rounded-2xl font-black text-[10px] uppercase tracking-widest border border-slate-200 hover:bg-white" 
                 onClick={() => { if (credentials) { navigator.clipboard.writeText(`Identificador: ${credentials.email}\nSenha: ${credentials.password}`); toast.success("Copiado com sucesso!"); } }}
               >
                  <Copy className="h-4 w-4 mr-2" /> Copiar
               </Button>
               <Button 
                 className="flex-[2] h-14 rounded-2xl font-black text-[10px] uppercase tracking-widest bg-emerald-600 hover:bg-emerald-700 text-white shadow-premium" 
                 onClick={() => {
                   if (credentials) {
                     const phone = credentials.phone?.replace(/\D/g, "") || "";
                     const text = encodeURIComponent(`PROTOCOLO SIGESCOLAR 🔑\n\nOlá ${credentials.name || ""}!\nSuas credenciais de acesso foram geradas:\n\n📧 E-mail: ${credentials.email}\n🔑 Senha: ${credentials.password}\n\n⚠️ Troca obrigatória no primeiro acesso.`);
                     window.open(phone ? `https://wa.me/55${phone}?text=${text}` : `https://wa.me/?text=${text}`, "_blank");
                   }
                 }}
               >
                  <MessageCircle className="h-4 w-4 mr-2" /> Enviar WhatsApp
               </Button>
            </div>
            <div className="p-8 pt-0 bg-muted/5 text-center">
               <Button variant="link" onClick={() => setCredentials(null)} className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40 hover:text-primary transition-colors">Encerrar Protocolo de Segurança</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageTransition>
  );
}
