import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Zap, Key, Lock,
  CheckCircle2, Info, Cpu, ArrowUpRight, HelpCircle
} from "lucide-react";
import { credentialMonitor, BridgeHealth } from "@/services/gov/CredentialMonitor";
import { APIRequestModal } from "./APIRequestModal";
import { cn } from "@/lib/utils";

export const IntegrationStatusHub = () => {
  const [bridges, setBridges] = useState<BridgeHealth[]>([]);
  const [selectedBridge, setSelectedBridge] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchBridges();
  }, []);

  const fetchBridges = async () => {
    setIsLoading(true);
    const data = await credentialMonitor.diagnoseBridges();
    setBridges(data);
    setIsLoading(false);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Sumário de Conectividade */}
        <div className="lg:col-span-1 space-y-6">
           <Card className="p-8 rounded-[2.5rem] bg-slate-950 text-white border-none shadow-2xl relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-primary/5 to-transparent pointer-events-none" />
              <div className="relative z-10 space-y-6">
                 <Badge className="bg-indigo-500/20 text-indigo-400 border-none rounded-xl px-4 py-1 text-[9px] font-black uppercase tracking-widest italic">Hub de Ativação SIG-C</Badge>
                 <h3 className="text-2xl font-black tracking-tighter uppercase italic">Farol de <br /><span className="text-indigo-400">Pontes Digitais</span></h3>
                 
                 <div className="space-y-4 pt-4">
                    <StatusCounter label="Operacional" count={bridges.filter(b => b.status === "OPERACIONAL").length} color="emerald" />
                    <StatusCounter label="Simulado" count={bridges.filter(b => b.status === "SIMULADO").length} color="amber" />
                    <StatusCounter label="Bloqueado" count={bridges.filter(b => b.status === "BLOQUEADO").length} color="rose" />
                 </div>
              </div>
           </Card>
        </div>

        {/* Lista de Pontes e Blocker Radar */}
        <div className="lg:col-span-3">
           <Card className="p-8 rounded-[3rem] border-primary/5 bg-white/70 backdrop-blur-md shadow-premium h-full">
              <div className="space-y-8 h-full">
                 <div className="flex items-center justify-between pb-2">
                    <h3 className="text-lg font-black text-slate-900 uppercase tracking-[0.2em] italic flex items-center gap-2">
                       <Cpu className="h-5 w-5 text-indigo-600" /> Diagnóstico de Infraestrutura Federativa
                    </h3>
                    <Button onClick={fetchBridges} variant="ghost" className="h-8 w-8 rounded-full text-slate-400 hover:text-indigo-600">
                       <RefreshCw className="h-4 w-4" />
                    </Button>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {bridges.length > 0 ? bridges.map((bridge) => (
                       <div key={bridge.id} className={cn(
                          "p-6 rounded-[2rem] border transition-all duration-500 group/bridge flex flex-col justify-between",
                          bridge.status === "OPERACIONAL" ? "bg-emerald-50/30 border-emerald-500/10" : 
                          bridge.status === "SIMULADO" ? "bg-amber-50/30 border-amber-500/10" : 
                          "bg-rose-50/30 border-rose-500/10"
                       )}>
                          <div className="space-y-4">
                             <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                   <div className={cn(
                                      "w-10 h-10 rounded-xl flex items-center justify-center shadow-sm",
                                      bridge.status === "OPERACIONAL" ? "bg-emerald-500 text-white" : 
                                      bridge.status === "SIMULADO" ? "bg-amber-500 text-white" : "bg-rose-500 text-white"
                                   )}>
                                      {bridge.status === "OPERACIONAL" ? <CheckCircle2 className="h-5 w-5" /> : 
                                       bridge.status === "SIMULADO" ? <Zap className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                                   </div>
                                   <div>
                                      <h4 className="text-xs font-black uppercase text-slate-900 tracking-tight">{bridge.name}</h4>
                                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{bridge.status}</p>
                                   </div>
                                </div>
                             </div>

                             {bridge.blocker && (
                                <div className="p-4 rounded-2xl bg-white/50 border border-black/5 flex items-start gap-4">
                                   <div className={cn(
                                      "w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                                      bridge.status === "BLOQUEADO" ? "bg-rose-100 text-rose-600" : "bg-amber-100 text-amber-600"
                                   )}>
                                      <Info className="h-3 w-3" />
                                   </div>
                                   <p className="text-[10px] font-bold text-slate-500 italic leading-tight">
                                      {bridge.blocker}
                                   </p>
                                </div>
                             )}
                          </div>

                          <div className="pt-6 mt-auto">
                             {bridge.status !== "OPERACIONAL" ? (
                                <Button 
                                  onClick={() => setSelectedBridge(bridge.id)}
                                  className="w-full h-10 rounded-xl bg-white border border-primary/10 text-slate-900 font-black text-[9px] uppercase tracking-widest shadow-sm hover:bg-slate-50 hover:border-indigo-200 transition-all gap-2 group/btn"
                                >
                                   <HelpCircle className="h-3.5 w-3.5 text-indigo-600 group-hover/btn:scale-110 transition-transform" /> 
                                   Como Desbloquear
                                </Button>
                             ) : (
                                <Button 
                                  variant="ghost" 
                                  className="w-full h-10 rounded-xl text-emerald-600 font-black text-[9px] uppercase tracking-widest gap-2"
                                  disabled
                                >
                                   <CheckCircle2 className="h-3.5 w-3.5" /> 
                                   Ativa em Produção
                                </Button>
                             )}
                          </div>
                       </div>
                    )) : (
                       <div className="col-span-2 py-20 flex flex-col items-center justify-center text-slate-300">
                          <Cpu className="h-12 w-12 animate-pulse mb-4" />
                          <p className="text-[10px] font-black uppercase tracking-widest">Executando Diagnóstico de Hardware Federativo...</p>
                       </div>
                    )}
                 </div>
              </div>
           </Card>
        </div>
      </div>

      {/* Alerta de Urgência Tática */}
      <div className="p-8 rounded-[3rem] bg-indigo-50 border border-indigo-100/50 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden group">
         <div className="w-20 h-20 rounded-[2rem] bg-indigo-600 flex items-center justify-center text-white shadow-2xl relative z-10 shrink-0 group-hover:rotate-6 transition-transform">
            <Key className="h-10 w-10 animate-pulse" />
         </div>
         <div className="space-y-2 relative z-10 flex-1">
            <h4 className="text-xl font-black text-indigo-900 tracking-tight uppercase italic underline decoration-indigo-200 decoration-4 underline-offset-8">Ação Necessária: Ativação SIMEC/MEC</h4>
            <p className="text-xs text-indigo-700/70 font-medium max-w-5xl leading-relaxed italic">
               "A falta de chaves de API para o SIMEC impede o acompanhamento em tempo real das metas do PME e PDDE. O uso de mocks estatísticos garante a continuidade da gestão, mas a ativação real permite o recebimento de notificações automáticas sobre repasses de verba suplementar e bônus de eficiência FNDE."
            </p>
         </div>
         <Button 
            onClick={() => setSelectedBridge("SIMEC")}
            className="h-12 px-8 rounded-2xl bg-indigo-600 hover:bg-slate-900 text-white font-black text-[10px] uppercase tracking-widest shadow-xl transition-all relative z-10 active:scale-95 shrink-0"
         >
            Gerar Ofício de Solicitação <ArrowUpRight className="ml-2 h-4 w-4" />
         </Button>
      </div>

      {selectedBridge && (
        <APIRequestModal 
           id={selectedBridge} 
           onClose={() => setSelectedBridge(null)} 
        />
      )}
    </div>
  );
};

function StatusCounter({ label, count, color }: { label: string; count: number; color: "emerald" | "amber" | "rose" }) {
  return (
    <div className="flex items-center justify-between group/counter">
       <span className="text-[10px] font-black uppercase tracking-widest text-white/40 italic">{label}</span>
       <div className="flex items-center gap-3">
          <span className={cn(
             "text-2xl font-black tracking-tighter leading-none",
             color === "emerald" ? "text-emerald-400" : color === "amber" ? "text-amber-400" : "text-rose-400"
          )}>{count}</span>
          <div className={cn(
             "w-1 h-3 rounded-full",
             color === "emerald" ? "bg-emerald-400" : color === "amber" ? "bg-amber-400" : "bg-rose-400"
          )} />
       </div>
    </div>
  );
}

import { RefreshCw } from "lucide-react";
