import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Users, Settings, UserCircle, Bell, Database, 
  Lock, Zap, ClipboardCheck, Sparkles, 
  HelpCircle, ShieldCheck, Building2
} from "lucide-react";
import ProfileTab from "@/components/configuracoes/ProfileTab";
import EvaluationConfigTab from "@/components/configuracoes/EvaluationConfigTab";
import AlertConfigTab from "@/components/configuracoes/AlertConfigTab";
import EducacensoTab from "@/components/configuracoes/EducacensoTab";
import LgpdTicketsTab from "@/components/configuracoes/LgpdTicketsTab";

import IntegrationsTab from "@/components/configuracoes/IntegrationsTab";
import SystemSettingsTab from "@/components/configuracoes/SystemSettingsTab";
import { PageTransition } from "@/components/ui/page-transition";
import { cn } from "@/lib/utils";

const roleLabel = (role: string) => {
  const labels: Record<string, string> = {
    secretaria_educacao: "Secretaria de Educação", diretor: "Diretor",
    secretario_escolar: "Secretário Escolar", professor: "Professor", pais: "Pais/Responsável",
  };
  return labels[role] || role;
};

export default function ConfiguracoesPage() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === "secretaria_educacao";

  const { data: settings = [] } = useQuery({
    queryKey: ["system-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("system_settings").select("*").order("category");
      if (error) throw error;
      return data;
    },
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ["all-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*, schools(name)").order("full_name");
      if (error) throw error;
      return data;
    },
    enabled: isAdmin,
  });

  return (
    <PageTransition>
      <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-12">
        {/* Superior Header Lucid Art */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-2">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
               <Settings className="h-6 w-6 text-primary" /> Painel de Paramatetrização
            </h1>
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-muted-foreground">
                Gestão de regras de negócio, integrações e segurança da rede municipal
              </p>
              <Badge className="bg-primary/5 text-primary border-none rounded-full px-2 py-0 h-5 text-[10px] font-black uppercase tracking-widest shadow-inner">
                 Governança Central
              </Badge>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
             <div className="hidden lg:flex items-center gap-2 px-4 py-2 bg-white/40 backdrop-blur-md rounded-2xl border border-primary/5 shadow-premium">
                <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none">Ambiente de Configuração Seguro</span>
             </div>
             <button className="h-12 w-12 flex items-center justify-center bg-white/40 backdrop-blur-md border border-primary/5 rounded-2xl text-primary/40 hover:text-primary transition-all shadow-premium hover:shadow-xl active:scale-95">
                <HelpCircle className="h-6 w-6" />
             </button>
          </div>
        </div>

        <Tabs defaultValue="profile" className="w-full space-y-8">
          <div className="overflow-x-auto pb-4 scrollbar-hide flex bg-white/40 backdrop-blur-md p-1.5 rounded-[1.5rem] border border-primary/5 shadow-soft w-full md:w-fit">
            <TabsList className="bg-transparent h-11 gap-1">
              <TabsTrigger value="profile" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <UserCircle className="h-3.5 w-3.5 mr-2" /> Meu Perfil
              </TabsTrigger>
              {isAdmin && (
                <>
                  <TabsTrigger value="users" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                    <Users className="h-3.5 w-3.5 mr-2" /> Usuários
                  </TabsTrigger>
                  <TabsTrigger value="evaluation" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                    <ClipboardCheck className="h-3.5 w-3.5 mr-2" /> Avaliação
                  </TabsTrigger>
                  <TabsTrigger value="alerts" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                    <Bell className="h-3.5 w-3.5 mr-2" /> Alertas
                  </TabsTrigger>
                  <TabsTrigger value="educacenso" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all text-emerald-600">
                    <Database className="h-3.5 w-3.5 mr-2" /> Educacenso
                  </TabsTrigger>
                  <TabsTrigger value="lgpd" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                    <Lock className="h-3.5 w-3.5 mr-2" /> Transparência
                  </TabsTrigger>
                  <TabsTrigger value="system" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                    <Zap className="h-3.5 w-3.5 mr-2" /> Integrações
                  </TabsTrigger>
                </>
              )}
            </TabsList>
          </div>

          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <TabsContent value="profile" className="mt-0 focus-visible:outline-none space-y-8">
               <ProfileTab profile={profile} />
            </TabsContent>

            {isAdmin && (
              <TabsContent value="users" className="mt-0 focus-visible:outline-none space-y-8">
                <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
                  <div className="p-8 border-b border-primary/5 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-primary/[0.02]">
                    <div className="flex items-center gap-4">
                       <div className="w-12 h-12 rounded-[1.2rem] bg-primary flex items-center justify-center text-white shadow-lg">
                          <Users className="h-6 w-6" />
                       </div>
                       <div>
                          <CardTitle className="text-xl font-black tracking-tighter text-indigo-950 uppercase flex items-center gap-2">
                             Lista de Usuários
                          </CardTitle>
                          <CardDescription className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] mt-1">Quem tem acesso ao sistema?</CardDescription>
                       </div>
                    </div>
                    <Badge className="bg-primary/5 text-primary border-none rounded-full h-8 px-4 text-[10px] font-black uppercase tracking-widest">
                       {profiles.length} PESSOAS CADASTRADAS
                    </Badge>
                  </div>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto scrollbar-hide">
                      <table className="w-full text-[11px] font-black border-collapse">
                        <thead>
                          <tr className="bg-primary/[0.01] border-b border-primary/5">
                            <th className="text-left p-6 text-muted-foreground uppercase tracking-widest">Usuário</th>
                            <th className="text-left p-6 text-muted-foreground uppercase tracking-widest">Perfil de Acesso</th>
                            <th className="text-left p-6 text-muted-foreground uppercase tracking-widest">Unidade Vinculada</th>
                            <th className="text-center p-6 text-muted-foreground uppercase tracking-widest">Situação</th>
                          </tr>
                        </thead>
                        <tbody>
                          {profiles.map((p: any, idx: number) => (
                            <tr key={p.id} className={cn(
                              "border-b border-primary/5 hover:bg-primary/[0.04] transition-all duration-300 cursor-pointer",
                              idx % 2 === 0 ? "bg-white/30" : "bg-transparent"
                            )}>
                              <td className="p-6">
                                 <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-xl bg-white border border-primary/5 flex items-center justify-center text-primary shadow-sm group-hover:rotate-6 transition-all">
                                       <UserCircle className="h-5 w-5" />
                                    </div>
                                    <div className="flex flex-col">
                                       <span className="text-xs font-black text-foreground uppercase tracking-tight">{p.full_name}</span>
                                       <span className="text-[9px] text-muted-foreground/60 uppercase tracking-[0.1em]">{p.email}</span>
                                    </div>
                                 </div>
                              </td>
                              <td className="p-6">
                                 <Badge variant="outline" className="bg-primary/5 text-primary border-none rounded-full px-3 py-0.5 h-6 text-[9px] font-black uppercase tracking-widest">
                                    {roleLabel(p.role)}
                                 </Badge>
                              </td>
                              <td className="p-6">
                                 <div className="flex items-center gap-2 text-muted-foreground font-bold italic">
                                    <Building2 className="h-3.5 w-3.5 opacity-40 shrink-0" />
                                    {p.schools?.name || "Administração Central"}
                                 </div>
                              </td>
                              <td className="p-6 text-center">
                                <Badge className={cn(
                                  "rounded-full px-4 h-7 text-[9px] font-black uppercase tracking-tight shadow-sm border-none",
                                  p.is_active ? "bg-emerald-500 text-white" : "bg-slate-400 text-white"
                                )}>
                                  {p.is_active ? "Autorizado" : "Suspenso"}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            )}

            {isAdmin && <TabsContent value="evaluation" className="mt-0 focus-visible:outline-none"><EvaluationConfigTab /></TabsContent>}
            {isAdmin && <TabsContent value="alerts" className="mt-0 focus-visible:outline-none"><AlertConfigTab /></TabsContent>}
            {isAdmin && <TabsContent value="educacenso" className="mt-0 focus-visible:outline-none"><EducacensoTab /></TabsContent>}
            {isAdmin && <TabsContent value="lgpd" className="mt-0 focus-visible:outline-none"><LgpdTicketsTab /></TabsContent>}
            {isAdmin && <TabsContent value="system" className="mt-0 focus-visible:outline-none space-y-8">
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <SystemSettingsTab settings={settings} profileId={profile?.id} />
                  <IntegrationsTab />
               </div>
            </TabsContent>}
          </div>
        </Tabs>

        {/* Institutional Insight Lucid Art */}
        <div className="p-10 rounded-[3rem] bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent border border-primary/10 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden group shadow-inner mt-12">
           <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform">
              <ShieldCheck className="h-10 w-10 animate-sparkle" />
           </div>
           <div className="space-y-1 relative z-10 text-center md:text-left">
              <h3 className="text-xl font-black text-foreground tracking-tighter uppercase leading-none mb-2">Sua Rede Organizada</h3>
              <p className="text-sm text-muted-foreground font-medium max-w-4xl leading-relaxed italic">
                 Manter as configurações da rede educacional limpas é essencial para garantir a segurança dos dados. O acesso correto dos professores evita vazamento de dados dos estudantes, de acordo com as regras da <strong>Lei Geral de Proteção de Dados (LGPD)</strong>.
              </p>
           </div>
           <Sparkles className="absolute -right-12 -top-12 h-64 w-64 text-primary/5 group-hover:rotate-45 transition-transform duration-1000" />
        </div>
      </div>
    </PageTransition>
  );
}
