import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Search, History, ShieldCheck, 
  ArrowLeft, ArrowRight, Monitor, Globe } from "lucide-react";
import { getRoleBadge as getRoleBadgeConfig } from "@/config/userRoles";
import { cn } from "@/lib/utils";

function getRoleBadge(role: string) {
  const info = getRoleBadgeConfig(role);
  return info.found
    ? <Badge className={`${info.color} border-0 rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase tracking-widest leading-none`}>{info.label}</Badge>
    : <Badge variant="outline" className="rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase tracking-widest leading-none">{role}</Badge>;
}

export default function GlobalLoginLogs() {
  const [searchLog, setSearchLog] = useState("");
  const [statusLogFilter, setStatusLogFilter] = useState("all");
  const [page, setPage] = useState(0);
  const pageSize = 50;

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["global-login-logs", page],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("login_history")
        .select("*, profiles:user_id(full_name, email, role)")
        .order("login_at", { ascending: false })
        .range(page * pageSize, (page + 1) * pageSize - 1);
      if (error) throw error;
      return data || [];
    },
  });

  const filtered = logs.filter((l: any) => {
    const profile = l.profiles;
    if (searchLog && !profile?.full_name?.toLowerCase().includes(searchLog.toLowerCase()) && !profile?.email?.toLowerCase().includes(searchLog.toLowerCase())) return false;
    if (statusLogFilter === "success" && !l.success) return false;
    if (statusLogFilter === "failure" && l.success) return false;
    return true;
  });

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header & Controls Lucid Art */}
      <div className="bg-white/50 backdrop-blur-xl p-6 rounded-[2.5rem] border border-primary/5 shadow-premium space-y-6">
         <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
               <h3 className="text-sm font-black text-indigo-950 uppercase tracking-widest flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" /> Dossier de Autenticação
               </h3>
               <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-0.5">Histórico global de acessos e integridade de rede</p>
            </div>
            <div className="flex items-center gap-3">
               <div className="flex bg-white/40 p-1 rounded-xl border border-primary/5">
                  <Select value={statusLogFilter} onValueChange={v => { setStatusLogFilter(v); setPage(0); }}>
                    <SelectTrigger className="h-10 w-40 bg-transparent border-none text-[10px] font-black uppercase tracking-widest">
                       <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                       <SelectItem value="all" className="text-xs font-bold uppercase">Todos os Fluxos</SelectItem>
                       <SelectItem value="success" className="text-xs font-bold uppercase text-emerald-600">Sucesso</SelectItem>
                       <SelectItem value="failure" className="text-xs font-bold uppercase text-rose-600">Falha / Bloqueio</SelectItem>
                    </SelectContent>
                  </Select>
               </div>
            </div>
         </div>
         
         <div className="relative group">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/40 group-focus-within:text-primary transition-all" />
            <Input 
               placeholder="Pesquisar rastro por nome, e-mail institucional ou IP..." 
               value={searchLog} 
               onChange={e => { setSearchLog(e.target.value); setPage(0); }} 
               className="h-14 pl-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-bold text-xs transition-all hover:bg-white" 
            />
         </div>
      </div>

      {/* Logs Table Lucid Art */}
      <Card className="border-primary/5 shadow-premium overflow-hidden bg-white/70 backdrop-blur-md rounded-[2.5rem]">
         <Table>
            <TableHeader>
               <TableRow className="bg-primary/[0.02] border-b border-primary/5">
                  <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px]">Cronologia / Dispositivo</TableHead>
                  <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px]">Identidade Operadora</TableHead>
                  <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px]">Perfil</TableHead>
                  <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] text-center">Status Global</TableHead>
                  <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] text-right">Rastro IP</TableHead>
               </TableRow>
            </TableHeader>
            <TableBody>
               {filtered.map((l: any) => {
                  const p = l.profiles;
                  const date = l.login_at ? new Date(l.login_at) : null;
                  return (
                    <TableRow key={l.id} className="group border-b border-primary/5 hover:bg-primary/[0.03] transition-all cursor-pointer">
                       <TableCell className="p-6">
                          <div className="flex items-center gap-4">
                             <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-primary/40 border border-primary/5 group-hover:bg-primary/5 transition-all">
                                <Monitor className="h-5 w-5" />
                             </div>
                             <div className="flex flex-col">
                                <span className="text-xs font-black text-foreground tracking-tight uppercase leading-none mb-1">
                                   {date ? date.toLocaleDateString("pt-BR") : "—"}
                                </span>
                                <span className="text-[10px] font-bold text-muted-foreground/60 tracking-widest">
                                   {date ? date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "—"}
                                </span>
                             </div>
                          </div>
                       </TableCell>
                       <TableCell className="p-6">
                          <div className="flex flex-col">
                             <span className="text-xs font-black text-foreground uppercase tracking-tight">{p?.full_name || "CONEXÃO ANÔNIMA"}</span>
                             <span className="text-[10px] text-muted-foreground/60 font-bold lowercase tracking-tight">{p?.email || "Rastro não identificado"}</span>
                          </div>
                       </TableCell>
                       <TableCell className="p-6">
                          {p?.role ? getRoleBadge(p.role) : <Badge variant="outline" className="opacity-30 rounded-full h-5 px-3">EXTERNO</Badge>}
                       </TableCell>
                       <TableCell className="p-6 text-center">
                          <div className="flex flex-col items-center gap-1">
                             <Badge className={cn("rounded-full px-3 py-0.5 h-6 text-[10px] font-black uppercase tracking-tighter border-none shadow-sm", 
                                l.success ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600")}>
                                {l.success ? "HOMOLOGADO" : "BLOQUEADO"}
                             </Badge>
                             {!l.success && l.failure_reason && (
                                <span className="text-[8px] font-black text-rose-500/60 uppercase tracking-widest">{l.failure_reason}</span>
                             )}
                          </div>
                       </TableCell>
                       <TableCell className="p-6 text-right">
                          <div className="flex items-center justify-end gap-2 text-muted-foreground font-black text-[10px] font-mono tracking-widest">
                             <Globe className="h-3.5 w-3.5 opacity-30" />
                             {l.ip_address || "0.0.0.0"}
                          </div>
                       </TableCell>
                    </TableRow>
                  );
               })}
               {filtered.length === 0 && (
                  <TableRow>
                     <TableCell colSpan={5} className="text-center py-24">
                        <div className="flex flex-col items-center gap-4 opacity-30">
                           <History className="h-12 w-12" />
                           <p className="font-black text-xs uppercase tracking-widest">Nenhum rastro localizado</p>
                        </div>
                     </TableCell>
                  </TableRow>
               )}
            </TableBody>
         </Table>
      </Card>

      {/* Pagination Lucid Art */}
      <div className="flex justify-between items-center px-4">
         <Button 
            variant="ghost" 
            size="sm" 
            disabled={page === 0} 
            onClick={() => setPage(p => p - 1)}
            className="rounded-xl h-12 px-6 text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-primary transition-all disabled:opacity-20"
         >
            <ArrowLeft className="h-4 w-4 mr-2" /> Protocolo Anterior
         </Button>
         <div className="px-4 py-2 bg-white/40 backdrop-blur-md rounded-full border border-primary/5 text-[10px] font-black uppercase tracking-widest text-primary/60">
            Dossier {page + 1}
         </div>
         <Button 
            variant="ghost" 
            size="sm" 
            disabled={logs.length < pageSize} 
            onClick={() => setPage(p => p + 1)}
            className="rounded-xl h-12 px-6 text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-primary transition-all disabled:opacity-20"
         >
            Próximo Protocolo <ArrowRight className="h-4 w-4 ml-2" />
         </Button>
      </div>
    </div>
  );
}
