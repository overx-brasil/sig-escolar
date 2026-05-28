
import { 
  ShieldCheck, Lock, Eye, AlertCircle, 
  History, Fingerprint, Zap, ShieldAlert,
  Terminal, Search, RefreshCw
} from 'lucide-react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const SecurityAuditWidget = () => {
  const recentStrategicAccess = [
    { user: "Secretário Municipal", module: "Alta Gestão / Malha Fina", time: "10m ago", status: "VERIFICADO", risk: "BAIXO" },
    { user: "Desenvolvedor Root", module: "Vault / Credenciais", time: "2h ago", status: "VERIFICADO", risk: "BAIXO" },
    { user: "Consultor Técnico", module: "Contratos / CEIS", time: "5h ago", status: "AUDITADO", risk: "NEUTRO" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Real-time Threat Monitor */}
        <Card className="md:col-span-2 rounded-[2.5rem] border-none bg-slate-950 text-white p-8 relative overflow-hidden group shadow-2xl">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-transparent to-transparent pointer-events-none" />
           
           <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
              <div className="relative h-32 w-32 shrink-0">
                 <div className="absolute inset-0 rounded-full border-4 border-primary/20 animate-ping" />
                 <div className="absolute inset-2 rounded-full border-2 border-primary/40 animate-spin-slow" />
                 <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <Fingerprint className="h-10 w-10 text-primary" />
                    <span className="text-[8px] font-black uppercase tracking-widest mt-2">Biometria OK</span>
                 </div>
              </div>

              <div className="flex-1 space-y-4">
                 <div className="flex items-center gap-3">
                    <ShieldCheck className="h-6 w-6 text-emerald-400" />
                    <h3 className="text-xl font-black uppercase tracking-tighter">Monitor de Integridade Quântica</h3>
                 </div>
                 <p className="text-sm text-white/50 font-medium italic leading-relaxed">
                   Todos os acessos estratégicos nas últimas 24h foram assinados via protocolo PQC (Post-Quantum Cryptography). Nenhuma anomalia detectada no cruzamento de IPs.
                 </p>
                 <div className="flex items-center gap-3">
                    <Badge className="bg-emerald-500/10 text-emerald-400 border-none px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center gap-2">
                       <Zap className="h-3 w-3" /> Sistema 100% Blindado
                    </Badge>
                    <span className="text-[10px] font-black text-white/20 uppercase">Last Audit: 12:05:33</span>
                 </div>
              </div>
           </div>
           
           <Terminal className="absolute -right-12 -top-12 h-64 w-64 text-white/[0.02] group-hover:rotate-12 transition-transform duration-1000" />
        </Card>

        {/* Security Summary Cards */}
        <div className="space-y-4">
           <Card className="rounded-[2rem] border-none bg-white shadow-premium p-6 flex items-center gap-4 group">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                 <ShieldAlert className="h-6 w-6" />
              </div>
              <div>
                 <p className="text-lg font-black text-slate-950 tracking-tighter leading-none">0</p>
                 <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mt-1 italic">Tentativas de Invasão</p>
              </div>
           </Card>
           <Card className="rounded-[2rem] border-none bg-white shadow-premium p-6 flex items-center gap-4 group">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                 <Eye className="h-6 w-6" />
              </div>
              <div>
                 <p className="text-lg font-black text-slate-950 tracking-tighter leading-none">12</p>
                 <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mt-1 italic">Acessos Estratégicos (24h)</p>
              </div>
           </Card>
           <Card className="rounded-[2rem] border-none bg-white shadow-premium p-6 flex items-center gap-4 group">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                 <Lock className="h-6 w-6" />
              </div>
              <div>
                 <p className="text-lg font-black text-slate-950 tracking-tighter leading-none">100%</p>
                 <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mt-1 italic">RLS Enforcement</p>
              </div>
           </Card>
        </div>
      </div>

      {/* Strategic Access Log Table */}
      <Card className="rounded-[3rem] border-none bg-white shadow-premium overflow-hidden">
         <div className="p-8 border-b border-primary/5 flex items-center justify-between bg-primary/[0.01]">
            <div className="flex items-center gap-3">
               <History className="h-5 w-5 text-slate-600" />
               <h3 className="text-sm font-black uppercase tracking-widest text-slate-900">Log de Acesso em Áreas Sensíveis</h3>
            </div>
            <div className="flex items-center gap-2">
               <Button size="sm" variant="ghost" className="h-9 rounded-xl font-black text-[9px] uppercase tracking-widest opacity-40">
                  <RefreshCw className="h-3 w-3 mr-2" /> Live
               </Button>
               <Button size="sm" variant="outline" className="h-9 rounded-xl border-primary/10 font-black text-[9px] uppercase tracking-widest">
                  <Search className="h-3 w-3 mr-2" /> Buscar Log
               </Button>
            </div>
         </div>
         <div className="p-0">
            <table className="w-full text-left border-collapse">
               <thead>
                  <tr className="bg-slate-50 font-black text-[9px] uppercase tracking-[0.2em] text-slate-400 border-b border-primary/5">
                     <th className="px-8 py-5">Perfil de Operação</th>
                     <th className="px-6 py-5">Módulo Estratégico</th>
                     <th className="px-6 py-5">Status / Hash</th>
                     <th className="px-8 py-5 text-right">Momento</th>
                  </tr>
               </thead>
               <tbody>
                  {recentStrategicAccess.map((log, i) => (
                     <tr key={i} className="group hover:bg-slate-50/50 transition-all border-b border-primary/5">
                        <td className="px-8 py-6">
                           <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-primary group-hover:text-white transition-colors">
                                 <Fingerprint className="h-4 w-4" />
                              </div>
                              <span className="text-xs font-black text-slate-900 uppercase tracking-tight">{log.user}</span>
                           </div>
                        </td>
                        <td className="px-6 py-6">
                           <Badge variant="outline" className="text-[9px] font-black uppercase border-primary/10 text-primary/60 bg-white shadow-sm">
                              {log.module}
                           </Badge>
                        </td>
                        <td className="px-6 py-6">
                           <div className="flex items-center gap-2">
                              <div className={cn("w-2 h-2 rounded-full animate-pulse", log.risk === 'BAIXO' ? "bg-emerald-500" : "bg-amber-500")} />
                              <span className="text-[10px] font-black text-slate-950 uppercase">{log.status}</span>
                           </div>
                        </td>
                        <td className="px-8 py-6 text-right">
                           <span className="text-[10px] font-bold text-slate-400 italic">{log.time}</span>
                        </td>
                     </tr>
                  ))}
               </tbody>
            </table>
         </div>
         <div className="p-8 border-t border-primary/5 bg-slate-50/30">
            <div className="flex items-start gap-4">
               <AlertCircle className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
               <p className="text-[10px] font-medium text-slate-500 italic leading-relaxed">
                  Estes logs são imutáveis e auditados pelo protocolo de segurança municipal. Qualquer tentativa de acesso por perfis sem o papel 'secretaria_educacao' ou 'desenvolvedor' disparará um alerta silencioso ao Centro de Comando.
               </p>
            </div>
         </div>
      </Card>
    </div>
  );
};
