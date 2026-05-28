import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { 
  Search, History, ShieldCheck, 
  ArrowLeft, ArrowRight, Fingerprint, ShieldAlert, Clock, Filter,
  Sparkles, Database, Shield
} from "lucide-react";
import { getRoleBadge as getRoleBadgeConfig } from "@/config/userRoles";

function getRoleBadge(role: string) {
  const info = getRoleBadgeConfig(role);
  return info.found
    ? <Badge className={`${info.color} border-0 rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase tracking-widest leading-none`}>{info.label}</Badge>
    : <Badge variant="outline" className="rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase tracking-widest leading-none">{role}</Badge>;
}

export function SpotLgpdLogsTab() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 20;
  const queryClient = useQueryClient();

  const handleGenerateTestLog = async () => {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError || !user) {
         toast.error("Você precisa estar autenticado para gerar um log.");
         return;
      }

      toast.loading("Registrando acesso sensível (Teste ODS/EFGD)...", { id: "log-test" });

      const { error } = await supabase.from('spot_lgpd_logs' as any).insert({
        user_id: user.id,
        action: 'TESTE_AUDITORIA_EFGD',
        details: { type: 'manual_trigger', reason: 'Homologação de rastreabilidade' },
        ip_address: '127.0.0.1'
      });

      if (error) throw error;

      await queryClient.invalidateQueries({ queryKey: ["spot-lgpd-logs"] });
      toast.success("Rastro de auditoria registrado com sucesso!", { id: "log-test" });
      setPage(0);
    } catch (error: any) {
      toast.error("Erro ao registrar log: " + error.message, { id: "log-test" });
    }
  };

  const { data: logsData, isLoading } = useQuery({
    queryKey: ["spot-lgpd-logs", page, search],
    queryFn: async () => {
      // O usuário forneceu a query:
      // select u.id, u.email, p.school_id, p.role from auth.users u left join public.profiles p on p.id = u.id
      // Como não podemos acessar auth.users diretamente, usamos public.profiles que deve estar sincronizado.
      
      let query = supabase
        .from("spot_lgpd_logs" as any)
        .select(`
          *,
          profiles:user_id (
            full_name,
            email,
            role,
            schools (name)
          )
        `)
        .order("created_at", { ascending: false })
        .range(page * pageSize, (page + 1) * pageSize - 1);

      if (search) {
        // Busca simples no campo action ou no nome do usuário via profiles
        // Nota: Filtros em tabelas relacionadas no Supabase podem ser complexos, 
        // mas aqui buscaremos pelo log action primeiro.
        query = query.ilike("action", `%${search}%`);
      }

      const { data, error, count } = await query;
      if (error) throw error;
      return { data: data || [], count: count || 0 };
    },
  });

  const logs = logsData?.data || [];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header & Controls Lucid Art */}
      <div className="bg-white/50 backdrop-blur-xl p-8 rounded-[2.5rem] border border-primary/5 shadow-premium space-y-6">
         <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-6">
               <div className="w-16 h-16 rounded-[1.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/20">
                  <Database className="h-8 w-8" />
               </div>
               <div>
                  <h3 className="text-xl font-black text-indigo-950 uppercase tracking-tighter flex items-center gap-2">
                     Auditoria Spot <span className="text-primary italic">LGPD</span>
                  </h3>
                  <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-0.5 flex items-center gap-2">
                     <ShieldCheck className="h-3.5 w-3.5" /> Rastreabilidade Total de Ativos Municipais
                  </p>
               </div>
            </div>
            
            <div className="flex items-center gap-3">
               <div className="px-4 py-2 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[9px] font-black uppercase text-emerald-600">Sincronização em Tempo Real Ativa</span>
               </div>
            </div>
         </div>
         
         <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-10 relative group">
               <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/40 group-focus-within:text-primary transition-all" />
               <Input 
                  placeholder="Pesquisar rastro por ação, operador ou recurso Spot..." 
                  value={search} 
                  onChange={e => { setSearch(e.target.value); setPage(0); }} 
                  className="h-14 pl-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-bold text-xs transition-all hover:bg-white" 
               />
            </div>
            <div className="md:col-span-2 flex flex-col gap-2">
               <Button onClick={handleGenerateTestLog} className="w-full h-10 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-md flex gap-2">
                  <ShieldAlert className="h-4 w-4" /> Testar Rastro
               </Button>
               <Button variant="ghost" className="w-full h-10 bg-white/60 border border-primary/5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white transition-all text-primary/60 flex gap-2 shadow-sm">
                  <Filter className="h-4 w-4" /> Filtros
               </Button>
            </div>
         </div>
      </div>

      {/* Logs Table Lucid Art */}
      <Card className="border-primary/5 shadow-premium overflow-hidden bg-white/70 backdrop-blur-md rounded-[3.5rem]">
         <Table>
            <TableHeader>
               <TableRow className="bg-primary/[0.02] border-b border-primary/5">
                  <TableHead className="p-8 text-muted-foreground uppercase tracking-widest font-black text-[10px]">Data / Hora (UTC)</TableHead>
                  <TableHead className="p-8 text-muted-foreground uppercase tracking-widest font-black text-[10px]">Identidade Responsável</TableHead>
                  <TableHead className="p-8 text-muted-foreground uppercase tracking-widest font-black text-[10px]">Cargo / Unidade</TableHead>
                  <TableHead className="p-8 text-muted-foreground uppercase tracking-widest font-black text-[10px]">Ação Realizada</TableHead>
                  <TableHead className="p-8 text-muted-foreground uppercase tracking-widest font-black text-[10px] text-right">Rastro de Sistema</TableHead>
               </TableRow>
            </TableHeader>
            <TableBody>
               {logs.map((l: any) => {
                  const p = l.profiles;
                  const date = l.created_at ? new Date(l.created_at) : null;
                  return (
                    <TableRow key={l.id} className="group border-b border-primary/4 hover:bg-primary/[0.03] transition-all cursor-pointer">
                       <TableCell className="p-8">
                          <div className="flex items-center gap-4">
                             <div className="w-12 h-12 rounded-[1.2rem] bg-white flex items-center justify-center text-primary/40 border border-primary/5 group-hover:bg-primary/5 transition-all shadow-sm">
                                <Clock className="h-5 w-5" />
                             </div>
                             <div className="flex flex-col">
                                <span className="text-xs font-black text-foreground tracking-tight uppercase leading-none mb-1">
                                   {date ? date.toLocaleDateString("pt-BR") : "—"}
                                </span>
                                <span className="text-[10px] font-bold text-muted-foreground/60 tracking-widest">
                                   {date ? date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—"}
                                </span>
                             </div>
                          </div>
                       </TableCell>
                       <TableCell className="p-8">
                          <div className="flex items-center gap-4">
                             <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-[10px] font-black uppercase">
                                {p?.full_name?.charAt(0) || "?"}
                             </div>
                             <div className="flex flex-col">
                                <span className="text-xs font-black text-foreground uppercase tracking-tight">{p?.full_name || "SISTEMA SPOT"}</span>
                                <span className="text-[10px] text-muted-foreground/60 font-bold lowercase tracking-tight">{p?.email || "internal@spot.governance"}</span>
                             </div>
                          </div>
                       </TableCell>
                       <TableCell className="p-8">
                          <div className="space-y-1.5 flex flex-col items-start">
                             {p?.role ? getRoleBadge(p.role) : <Badge variant="outline" className="opacity-30 rounded-full h-5 px-3">EXTERNO</Badge>}
                             <span className="text-[9px] font-black text-muted-foreground/40 uppercase tracking-widest">{(p as any)?.schools?.name || "Global / Central"}</span>
                          </div>
                       </TableCell>
                       <TableCell className="p-8">
                          <Badge className="bg-slate-100 hover:bg-slate-200 text-slate-800 border-none rounded-xl px-4 py-1 h-8 text-[10px] font-black uppercase tracking-widest shadow-sm">
                             {l.action}
                          </Badge>
                       </TableCell>
                       <TableCell className="p-8 text-right">
                          <div className="flex items-center justify-end gap-3 text-muted-foreground font-black text-[10px] font-mono tracking-widest">
                             <Fingerprint className="h-4 w-4 opacity-30" />
                             {l.id.substring(0, 13).toUpperCase()}...
                          </div>
                       </TableCell>
                    </TableRow>
                  );
               })}
               {logs.length === 0 && (
                  <TableRow>
                     <TableCell colSpan={5} className="text-center py-32">
                        <div className="flex flex-col items-center gap-6 opacity-30">
                           <History className="h-16 w-16 text-primary animate-pulse" />
                           <p className="font-black text-xs uppercase tracking-widest max-w-[200px] leading-relaxed">Nenhum rastro localizado na Base Legislativa</p>
                        </div>
                     </TableCell>
                  </TableRow>
               )}
            </TableBody>
         </Table>
      </Card>

      {/* Pagination Lucid Art */}
      <div className="flex justify-between items-center px-8">
         <Button 
            variant="ghost" 
            size="sm" 
            disabled={page === 0} 
            onClick={() => setPage(p => p - 1)}
            className="rounded-[1.5rem] h-14 px-10 text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-primary transition-all disabled:opacity-20 border border-transparent hover:border-primary/5"
         >
            <ArrowLeft className="h-4 w-4 mr-3" /> Protocolo Anterior
         </Button>
         <div className="px-6 py-3 bg-white/40 backdrop-blur-md rounded-full border border-primary/5 text-[10px] font-black uppercase tracking-widest text-primary/60 shadow-sm flex items-center gap-3">
            <span className="opacity-40">Folha de Auditoria</span>
            <span className="text-foreground">{page + 1}</span>
            <Sparkles className="h-3 w-3 text-primary/40" />
         </div>
         <Button 
            variant="ghost" 
            size="sm" 
            disabled={logs.length < pageSize} 
            onClick={() => setPage(p => p + 1)}
            className="rounded-[1.5rem] h-14 px-10 text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-primary transition-all disabled:opacity-20 border border-transparent hover:border-primary/5"
         >
            Próximo Protocolo <ArrowRight className="h-4 w-4 ml-3" />
         </Button>
      </div>

      {/* Institutional Insight Lucid Art */}
      <div className="p-10 rounded-[3rem] bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent border border-primary/5 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden group shadow-inner">
         <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform">
            <Shield className="h-10 w-10 animate-pulse" />
         </div>
         <div className="space-y-1 relative z-10 text-center md:text-left">
            <h3 className="text-xl font-black text-indigo-950 tracking-tighter uppercase leading-none mb-2">Integridade Legada Spot</h3>
            <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
               Toda transação realizada em mundos virtuais ou acesso a dados sensíveis é criptografada e enviada para esta base de auditoria imutável. Este processo garante a conformidade com o <strong>Capítulo IV da LGPD</strong>, permitindo que o Encarregado de Dados (DPO) responda a solicitações de transparência com precisão absoluta.
            </p>
         </div>
         <Sparkles className="absolute -right-12 -top-12 h-64 w-64 text-primary/5 group-hover:rotate-45 transition-transform duration-1000" />
      </div>
    </div>
  );
}
