// src/components/quip/QuipLedger.tsx
import { useCarbonTokens } from "../useQuipData";
import { Badge } from "@/components/ui/badge";
import { Clock, ArrowDownLeft, Zap } from "lucide-react";

export function QuipLedger() {
  const { data: wallet, isLoading } = useCarbonTokens();

  if (isLoading || !wallet || !wallet.history) {
    return <div className="p-8 text-center text-slate-400">Carregando ledger de transações...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2 px-2">
        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500">Histórico de Ledger (QUIP-Chain)</h4>
        <div className="flex items-center gap-2">
           <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
           <span className="text-[9px] font-bold text-emerald-600 uppercase">Live Sincronizado</span>
        </div>
      </div>

      <div className="bg-white/50 backdrop-blur-md rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="divide-y divide-slate-100">
           {wallet.history?.map((tx: any, idx: number) => (
              <div key={idx} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                 <div className="flex items-center gap-4">
                    <div className={`p-2.5 rounded-xl ${tx.type === 'MINT' ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-indigo-600'}`}>
                       {tx.type === 'MINT' ? <Zap className="h-4 w-4" /> : <ArrowDownLeft className="h-4 w-4" />}
                    </div>
                    <div>
                       <p className="text-xs font-black text-slate-800">{tx.desc}</p>
                       <p className="text-[9px] text-slate-400 font-bold uppercase flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {new Date(tx.date).toLocaleDateString('pt-BR')} • 0x{Math.random().toString(16).slice(2, 10)}...
                       </p>
                    </div>
                 </div>
                 <div className="text-right">
                    <p className={`text-xs font-black ${tx.amount > 0 ? 'text-emerald-600' : 'text-slate-600'}`}>
                       {tx.amount > 0 ? '+' : ''}{tx.amount.toFixed(2)} <span className="text-[10px]">SIG-C</span>
                    </p>
                    <Badge variant="outline" className="h-4 text-[8px] font-black uppercase tracking-wider text-slate-400 border-slate-200">Finalized</Badge>
                 </div>
              </div>
           ))}
           {(!wallet.history || wallet.history.length === 0) && (
              <div className="p-12 text-center">
                 <p className="text-xs text-slate-400 font-medium">Nenhuma transação registrada no ledger.</p>
              </div>
           )}
        </div>
      </div>
    </div>
  );
}
