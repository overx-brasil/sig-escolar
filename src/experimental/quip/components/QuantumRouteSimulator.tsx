// src/components/quip/QuantumRouteSimulator.tsx
import { useState } from "react";
import { Zap, MapPin, Navigation, Clock, Leaf } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { CarbonTokenService } from "../QuipCoreServices";
import { toast } from "sonner";

export function QuantumRouteSimulator() {
  const [isSolving, setIsSolving] = useState(false);
  const [solved, setSolved] = useState(false);

  const stats = {
    original: { dist: "142km", time: "4h 20m", co2: "42.5kg" },
    optimized: { dist: "118km", time: "3h 35m", co2: "35.1kg" },
    reduction: "17%",
    tokens: "7.40 SIG-C"
  };

  const handleSolve = async () => {
    setIsSolving(true);
    setTimeout(async () => {
      try {
        // Simular a mineração real de tokens baseada na economia de 7.4kg de CO2
        await CarbonTokenService.mintCarbonTokens("demo-school-id", 7.4, "Otimização Quântica de Rotas");
        
        setIsSolving(false);
        setSolved(true);
        toast.success("Rota Otimizada e Tokens SIG-C Minerados com Sucesso!");
      } catch (error) {
        console.error("Erro na mineração:", error);
        toast.error("Erro ao processar interlock quântico.");
        setIsSolving(false);
      }
    }, 3000);
  };

  return (
    <Card className="border-none bg-white shadow-premium rounded-[2.5rem] overflow-hidden">
      <CardHeader className="bg-slate-900 text-white p-8">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 font-bold uppercase text-[10px] tracking-widest">
                Optimization Engine
            </Badge>
            <CardTitle className="text-2xl font-black tracking-tighter uppercase italic">
               Otimizador de Rotas <span className="text-amber-400">Quip</span>
            </CardTitle>
          </div>
          <Zap className={`h-8 w-8 text-amber-400 ${isSolving ? 'animate-pulse' : ''}`} />
        </div>
      </CardHeader>

      <CardContent className="p-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Map Visualization (Simulated) */}
          <div className="relative aspect-square bg-slate-100 rounded-3xl overflow-hidden border-2 border-slate-200">
             <div className="absolute inset-0 bg-[url('https://api.mapbox.com/styles/v1/mapbox/light-v10/static/-39.87,-5.15,12,0/400x400?access_token=pk.eyJ1IjoiZGV2ZWxvcGVyIiwiYSI6ImNr...')] bg-cover opacity-60" />
             
             {/* Simulated Nodes and Paths */}
             <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative w-full h-full p-10">
                   <MapPin className="absolute top-1/4 left-1/4 h-5 w-5 text-red-500" />
                   <MapPin className="absolute bottom-1/3 right-1/4 h-5 w-5 text-blue-500" />
                   <MapPin className="absolute top-1/2 right-1/2 h-5 w-5 text-emerald-500" />
                   
                   <svg className="absolute inset-0 w-full h-full pointer-events-none">
                      <line x1="25%" y1="25%" x2="50%" y2="50%" stroke="gray" strokeWidth="1" strokeDasharray="4" />
                      <line x1="50%" y1="50%" x2="75%" y2="66%" stroke="gray" strokeWidth="1" strokeDasharray="4" />
                      
                      {solved && (
                        <path d="M 100 100 L 200 200 L 300 250" fill="none" stroke="#f59e0b" strokeWidth="3" className="animate-in fade-in duration-1000" />
                      )}
                   </svg>
                </div>
             </div>

             <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-sm p-3 rounded-2xl border shadow-sm">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                   <Navigation className="h-3 w-3" /> Status: {isSolving ? 'Computando em Quip...' : solved ? 'Solução Quântica Encontrada' : 'Aguardando Input'}
                </p>
             </div>
          </div>

          {/* Results Analysis */}
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl border">
                 <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-slate-400" />
                    <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Tempo Anterior</p>
                        <p className="text-lg font-black">{stats.original.time}</p>
                    </div>
                 </div>
                 <ArrowRight className="h-4 w-4 text-slate-300" />
                 <div className="flex items-center gap-3 text-right">
                    <div>
                        <p className="text-[10px] font-bold text-amber-600 uppercase">Tempo Otimizado</p>
                        <p className="text-xl font-black text-amber-600">{stats.optimized.time}</p>
                    </div>
                    <Navigation className="h-5 w-5 text-amber-500" />
                 </div>
              </div>

               <div className="flex justify-between items-center bg-emerald-50 p-4 rounded-2xl border border-emerald-100">
                 <div className="flex items-center gap-3">
                    <Leaf className="h-5 w-5 text-emerald-400" />
                    <div>
                        <p className="text-[10px] font-bold text-emerald-600 uppercase">Economia de CO2</p>
                        <p className="text-xl font-black text-emerald-700">7.4kg</p>
                    </div>
                 </div>
                 <Badge className="bg-emerald-500 text-white border-none font-black text-[10px]">- {stats.reduction}</Badge>
              </div>
            </div>

            <Card className="bg-indigo-950 text-white rounded-3xl p-6 border-none share-premium">
               <div className="flex items-center justify-between mb-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Tokens Gerados (Reward)</p>
                  <Zap className="h-4 w-4 text-amber-400" />
               </div>
               <p className="text-3xl font-black tracking-tighter">{stats.tokens}</p>
               <p className="text-[9px] text-white/40 mt-2 italic">
                  Intertravamento concluído na rede municipal via Quip.
               </p>
            </Card>

            <Button 
                onClick={handleSolve} 
                disabled={isSolving}
                className="w-full h-14 bg-amber-500 hover:bg-amber-600 text-slate-900 font-black text-sm uppercase tracking-widest rounded-2xl shadow-xl transition-all active:scale-95"
            >
               {isSolving ? 'Calculando com Annealing...' : 'Otimizar com Quip Quantum'}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ArrowRight(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}
