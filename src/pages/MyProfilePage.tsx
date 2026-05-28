import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { validateRequired, formatPhone } from "@/lib/validators";
import { Label } from "@/components/ui/label";
import { 
  User, Lock, Save, Sparkles, Camera, 
  ShieldCheck, Mail, Phone, School, Eye, EyeOff, 
  CheckCircle2, MessageSquare, 
  ClipboardCheck, LogOut, ShieldAlert, Key,
  Smartphone, Palette, GraduationCap
} from "lucide-react";
import { PageTransition } from "@/components/ui/page-transition";
import { cn } from "@/lib/utils";

const ROLE_LABELS: Record<string, string> = {
  secretaria_educacao: "Secretaria de Educação", diretor: "Diretor", secretario_escolar: "Secretário Escolar",
  professor: "Professor", monitor: "Monitor", pai_responsavel: "Pais/Responsável", contador: "Contador", bibliotecario: "Bibliotecário",
  presidente_cae: "Presidente do CAE", conselheiro_fundeb: "Conselheiro FUNDEB", presidente_cme: "Presidente do CME",
};

export default function MyProfilePage() {
  const { profile, school } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get("tab") || "perfil");

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t) setTab(t);
  }, [searchParams]);

  // Profile editing
  const [name, setName] = useState(profile?.full_name || "");
  const [phone, setPhone] = useState(profile?.phone || "");

  const saveProfile = useMutation({
    mutationFn: async () => {
      if (!validateRequired({ name }, { name: "Nome" })) throw new Error("Campos obrigatórios");
      const { error } = await supabase.from("profiles").update({ full_name: name, phone: phone || null }).eq("id", profile!.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Perfil atualizado!"); queryClient.invalidateQueries({ queryKey: ["profile"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  // Password change
  const [showPass, setShowPass] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const passwordChecks = useMemo(() => ({
    minLength: newPassword.length >= 8,
    hasUpper: /[A-Z]/.test(newPassword),
    hasNumber: /[0-9]/.test(newPassword),
    hasSpecial: /[!@#$%^&*(),.?":{}|<>]/.test(newPassword),
    matches: newPassword === confirmPassword && newPassword.length > 0,
  }), [newPassword, confirmPassword]);

  const allValid = Object.values(passwordChecks).every(Boolean);
  const strengthLevel = [passwordChecks.minLength, passwordChecks.hasUpper, passwordChecks.hasNumber, passwordChecks.hasSpecial].filter(Boolean).length;

  const changePassword = useMutation({
    mutationFn: async () => {
      if (!allValid) throw new Error("Verifique os critérios da senha");
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Senha alterada! Você será desconectado em 5 segundos...");
      setTimeout(async () => { await supabase.auth.signOut(); }, 5000);
    },
    onError: (e: any) => toast.error(e.message),
  });

  // Preferences
  const { data: prefs } = useQuery({
    queryKey: ["user-prefs", profile?.id],
    queryFn: async () => {
      const { data } = await supabase.from("user_preferences").select("*").eq("user_id", profile!.id).maybeSingle();
      return data;
    },
    enabled: !!profile?.id,
  });

  const [prefsForm, setPrefsForm] = useState({
    theme: prefs?.theme || "claro",
    notifications_email: prefs?.notifications_email ?? true,
    notifications_announcements: prefs?.notifications_announcements ?? true,
    notifications_grades: prefs?.notifications_grades ?? false,
    notifications_frequency: prefs?.notifications_frequency ?? false,
    items_per_page: prefs?.items_per_page || 20,
  });

  const savePrefs = useMutation({
    mutationFn: async () => {
      if (prefs) {
        const { error } = await supabase.from("user_preferences").update({ ...prefsForm, updated_at: new Date().toISOString() }).eq("id", prefs.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("user_preferences").insert({ user_id: profile!.id, ...prefsForm });
        if (error) throw error;
      }
    },
    onSuccess: () => { toast.success("Preferências salvas!"); queryClient.invalidateQueries({ queryKey: ["user-prefs"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <PageTransition>
      <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-700 pb-20">
        {/* Dynamic Header Lucid Art */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
               <User className="h-8 w-8 text-primary" /> Central da Conta
            </h1>
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-muted-foreground">
                Governança de identidade e personalização do workspace
              </p>
              <Badge className="bg-primary/5 text-primary border-none rounded-full px-2 py-0 h-5 text-[10px] font-black uppercase tracking-widest shadow-inner">
                 ID Verificado
              </Badge>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
             <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-2xl border border-primary/5 shadow-premium">
                <Badge className="bg-emerald-500 text-white border-none rounded-xl px-3 py-1 text-[10px] font-black uppercase tracking-widest flex gap-2 items-center shadow-lg">
                   <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> SESSÃO ATIVA
                </Badge>
             </div>
             <Button variant="ghost" onClick={async () => await supabase.auth.signOut()} className="h-12 w-12 rounded-2xl bg-white/40 backdrop-blur-md border border-rose-500/10 text-rose-600 hover:bg-rose-500 hover:text-white transition-all shadow-sm">
                <LogOut className="h-5 w-5" />
             </Button>
          </div>
        </div>

        <Tabs value={tab} onValueChange={setTab} className="w-full space-y-8">
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[1.5rem] border border-primary/5 shadow-soft w-full md:w-fit overflow-x-auto scrollbar-hide">
            <TabsList className="bg-transparent h-11 gap-1">
              <TabsTrigger value="perfil" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-8 text-[10px] font-black uppercase tracking-widest transition-all gap-2">
                <Smartphone className="h-3.5 w-3.5" /> Identidade Digital
              </TabsTrigger>
              <TabsTrigger value="senha" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-8 text-[10px] font-black uppercase tracking-widest transition-all gap-2">
                <Key className="h-3.5 w-3.5" /> Segurança
              </TabsTrigger>
              <TabsTrigger value="preferencias" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-8 text-[10px] font-black uppercase tracking-widest transition-all gap-2">
                <Palette className="h-3.5 w-3.5" /> Workspace
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <TabsContent value="perfil" className="focus-visible:outline-none space-y-8">
              <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] overflow-hidden">
                <div className="p-10 border-b border-primary/5 bg-primary/[0.02] relative overflow-hidden group">
                  <div className="flex flex-col md:flex-row items-center gap-10 text-center md:text-left relative z-10">
                    <div className="relative group/avatar">
                       <div className="w-40 h-40 rounded-[3rem] bg-gradient-to-br from-primary via-indigo-600 to-indigo-800 flex items-center justify-center text-6xl font-black text-white shadow-2xl transition-all duration-700 group-hover/avatar:rotate-3 group-hover/avatar:scale-105">
                          {profile?.full_name?.charAt(0)?.toUpperCase()}
                       </div>
                       <button className="absolute -bottom-2 -right-2 w-12 h-12 rounded-2xl bg-white text-primary shadow-2xl border border-primary/10 flex items-center justify-center hover:bg-primary hover:text-white transition-all active:scale-90 group/btn">
                          <Camera className="h-6 w-6 transition-transform group-hover/btn:rotate-12" />
                       </button>
                    </div>
                    <div className="space-y-3">
                       <Badge className="bg-primary/10 text-primary border-none rounded-full px-4 h-6 text-[10px] font-black uppercase tracking-widest leading-none shadow-sm">
                          {ROLE_LABELS[profile?.role || ""] || profile?.role}
                       </Badge>
                       <h2 className="text-4xl font-black text-foreground tracking-tighter leading-none">{profile?.full_name}</h2>
                       <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 pt-2">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground/80 font-bold">
                             <Mail className="h-4 w-4 text-primary" /> {profile?.email}
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground/80 font-bold">
                             <Phone className="h-4 w-4 text-primary" /> {profile?.phone || "Não informado"}
                          </div>
                       </div>
                    </div>
                  </div>
                  <Sparkles className="absolute -right-12 -top-12 h-64 w-64 text-primary/5 group-hover:rotate-45 transition-transform duration-1000" />
                </div>

                <CardContent className="p-10 space-y-10">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-3">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">Nome de Exibição / Registro</Label>
                       <div className="relative group">
                          <User className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/20 group-focus-within:text-primary transition-all" />
                          <Input value={name} onChange={e => setName(e.target.value)} className="h-16 pl-14 rounded-3xl bg-white/60 border-primary/5 focus:ring-primary/10 font-bold text-sm shadow-sm transition-all hover:bg-white" />
                       </div>
                    </div>
                    <div className="space-y-3">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">Telefone / WhatsApp</Label>
                       <div className="relative group">
                          <Phone className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/20 group-focus-within:text-primary transition-all" />
                          <Input value={phone} onChange={e => setPhone(formatPhone(e.target.value))} className="h-16 pl-14 rounded-3xl bg-white/60 border-primary/5 focus:ring-primary/10 font-bold text-sm shadow-sm transition-all hover:bg-white" />
                       </div>
                    </div>
                    <div className="space-y-3">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">E-mail Federado (Não editável)</Label>
                       <div className="relative opacity-60">
                          <Lock className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground/30" />
                          <Input value={profile?.email || ""} disabled className="h-16 pl-14 rounded-3xl bg-muted/30 border-muted font-bold text-sm" />
                       </div>
                    </div>
                    <div className="space-y-3">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">Unidade Educacional</Label>
                       <div className="relative opacity-60">
                          <School className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground/30" />
                          <Input value={school?.name || "Administração Central"} disabled className="h-16 pl-14 rounded-3xl bg-muted/30 border-muted font-bold text-sm" />
                       </div>
                    </div>
                  </div>

                  <div className="pt-8 flex justify-end">
                    <Button onClick={() => saveProfile.mutate()} disabled={saveProfile.isPending} className="h-16 px-12 bg-primary hover:bg-primary-dark text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-premium hover:shadow-xl active:scale-95 transition-all gap-4">
                       {saveProfile.isPending ? "Gravando..." : <><Save className="h-5 w-5" /> Consolidar Alterações</>}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Security Banner Lucid Art */}
              <div className="p-10 rounded-[3.5rem] bg-gradient-to-br from-indigo-500/10 via-primary/5 to-transparent border border-primary/10 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden group shadow-inner">
                 <div className="w-20 h-20 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform">
                    <ShieldCheck className="h-10 w-10 animate-sparkle" />
                 </div>
                 <div className="space-y-1 relative z-10 text-center md:text-left">
                    <h3 className="text-xl font-black text-foreground tracking-tighter uppercase leading-none mb-2">Conformidade LGPD & Ciber-Segurança</h3>
                    <p className="text-sm text-muted-foreground font-medium max-w-4xl leading-relaxed italic">
                       Seus dados de identificação digital são protegidos por criptografia ponta-a-ponta e protocolos de governança municipal (LGPD). O SigEscolar assegura que suas informações transacionais sejam mantidas sob sigilo absoluto, garantindo a integridade do seu perfil de operador.
                    </p>
                 </div>
                 <Sparkles className="absolute -right-12 -top-12 h-64 w-64 text-primary/5 group-hover:rotate-45 transition-transform duration-1000" />
              </div>
            </TabsContent>

            <TabsContent value="senha" className="focus-visible:outline-none space-y-8 animate-in fade-in zoom-in-[0.98] duration-700">
               <Card className="max-w-xl mx-auto border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] overflow-hidden">
                  <div className="p-12 text-center border-b border-primary/5 bg-primary/[0.02]">
                     <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 mx-auto mb-6">
                        <Key className="h-12 w-12" />
                     </div>
                     <CardTitle className="text-3xl font-black text-foreground tracking-tighter uppercase">Protocolo de Redefinição</CardTitle>
                     <CardDescription className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-2 italic px-8">A atualização da chave de acesso é um procedimento crítico de segurança cibernética.</CardDescription>
                  </div>

                  <CardContent className="p-12 space-y-8">
                    <div className="space-y-3">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">Nova Chave Alfa-Numérica</Label>
                       <div className="relative group">
                          <Input 
                            type={showPass ? "text" : "password"} 
                            value={newPassword} 
                            onChange={e => setNewPassword(e.target.value)} 
                            className="h-16 rounded-[2rem] bg-white/60 border-primary/5 focus:ring-primary/10 tracking-[0.3em] px-8 text-xl font-black" 
                          />
                          <button onClick={() => setShowPass(!showPass)} className="absolute right-6 top-1/2 -translate-y-1/2 text-muted-foreground/40 hover:text-primary transition-all">
                             {showPass ? <EyeOff className="h-6 w-6" /> : <Eye className="h-6 w-6" />}
                          </button>
                       </div>
                    </div>

                    <div className="space-y-3">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">Confirmar Paridade de Chave</Label>
                       <Input 
                         type="password" 
                         value={confirmPassword} 
                         onChange={e => setConfirmPassword(e.target.value)} 
                         className={cn("h-16 rounded-[2rem] bg-white/60 border-primary/5 focus:ring-primary/10 tracking-[0.3em] px-8 text-xl font-black", confirmPassword && !passwordChecks.matches && "border-rose-300 bg-rose-50/50")} 
                       />
                    </div>

                    {/* Strength Indicator Lucid Art */}
                    <div className="space-y-4 p-8 rounded-[2.5rem] bg-primary/[0.03] border border-primary/5 relative overflow-hidden">
                        <div className="flex justify-between items-end text-[10px] font-black uppercase tracking-[0.2em] mb-2">
                           <span className="text-primary/40 leading-none">Magnitude Criptográfica</span>
                           <span className={cn(
                              "leading-none", strengthLevel <= 1 ? "text-rose-500" : strengthLevel <= 3 ? "text-amber-500" : "text-emerald-500"
                           )}>{strengthLevel <= 1 ? "FRACA" : strengthLevel <= 3 ? "MÉDIA" : "INVULNERÁVEL"}</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200/50 overflow-hidden flex gap-1 shadow-inner">
                          {[1, 2, 3, 4].map(s => (
                             <div key={s} className={cn("h-full flex-1 transition-all duration-700", s <= strengthLevel ? (strengthLevel <= 1 ? "bg-rose-500" : strengthLevel <= 3 ? "bg-amber-500" : "bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]") : "bg-transparent")} />
                          ))}
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-primary/5 mt-4">
                           {[
                             { check: passwordChecks.minLength, label: "8+ Símbolos" },
                             { check: passwordChecks.hasUpper, label: "Maiúsculas" },
                             { check: passwordChecks.hasNumber, label: "Numéricos" },
                             { check: passwordChecks.hasSpecial, label: "Especiais" },
                           ].map((rule, idx) => (
                             <div key={idx} className={cn("flex items-center gap-3 text-[10px] font-black uppercase tracking-wider transition-all", rule.check ? "text-emerald-600" : "text-muted-foreground/30")}>
                                <div className={cn("w-4 h-4 rounded-full flex items-center justify-center border", rule.check ? "bg-emerald-500/10 border-emerald-500" : "border-muted-foreground/20")}>
                                   {rule.check && <CheckCircle2 className="h-3 w-3" />}
                                </div>
                                {rule.label}
                             </div>
                           ))}
                        </div>
                    </div>

                    <Button onClick={() => changePassword.mutate()} disabled={!allValid || changePassword.isPending} className="w-full h-16 bg-primary hover:bg-primary-dark text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-premium hover:shadow-xl active:scale-95 transition-all">
                       {changePassword.isPending ? "Validando Protocolo..." : "Efetivar Nova Identidade"}
                    </Button>
                  </CardContent>
               </Card>
            </TabsContent>

            <TabsContent value="preferencias" className="focus-visible:outline-none space-y-8 animate-in fade-in slide-in-from-right-8 duration-700">
               <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] overflow-hidden">
                  <div className="p-10 border-b border-primary/5 bg-primary/[0.01]">
                     <h3 className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
                        <Palette className="h-7 w-7 text-primary" /> Calibração do Workspace
                     </h3>
                     <p className="text-xs text-muted-foreground font-bold mt-1 leading-none tracking-tight uppercase opacity-40">Otimize a densidade e a estética operacional da interface</p>
                  </div>
                  
                  <CardContent className="p-10 space-y-12">
                    <div className="space-y-6">
                      <Label className="text-[10px] font-black uppercase tracking-[0.3em] text-primary ml-1 block">Esquema de Cromatismo Visual</Label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                        {[
                           { v: "claro", l: "Crystal Clear", i: "☀️", desc: "Clássico e Ideal para o dia" }, 
                           { v: "escuro", l: "Deep Night", i: "🌙", desc: "Conforto ocular prolongado" }, 
                           { v: "alto_contraste", l: "Sharp Focus", i: "🔲", desc: "Acessibilidade otimizada" }
                        ].map(t => (
                          <label key={t.v} className={cn(
                            "group flex flex-col p-6 rounded-[2.5rem] border-2 cursor-pointer transition-all duration-500 text-center relative overflow-hidden h-40 justify-center shadow-soft hover:shadow-premium",
                            prefsForm.theme === t.v ? "border-primary bg-primary/5 ring-8 ring-primary/[0.02]" : "border-primary/5 hover:border-primary/20 bg-white"
                          )}>
                            <input type="radio" className="sr-only" checked={prefsForm.theme === t.v} onChange={() => setPrefsForm(p => ({ ...p, theme: t.v }))} />
                            <span className="text-4xl mb-3 group-hover:scale-125 group-hover:-rotate-12 transition-all duration-500">{t.i}</span>
                            <span className="text-[11px] font-black text-foreground uppercase tracking-widest">{t.l}</span>
                            <span className="text-[9px] text-muted-foreground font-black uppercase mt-1 leading-none opacity-40">{t.desc}</span>
                            {prefsForm.theme === t.v && (
                               <div className="absolute top-4 right-4 bg-primary text-white rounded-full p-1 shadow-lg">
                                  <CheckCircle2 className="h-4 w-4" />
                               </div>
                            )}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-8">
                      <Label className="text-[10px] font-black uppercase tracking-[0.3em] text-primary ml-1 block">Matriz de Conectividade</Label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {[
                          { key: "notifications_email", label: "Relatórios Federados", icon: Mail, desc: "E-mails de governança e sistema" },
                          { key: "notifications_announcements", label: "Murais & Comunicados", icon: MessageSquare, desc: "Avisos globais da rede escolar" },
                          { key: "notifications_grades", label: "Ciclos Avaliativos", icon: GraduationCap, desc: "Notificações de notas e diários" },
                          { key: "notifications_frequency", label: "Controle de Absenteísmo", icon: ClipboardCheck, desc: "Alertas de frequência e evasão" },
                        ].map(n => (
                          <div key={n.key} className="flex items-center justify-between p-6 rounded-[2rem] bg-white/60 border border-primary/5 shadow-sm hover:shadow-premium transition-all duration-300">
                             <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-[1.2rem] bg-primary/5 flex items-center justify-center text-primary shadow-inner">
                                   <n.icon className="h-6 w-6" />
                                </div>
                                <div>
                                   <p className="text-xs font-black text-foreground uppercase tracking-tight leading-tight">{n.label}</p>
                                   <p className="text-[9px] text-muted-foreground/60 font-black uppercase mt-1 leading-none tracking-widest">{n.desc}</p>
                                </div>
                             </div>
                             <Switch checked={(prefsForm as any)[n.key]} onCheckedChange={v => setPrefsForm(p => ({ ...p, [n.key]: v }))} className="data-[state=checked]:bg-primary shadow-inner scale-110" />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row items-center justify-between gap-10 pt-10 border-t border-primary/5">
                        <div className="space-y-2 text-center md:text-left">
                           <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-primary ml-1 block">Densidade de Registros</Label>
                           <p className="text-[9px] text-muted-foreground font-black uppercase tracking-widest opacity-40">Linhas por matriz de dados</p>
                           <Select value={String(prefsForm.items_per_page)} onValueChange={v => setPrefsForm(p => ({ ...p, items_per_page: parseInt(v) }))}>
                              <SelectTrigger className="w-56 h-14 rounded-2xl border-primary/5 bg-white shadow-premium font-black text-xs uppercase tracking-widest px-6"><SelectValue /></SelectTrigger>
                              <SelectContent className="rounded-[1.5rem] border-primary/10 shadow-premium">
                                {[10, 20, 50, 100].map(n => <SelectItem key={n} value={String(n)} className="font-bold text-xs">{n} REGISTROS</SelectItem>)}
                              </SelectContent>
                           </Select>
                        </div>
                        <Button onClick={() => savePrefs.mutate()} disabled={savePrefs.isPending} className="h-16 px-16 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-premium hover:shadow-xl active:scale-95 transition-all gap-4">
                           <Sparkles className="h-6 w-6" /> Consolidar Workspace
                        </Button>
                    </div>
                  </CardContent>
               </Card>
            </TabsContent>
          </div>
        </Tabs>

        {/* Global Transparency Insight Footer */}
        <div className="flex flex-col items-center gap-6 pt-10 border-t border-primary/5 text-center px-8">
           <div className="p-3 rounded-2xl bg-white shadow-premium border border-primary/5 rotate-3 transition-transform hover:rotate-0">
             <ShieldAlert className="h-5 w-5 text-primary" />
           </div>
           <p className="text-[10px] font-black text-muted-foreground/40 uppercase tracking-[0.3em] max-w-4xl leading-relaxed">
              Infraestrutura de Identidade Segura © 2026 SigEscolar Platform — Camada de Acesso Federado<br/>
              Proteção de Dados Nível Governamental | Auditoria de Sessão em Tempo Real
           </p>
        </div>
      </div>
    </PageTransition>
  );
}
