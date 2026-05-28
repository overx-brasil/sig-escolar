// src/components/quip/QuantumFleetMap.tsx
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Bus, Zap, TrendingDown, Leaf } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const BUSES = [
  { id: 1, name: "Rota 01 - Centro", x: 20, y: 30, status: "efficient" },
  { id: 2, name: "Rota 08 - Rural", x: 60, y: 50, status: "mining" },
  { id: 3, name: "Rota 12 - Sul", x: 40, y: 80, status: "neutral" },
];

export function QuantumFleetMap() {
  const [positions, setPositions] = useState(BUSES);
  const [totalSaved, setTotalSaved] = useState(1240.4);

  useEffect(() => {
    const timer = setInterval(() => {
      setPositions(prev => prev.map(bus => ({
        ...bus,
        x: Math.max(10, Math.min(90, bus.x + (Math.random() - 0.5) * 4)),
        y: Math.max(10, Math.min(90, bus.y + (Math.random() - 0.5) * 4)),
      })));
      setTotalSaved(s => s + 0.05);
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Card className="bg-slate-950 border-none rounded-[3rem] overflow-hidden relative shadow-2xl h-[600px]">
      {/* HUD Header */}
      <div className="absolute top-8 left-8 right-8 z-20 flex justify-between items-start pointer-events-none">
         <div className="space-y-1">
            <Badge className="bg-indigo-500/20 text-indigo-400 border-indigo-500/30 font-black text-[9px] uppercase tracking-widest px-3">
               Fleet Control Hub v4.0
            </Badge>
            <h2 className="text-3xl font-black text-white tracking-tighter uppercase italic">
               Controle de <span className="text-indigo-400">Frota Viva</span>
            </h2>
         </div>

         <div className="bg-black/40 backdrop-blur-xl p-6 rounded-[2rem] border border-white/10 text-right space-y-1">
            <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">CO2 Total Economizado (Lead)</p>
            <p className="text-3xl font-black text-emerald-400 tabular-nums">{totalSaved.toFixed(2)} kg</p>
         </div>
      </div>

      {/* 3D Map Grid Container */}
      <div className="absolute inset-0 bg-slate-900 overflow-hidden [perspective:1000px]">
         <motion.div 
            className="w-full h-full relative origin-center"
            style={{ 
               backgroundImage: `radial-gradient(circle at 2px 2px, rgba(255,255,255,0.05) 1px, transparent 0)`,
               backgroundSize: '40px 40px',
               rotateX: '45deg',
               translateZ: '100px',
            }}
         >
            {/* Simulated Map Paths */}
            <svg className="absolute inset-0 w-full h-full opacity-10">
               <path d="M 0 0 L 1000 1000" stroke="white" strokeWidth="2" strokeDasharray="10 10" />
               <path d="M 1000 0 L 0 1000" stroke="white" strokeWidth="2" strokeDasharray="10 10" />
            </svg>

            {/* Live Buses */}
            {positions.map(bus => (
               <motion.div
                  key={bus.id}
                  className="absolute"
                  animate={{ left: `${bus.x}%`, top: `${bus.y}%` }}
                  transition={{ duration: 2, ease: "linear" }}
               >
                  <div className="relative -translate-x-1/2 -translate-y-1/2 group cursor-pointer pointer-events-auto">
                     {/* Quantum Pulse Effect */}
                     <div className={`absolute inset-0 scale-[3.5] blur-xl opacity-20 animate-pulse rounded-full ${
                        bus.status === 'mining' ? 'bg-amber-400' : 'bg-indigo-400'
                     }`} />

                     <div className={`p-3 rounded-2xl border-2 shadow-2xl transition-all group-hover:scale-125 ${
                        bus.status === 'mining' ? 'bg-amber-400 border-amber-300 text-slate-950' : 'bg-indigo-600 border-indigo-400 text-white'
                     }`}>
                        <Bus className="h-5 w-5" />
                     </div>

                     {/* Floating Badge */}
                     <div className="absolute top-12 left-1/2 -translate-x-1/2 bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                        <p className="text-[9px] font-black text-white uppercase">{bus.name}</p>
                        <p className="text-[8px] font-bold text-indigo-400 uppercase tracking-tighter">Status: {bus.status}</p>
                     </div>
                  </div>
               </motion.div>
            ))}
         </motion.div>
      </div>

      {/* Legend Footer */}
      <div className="absolute bottom-8 left-8 right-8 z-20 grid grid-cols-1 md:grid-cols-3 gap-4 pointer-events-none">
         <div className="bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-400 flex items-center justify-center text-slate-900">
               <Zap className="h-5 w-5" />
            </div>
            <div>
               <p className="text-[10px] font-black text-white uppercase">Rede Quip: Mining</p>
               <p className="text-[8px] text-white/40 font-bold uppercase tracking-wider">Geração de Tokens Ativa</p>
            </div>
         </div>
         <div className="bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
               <TrendingDown className="h-5 w-5" />
            </div>
            <div>
               <p className="text-[10px] font-black text-white uppercase">Eficiência: +17.4%</p>
               <p className="text-[8px] text-white/40 font-bold uppercase tracking-wider">Otimização Quântica</p>
            </div>
         </div>
         <div className="bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white">
               <Leaf className="h-5 w-5" />
            </div>
            <div>
               <p className="text-[10px] font-black text-white uppercase">Fator ESG: 0.94</p>
               <p className="text-[8px] text-white/40 font-bold uppercase tracking-wider">Pegada de Carbono (Score)</p>
            </div>
         </div>
      </div>
    </Card>
  );
}
