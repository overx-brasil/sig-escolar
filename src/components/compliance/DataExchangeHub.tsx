import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  ArrowUpRight, ArrowDownLeft, Globe, Zap, 
  ShieldCheck, RefreshCw, Database
} from "lucide-react";
import { sigcGateway, TransmissionLog } from "@/services/gov/SIGCGateway";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export const DataExchangeHub = () => {
  const [history, setHistory] = useState<TransmissionLog[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [bridgeStatus, setBridgeStatus] = useState<any>(sigcGateway.getBridgeStatus());

  useEffect(() => {
    setHistory(sigcGateway.getHistory());
  }, []);

  const handleManualSync = async () => {
    setIsSyncing(true);
    await sigcGateway.transmit("SIMEC", { action: "MANUAL_PME_SYNC", timestamp: Date.now() });
    setHistory(sigcGateway.getHistory());
    setBridgeStatus(sigcGateway.getBridgeStatus());
    setTimeout(() => setIsSyncing(false), 800);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Status das Pontes Federativas */}
        <Card className="lg:col-span-2 p-8 rounded-[2.5rem] border-primary/5 bg-white/70 backdrop-blur-md shadow-premium relative overflow-hidden group">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-transparent pointer-events-none" />
           <div className="relative z-10 space-y-6">
              <div className="flex items-center justify-between">
                 <h3 className="text-xl font-black text-slate-900 tracking-tighter uppercase italic flex items-center gap-3">
                    <Globe className="h-6 w-6 text-indigo-600 animate-spin-slow" /> Status das Pontes Federativas
                 </h3>
                 <Button 
                   onClick={handleManualSync} 
                   disabled={isSyncing}
                   variant="outline" 
                   className="rounded-2xl border-indigo-100 text-indigo-600 font-bold text-[10px] uppercase tracking-widest bg-white h-10 shadow-sm active:scale-95 transition-all gap-2"
                 >
                    <RefreshCw className={cn("h-3 w-3", isSyncing && "animate-spin")} /> 
                    {isSyncing ? "Sincronizando..." : "Sincronizar Tudo"}
                 </Button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                 {Object.entries(bridgeStatus).map(([name, status]: [string, any]) => (
                    <div key={name} className="p-4 rounded-2xl bg-white border border-primary/5 shadow-sm hover:scale-[1.02] transition-all group/bridge">
                       <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{name}</span>
                          <div className={cn(
                             "h-2 w-2 rounded-full",
                             status === "UP" ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : 
                             status === "WARNING" ? "bg-amber-500 animate-pulse" : "bg-rose-500"
                          )} />
                       </div>
                       <p className="text-xs font-black text-slate-800 tracking-tight uppercase">
                          {status === "UP" ? "Operacional" : status === "WARNING" ? "Instável" : "Offline"}
                       </p>
                    </div>
                 ))}
              </div>
           </div>
        </Card>

        {/* Resiliência e Tráfego */}
        <Card className="p-8 rounded-[2.5rem] border-none bg-slate-950 text-white shadow-2xl relative overflow-hidden group">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-primary/5 to-transparent pointer-events-none" />
           <div className="relative z-10 space-y-6">
              <Badge className="bg-indigo-500/20 text-indigo-400 border-none rounded-xl px-4 py-1 text-[9px] font-black uppercase tracking-widest">Métrica de Tráfego</Badge>
              <h3 className="text-2xl font-black tracking-tighter uppercase italic">Integridade <br /><span className="text-indigo-400">Total de Dados</span></h3>
              
              <div className="space-y-4">
                 <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-white/40">
                    <span>Sucesso de Transmissão</span>
                    <span className="text-emerald-400">99.8%</span>
                 </div>
                 <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500 rounded-full w-[99.8%]" />
                 </div>
                 
                 <div className="pt-4 flex gap-6">
                    <div>
                       <p className="text-2xl font-black text-white">428 MB</p>
                       <p className="text-[8px] font-black uppercase tracking-widest text-white/40 italic">Enviados (Sent)</p>
                    </div>
                    <div className="w-px h-10 bg-white/10" />
                    <div>
                       <p className="text-2xl font-black text-white">1.2 GB</p>
                       <p className="text-[8px] font-black uppercase tracking-widest text-white/40 italic">Recebidos (Recv)</p>
                    </div>
                 </div>
              </div>
           </div>
           <Database className="absolute -right-8 -bottom-8 h-48 w-48 text-indigo-500/[0.05] group-hover:rotate-12 transition-transform duration-1000" />
        </Card>
      </div>

      {/* Ledger de Transmissão em Tempo Real */}
      <Card className="p-8 rounded-[2.5rem] border-primary/5 bg-white/70 backdrop-blur-md shadow-premium overflow-hidden">
         <div className="space-y-6">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-[0.2em] italic flex items-center gap-2">
               <ShieldCheck className="h-4 w-4 text-emerald-600" /> Ledger de Transmissão PQC Seal
            </h3>
            
            <ScrollArea className="h-[400px] pr-4">
               <div className="space-y-3">
                  {history.length > 0 ? history.map((log) => (
                     <div key={log.id} className="p-4 rounded-2xl bg-white border border-primary/5 shadow-sm flex items-center justify-between group/tx">
                        <div className="flex items-center gap-4">
                           <div className={cn(
                              "h-10 w-10 rounded-xl flex items-center justify-center shadow-sm",
                              log.direction === "SENT" ? "bg-blue-50 text-blue-600" : "bg-emerald-50 text-emerald-600"
                           )}>
                              {log.direction === "SENT" ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownLeft className="h-5 w-5" />}
                           </div>
                           <div>
                              <div className="flex items-center gap-2">
                                 <span className="text-[10px] font-black uppercase tracking-widest text-slate-800">{log.destination}</span>
                                 <Badge variant="outline" className="text-[8px] border-primary/10 text-slate-400 rounded-lg">{log.latency_ms}ms</Badge>
                              </div>
                              <p className="text-xs text-slate-400 font-medium italic">{log.payload_summary}</p>
                           </div>
                        </div>
                        
                        <div className="flex flex-col items-end gap-1">
                           <Badge className={cn(
                              "text-[8px] font-black uppercase rounded-lg px-2 py-0.5",
                              log.status === "SUCCESS" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                           )}>
                              {log.status === "SUCCESS" ? "Assinado (PQC)" : "Erro Transmissão"}
                           </Badge>
                           <span className="text-[8px] text-slate-300 font-bold uppercase tracking-widest">
                              {new Date(log.timestamp).toLocaleTimeString()}
                           </span>
                        </div>
                     </div>
                  )) : (
                     <div className="flex flex-col items-center justify-center py-20 text-slate-300 space-y-4">
                        <Zap className="h-12 w-12 opacity-20" />
                        <p className="text-xs font-black uppercase tracking-widest">A aguardar despacho de dados...</p>
                     </div>
                  )}
               </div>
            </ScrollArea>
         </div>
      </Card>

      <div className="p-10 rounded-[3.5rem] bg-indigo-50 border border-indigo-100/50 flex items-center gap-10 relative overflow-hidden group">
         <div className="w-20 h-20 rounded-[2rem] bg-indigo-600 flex items-center justify-center text-white shadow-2xl relative z-10 shrink-0 group-hover:rotate-6 transition-transform">
            <ShieldCheck className="h-10 w-10 animate-pulse" />
         </div>
         <div className="space-y-2 relative z-10">
            <h4 className="text-lg font-black text-indigo-900 tracking-tight uppercase italic underline decoration-indigo-200 decoration-4 underline-offset-8">Garantia de Entrega SIG-C</h4>
            <p className="text-xs text-indigo-700/70 font-medium max-w-5xl leading-relaxed italic">
               "Nossa camada de comunicação utiliza redundância multi-cloud. Em caso de queda do gateway ministerial, os pacotes são enfileirados e reenviados automaticamente assim que a ponte é restabelecida, garantindo que o município nunca perca prazos do FNDE ou MEC."
            </p>
         </div>
      </div>
    </div>
  );
};
