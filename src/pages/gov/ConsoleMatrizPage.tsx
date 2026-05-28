import React, { useState, useEffect } from 'react';
import { 
  Shield, Globe, Terminal, 
  Cpu, Activity, Database, Fingerprint, Atom } from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { PageTransition } from "@/components/ui/page-transition";

export default function ConsoleMatrizPage() {
  const [logs, setLogs] = useState<string[]>([]);
  const [heartbeat, setHeartbeat] = useState(98);
  const [matrixActive, setMatrixActive] = useState(false);

  useEffect(() => {
    const initialLogs = [
      "> INICIALIZANDO CONSOLE MATRIZ v4.0.2...",
      "> CARREGANDO PROTOCOLOS DE SEGURANÇA PQC...",
      "> CONECTANDO AO HUB DE GOVERNANÇA FEDERAL...",
      "> SINCRONIZAÇÃO DE DADOS BRUMADO: 100% OK",
      "> MONITOR DE INTEGRIDADE: ESTÁVEL",
      "> AGUARDANDO COMANDO DO GESTOR..."
    ];
    setLogs(initialLogs);

    const timer = setInterval(() => {
      setHeartbeat(prev => {
        const diff = Math.random() > 0.5 ? 1 : -1;
        return Math.min(Math.max(prev + diff, 94), 99);
      });
    }, 2000);

    return () => clearInterval(timer);
  }, []);

  const addLog = (msg: string) => {
    setLogs(prev => [...prev.slice(-15), `> ${msg}`]);
  };

  const matrixUnits = [
    { id: "FIS", name: "FISCAL", status: "OK", value: "92%", icon: Database, color: "text-emerald-500" },
    { id: "PED", name: "PEDAGÓGICO", status: "OK", value: "88%", icon: GraduationCap, color: "text-blue-500" },
    { id: "RH", name: "RH", status: "ALERTA", value: "74%", icon: Users, color: "text-amber-500" },
    { id: "SEG", name: "SEGURANÇA", status: "OK", value: "99%", icon: Shield, color: "text-primary" },
    { id: "MER", name: "ALIMENTAÇÃO", status: "OK", value: "95%", icon: Apple, color: "text-emerald-500" },
    { id: "TRA", name: "TRANSPORTE", status: "ALERTA", value: "62%", icon: Bus, color: "text-rose-500" },
    { id: "ESG", name: "ESG/CLIMA", status: "OK", value: "81%", icon: Leaf, color: "text-emerald-500" },
    { id: "INV", name: "INVESTIMENTOS", status: "OK", value: "R$ 4.2M", icon: Wallet, color: "text-indigo-500" },
    { id: "TEC", name: "TECNOLOGIA", status: "OK", value: "100%", icon: Cpu, color: "text-primary" },
  ];

  return (
    <PageTransition>
      <div className="min-h-screen bg-[#050505] text-slate-300 p-8 space-y-8 font-mono relative overflow-hidden">
        {/* Background Grid Effect */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-transparent pointer-events-none" />

        {/* Header Header Cyber */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-8 relative z-10 border-b border-white/5 pb-8">
           <div className="space-y-2 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4">
                 <Badge className="bg-primary/20 text-primary border-primary/30 rounded-none px-3 text-[9px] font-black tracking-[0.3em] uppercase">Matrix System</Badge>
                 <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[9px] font-black text-emerald-500/60 uppercase tracking-widest">Signal Stable</span>
                 </div>
              </div>
              <h1 className="text-5xl font-black tracking-tighter text-white flex items-center gap-4">
                 CONSOLE <span className="text-primary italic">MATRIZ</span>
              </h1>
              <p className="text-[10px] text-slate-500 uppercase tracking-[0.4em] font-black">Núcleo de Governança Digital — Brumado / BA</p>
           </div>

           <div className="flex items-center gap-6">
              <div className="text-right hidden md:block">
                 <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">System Heartbeat</p>
                 <div className="flex items-center gap-2 justify-end">
                    <Activity className="h-4 w-4 text-primary animate-pulse" />
                    <span className="text-2xl font-black text-white tracking-tighter">{heartbeat}%</span>
                 </div>
              </div>
              <Button 
                onClick={() => {
                  setMatrixActive(!matrixActive);
                  addLog(matrixActive ? "DESATIVANDO MODO OPERACIONAL..." : "ATIVANDO MODO DE COMANDO TOTAL...");
                }}
                className={cn(
                  "h-16 px-10 rounded-none border-2 font-black text-[10px] uppercase tracking-[0.3em] transition-all duration-500 shadow-2xl",
                  matrixActive ? "bg-rose-600 border-rose-500 text-white shadow-rose-600/20" : "bg-transparent border-primary/40 text-primary hover:bg-primary/5"
                )}
              >
                {matrixActive ? "DEACTIVATE MATRIX" : "INITIATE MATRIX"}
              </Button>
           </div>
        </div>

        {/* Matrix Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 relative z-10">
           {matrixUnits.map((unit, i) => (
             <MatrixCell key={i} unit={unit} isActive={matrixActive} onAction={addLog} />
           ))}
           
           {/* Central Core Card */}
           <Card className="lg:col-span-1 xl:col-span-1 rounded-none border-none bg-gradient-to-br from-primary/20 to-indigo-900/20 p-8 flex flex-col items-center justify-center relative group overflow-hidden border border-primary/20 shadow-[0_0_50px_rgba(100,50,255,0.1)]">
              <Atom className="h-20 w-20 text-primary animate-spin-slow mb-6 relative z-10" />
              <div className="text-center relative z-10">
                 <h3 className="text-sm font-black text-white uppercase tracking-widest mb-2">Core Hub</h3>
                 <p className="text-[8px] text-primary font-black uppercase tracking-widest animate-pulse">Syncing Active</p>
              </div>
              <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
           </Card>
        </div>

        {/* Bottom Console / Terminal */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
           <Card className="lg:col-span-8 rounded-none border-white/5 bg-[#0a0a0a] shadow-2xl overflow-hidden">
              <div className="bg-white/5 p-4 flex items-center justify-between border-b border-white/5">
                 <div className="flex items-center gap-2">
                    <Terminal className="h-4 w-4 text-primary" />
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">System Logs / Live Feed</span>
                 </div>
                 <Badge className="bg-slate-900 text-slate-500 border-none px-2 py-0.5 text-[8px] font-black">v4.0.2</Badge>
              </div>
              <CardContent className="p-6 h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-primary/20">
                 <div className="space-y-1">
                    {logs.map((log, i) => (
                      <div key={i} className={cn(
                        "text-[10px] font-black tracking-tight",
                        log.includes("ALERTA") ? "text-rose-400" : 
                        log.includes("OK") ? "text-emerald-400" : 
                        "text-slate-500"
                      )}>
                        {log}
                      </div>
                    ))}
                    <div className="w-2 h-4 bg-primary animate-pulse inline-block mt-2" />
                 </div>
              </CardContent>
           </Card>

           <Card className="lg:col-span-4 rounded-none border-white/5 bg-slate-950/40 p-8 flex flex-col justify-between group overflow-hidden">
              <div className="space-y-6">
                 <div className="flex items-center gap-3">
                    <Fingerprint className="h-8 w-8 text-primary" />
                    <h3 className="text-lg font-black text-white uppercase tracking-tighter">Gestor Auth</h3>
                 </div>
                 <div className="space-y-2">
                    <div className="flex justify-between text-[9px] font-black uppercase tracking-widest text-slate-500">
                       <span>Identity Verified</span>
                       <span>100%</span>
                    </div>
                    <Progress value={100} className="h-1 bg-white/5" />
                 </div>
                 <p className="text-[9px] text-slate-500 italic leading-relaxed uppercase font-bold tracking-widest">
                   Sessão autenticada via protocolo de segurança federada. Todos os comandos no Console Matriz são definitivos.
                 </p>
              </div>
              <Button className="w-full h-14 bg-white text-black hover:bg-slate-200 rounded-none font-black text-[10px] uppercase tracking-[0.3em] mt-8 shadow-xl">
                 Audit Whole System
              </Button>
              <Globe className="absolute -right-20 -bottom-20 h-80 w-80 text-white/[0.02] group-hover:rotate-45 transition-transform duration-1000" />
           </Card>
        </div>
      </div>
    </PageTransition>
  );
}

function MatrixCell({ unit, isActive, onAction }: any) {
  const Icon = unit.icon;
  
  return (
    <Card className={cn(
      "rounded-none border-white/5 bg-[#0a0a0a] p-6 hover:bg-white/[0.02] transition-all cursor-pointer group relative overflow-hidden",
      isActive && "border-primary/20 bg-primary/[0.02]"
    )} onClick={() => onAction(`ACESSANDO MÓDULO ${unit.name}...`)}>
      <div className="flex items-start justify-between mb-8">
         <div className={cn("w-10 h-10 rounded-none border border-white/10 flex items-center justify-center transition-all group-hover:border-primary/50", unit.color)}>
            <Icon className="h-5 w-5" />
         </div>
         <div className="text-right">
            <span className="text-[8px] font-black uppercase tracking-widest text-slate-500 mb-1 block">Unit Status</span>
            <Badge className={cn(
              "border-none rounded-none px-2 py-0 text-[8px] font-black uppercase",
              unit.status === 'OK' ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
            )}>
              {unit.status}
            </Badge>
         </div>
      </div>
      
      <div className="space-y-1">
         <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{unit.name}</p>
         <h4 className="text-2xl font-black text-white tracking-tighter">{unit.value}</h4>
      </div>

      {isActive && (
        <div className="absolute inset-0 border border-primary/20 pointer-events-none animate-in fade-in duration-500" />
      )}
      
      <div className="absolute -bottom-1 -right-1 text-[40px] font-black text-white/[0.02] group-hover:text-primary/[0.05] transition-colors leading-none tracking-tighter">
         {unit.id}
      </div>
    </Card>
  );
}

// Icons placeholders for the units
const GraduationCap = (props: any) => <Globe {...props} />;
const Users = (props: any) => <Globe {...props} />;
const Apple = (props: any) => <Globe {...props} />;
const Bus = (props: any) => <Globe {...props} />;
const Leaf = (props: any) => <Globe {...props} />;
const Wallet = (props: any) => <Globe {...props} />;
