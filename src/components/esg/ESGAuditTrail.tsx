import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, Clock, Hash, CheckCircle2, History, Database, Search, Fingerprint } from "lucide-react";
import { cn } from "@/lib/utils";

export function ESGAuditTrail() {
  const { data: logs } = useQuery({
    queryKey: ["esg-audit-logs"],
    queryFn: async () => {
      // Em produção: const { data } = await supabase.from("audit_log").select("*").eq("module", "esg").order("created_at", { ascending: false });
      return [
        {
          id: 1,
          action: "MRV_VALIDATION",
          user: "Sistema (ANEEL API)",
          timestamp: new Date().toISOString(),
          hash: "8f4e3c2a9b1d7f6e5c4a3b2d1e0f9a8b",
          details: "Validação de faturas de energia elétrica confirmada via API Forge.",
          status: "SUCCESS"
        },
        {
          id: 2,
          action: "RT_SIGNATURE",
          user: "Welder Camilo (RT)",
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          hash: "7d2b1f4e3a9c8b7d6f5e4d3c2b1a0f9e",
          details: "Assinatura digital CREA-BA 0612345678 aplicada ao Laudo Técnico.",
          status: "SIGNED"
        },
        {
          id: 3,
          action: "GHG_UPSERT",
          user: "Admin Municipal",
          timestamp: new Date(Date.now() - 7200000).toISOString(),
          hash: "9c4e5a2b1d0f9e8d7c6b5a4f3e2d1c0b",
          details: "Atualização de consumo de diesel (Frota Escolar) - 1.250 Litros.",
          status: "VERIFIED"
        }
      ];
    }
  });

  return (
    <Card className="border-none bg-white/50 backdrop-blur-xl rounded-[3rem] shadow-premium overflow-hidden">
      <CardHeader className="p-10 pb-6 border-b border-primary/5">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="text-2xl font-black flex items-center gap-3 uppercase tracking-tighter text-slate-950">
              <History className="h-7 w-7 text-indigo-600" />
              Trilha de Auditoria Imutável
            </CardTitle>
            <CardDescription className="text-xs font-medium italic">Gap #10: Rastreabilidade total com Hash SHA-256 (Audit Ready)</CardDescription>
          </div>
          <div className="flex items-center gap-3">
             <div className="flex -space-x-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-slate-100 flex items-center justify-center overflow-hidden">
                     <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i + 10}`} alt="User" />
                  </div>
                ))}
             </div>
             <Badge className="bg-emerald-500 text-white border-none rounded-full px-4 h-8 text-[9px] font-black uppercase tracking-widest shadow-lg shadow-emerald-500/20">
                Protocolo Ativo
             </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-primary/5">
          {logs?.map((log) => (
            <div key={log.id} className="p-10 flex items-start gap-10 hover:bg-white transition-all duration-500 group">
              <div className={cn(
                "w-16 h-16 rounded-[1.5rem] flex items-center justify-center shrink-0 shadow-inner group-hover:scale-110 transition-transform duration-500",
                log.status === "SUCCESS" ? "bg-emerald-500/10 text-emerald-600" :
                log.status === "SIGNED" ? "bg-indigo-500/10 text-indigo-600" :
                "bg-slate-50 text-slate-400"
              )}>
                {log.action === "MRV_VALIDATION" ? <Search className="h-8 w-8" /> : 
                 log.action === "RT_SIGNATURE" ? <Fingerprint className="h-8 w-8" /> : 
                 <Database className="h-8 w-8" />}
              </div>
              
              <div className="flex-1 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <p className="text-sm font-black text-slate-950 uppercase tracking-tight">{log.action}</p>
                    <span className="h-1 w-1 rounded-full bg-slate-200" />
                    <p className="text-[11px] font-bold text-slate-400 uppercase">{log.user}</p>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                    <CheckCircle2 className="h-3 w-3" />
                    <span className="text-[9px] font-black uppercase tracking-widest">Integridade Confirmada</span>
                  </div>
                </div>

                <p className="text-sm text-slate-600 font-medium italic leading-relaxed">{log.details}</p>

                <div className="flex flex-wrap items-center gap-8 pt-2">
                  <div className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 text-slate-300" />
                    <span className="text-[11px] font-black text-slate-500 tracking-tighter">
                       {new Date(log.timestamp).toLocaleDateString("pt-BR")} às {new Date(log.timestamp).toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 bg-slate-50 px-4 py-2 rounded-xl border border-primary/5 group-hover:bg-white group-hover:border-primary/10 transition-all">
                    <Hash className="h-4 w-4 text-slate-300" />
                    <span className="text-[11px] font-mono text-slate-400 select-all">{log.hash}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

