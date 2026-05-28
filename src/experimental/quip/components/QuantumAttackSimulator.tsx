// src/components/quip/QuantumAttackSimulator.tsx
import { useState, useEffect } from "react";
import { ShieldAlert, ShieldCheck, Zap, Terminal, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export function QuantumAttackSimulator() {
  const [status, setStatus] = useState<"idle" | "attacking" | "defending" | "safe">("idle");
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (msg: string) => setLogs(prev => [...prev.slice(-4), msg]);

  const startSimulation = () => {
    setStatus("attacking");
    setProgress(0);
    setLogs(["[SYSTEM] Iniciando monitoramento...", "[EXTERNAL] Tentativa de quebra de hash detectada."]);
  };

  useEffect(() => {
    if (status === "attacking") {
      const timer = setInterval(() => {
        setProgress(prev => {
          if (prev >= 65) {
             clearInterval(timer);
             setStatus("defending");
             addLog("[SECURITY] Disparando assinaturas PQC...");
             addLog("[QUIP] Interlock Quantum ativado.");
             return prev;
          }
          if (prev % 15 === 0) addLog(`[ATTACK] Analisando bits quânticos... ${prev}%`);
          return prev + 5;
        });
      }, 200);
      return () => clearInterval(timer);
    }

    if (status === "defending") {
       const timer = setTimeout(() => {
          setStatus("safe");
          setProgress(100);
          addLog("[SYSTEM] Ataque neutralizado com sucesso.");
          addLog("[REPORT] Integridade 100% mantida.");
       }, 2000);
       return () => clearTimeout(timer);
    }
  }, [status]);

  return (
    <div className="bg-slate-950 rounded-[2rem] p-8 border border-white/10 overflow-hidden relative group">
       <div className="absolute top-0 right-0 p-8 opacity-5">
          <Terminal className="h-32 w-32 text-white" />
       </div>

       <div className="relative z-10 space-y-6">
          <div className="flex items-center justify-between">
             <div className="space-y-1">
                <h4 className="text-xs font-black uppercase tracking-widest text-indigo-400">Quantum Stress Test</h4>
                <p className="text-lg font-black text-white italic underline-offset-4 decoration-indigo-500 underline uppercase">Simulador de Defesa</p>
             </div>
             {status === "idle" && <ShieldAlert className="h-8 w-8 text-slate-700" />}
             {status === "attacking" && <AlertTriangle className="h-8 w-8 text-amber-500 animate-pulse" />}
             {status === "defending" && <Zap className="h-8 w-8 text-indigo-400 animate-bounce" />}
             {status === "safe" && <ShieldCheck className="h-8 w-8 text-emerald-500" />}
          </div>

          <div className="bg-black/50 rounded-2xl p-4 font-mono text-[10px] space-y-1 border border-white/5 h-32 overflow-hidden">
             {logs.map((log, i) => (
                <div key={i} className={log.includes('ATTACK') ? 'text-amber-500' : log.includes('SECURITY') ? 'text-indigo-400' : 'text-slate-500'}>
                   {log}
                </div>
             ))}
             {status === "idle" && <div className="text-slate-700 animate-pulse">Aguardando comando...</div>}
          </div>

          <div className="space-y-2">
             <div className="flex justify-between text-[9px] font-black uppercase text-slate-500 tracking-widest">
                <span>Resiliência da Rede</span>
                <span>{progress}%</span>
             </div>
             <Progress value={progress} className={`h-1.5 ${status === 'attacking' ? 'bg-amber-900' : 'bg-slate-800'}`} />
          </div>

          <Button 
            onClick={startSimulation}
            disabled={status !== "idle" && status !== "safe"}
            className={`w-full h-12 font-black uppercase tracking-widest text-[10px] rounded-xl transition-all shadow-xl ${
                status === 'safe' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
             {status === "idle" ? "Simular Ataque Quântico" : status === "safe" ? "Rede Segura - Reiniciar" : "Neutralizando..."}
          </Button>
       </div>
    </div>
  );
}
