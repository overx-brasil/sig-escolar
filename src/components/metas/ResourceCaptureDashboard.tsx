import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { DollarSign, Landmark, TrendingUp, AlertCircle, ArrowRight, Zap } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function ResourceCaptureDashboard() {
  const opportunities = [
    { 
      id: "pnaic", 
      name: "Pacto Nacional pela Alfabetização", 
      potential: 150000, 
      statusContent: "92% de adesão das turmas",
      points: "Frequência dos alfabetizadores em 95%",
      level: 92,
      priority: "Alta"
    },
    { 
      id: "pnate", 
      name: "Transporte Escolar (PNATE)", 
      potential: 85000, 
      statusContent: "Rotas otimizadas",
      points: "Georreferenciamento completo",
      level: 100,
      priority: "Concluído"
    },
    { 
      id: "pnae_bonus", 
      name: "Bônus PNAE (Agricultura Familiar)", 
      potential: 45000, 
      statusContent: "22% de compras locais",
      points: "Faltam 8% para o bônus máximo",
      level: 73,
      priority: "Urgente"
    }
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <motion.div 
           whileHover={{ y: -5 }}
           className="p-6 rounded-[2.5rem] bg-indigo-600 text-white shadow-premium relative overflow-hidden"
         >
            <div className="relative z-10">
               <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Potencial Bruto de Captação</p>
               <h3 className="text-3xl font-black italic tracking-tighter">R$ 280.000,00</h3>
               <div className="mt-4 flex items-center gap-2">
                  <Badge className="bg-white/20 text-white border-0">+12% vs Mês Anterior</Badge>
               </div>
            </div>
            <Landmark className="absolute -right-4 -bottom-4 h-32 w-32 opacity-10" />
         </motion.div>

         <motion.div 
           whileHover={{ y: -5 }}
           className="p-6 rounded-[2.5rem] bg-slate-900 text-white shadow-premium relative overflow-hidden"
         >
            <div className="relative z-10">
               <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40">Índice de Conversão Fiscal</p>
               <h3 className="text-3xl font-black italic tracking-tighter">88.5%</h3>
               <div className="mt-4 flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-widest">
                  <TrendingUp className="h-4 w-4" /> Qualificação Máxima
               </div>
            </div>
            <Zap className="absolute -right-4 -bottom-4 h-32 w-32 opacity-10 text-emerald-400" />
         </motion.div>

         <motion.div 
           whileHover={{ y: -5 }}
           className="p-6 rounded-[2.5rem] bg-white border border-primary/5 shadow-premium relative overflow-hidden"
         >
            <div className="relative z-10">
               <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Alertas de Glosa</p>
               <h3 className="text-3xl font-black italic tracking-tighter text-rose-600">02 Riscos Detetados</h3>
               <div className="mt-4 flex items-center gap-2 text-rose-500 text-xs font-bold uppercase tracking-widest">
                  <AlertCircle className="h-4 w-4" /> Ação Imediata Necessária
               </div>
            </div>
         </motion.div>
      </div>

      <Card className="rounded-[2.5rem] border-primary/5 shadow-premium overflow-hidden">
         <CardHeader className="bg-slate-50/50">
            <CardTitle className="text-base font-black uppercase tracking-widest text-primary">Farol de Oportunidades FNDE / MEC</CardTitle>
            <CardDescription className="text-xs">Monitoramento estratégico para evitar perdas de repasses federais.</CardDescription>
         </CardHeader>
         <CardContent className="p-6">
            <div className="space-y-6">
               {opportunities.map((opt) => (
                  <div key={opt.id} className="group flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-3xl border border-primary/5 hover:border-primary/20 hover:bg-primary/[0.02] transition-all">
                     <div className="flex items-center gap-5">
                        <div className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg",
                          opt.level === 100 ? "bg-emerald-500" : "bg-indigo-500"
                        )}>
                           <DollarSign className="h-6 w-6" />
                        </div>
                        <div>
                           <h4 className="font-black text-sm uppercase tracking-tight">{opt.name}</h4>
                           <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">{opt.statusContent}</p>
                        </div>
                     </div>

                     <div className="flex-1 max-w-xs space-y-2">
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                           <span className="text-muted-foreground">Progresso do Gatilho</span>
                           <span className="text-primary">{opt.level}%</span>
                        </div>
                        <Progress value={opt.level} className="h-2 bg-primary/5" />
                     </div>

                     <div className="flex items-center gap-10">
                        <div className="text-right">
                           <p className="text-[8px] font-black text-muted-foreground uppercase">Captação Extra Estimada</p>
                           <p className="text-lg font-black italic text-primary tracking-tighter">R$ {opt.potential.toLocaleString()}</p>
                        </div>
                        <Button className="rounded-xl h-12 px-6 gap-2 bg-slate-900 hover:bg-primary font-black text-[10px] uppercase tracking-widest transition-all">
                           Consultoria <ArrowRight className="h-4 w-4" />
                        </Button>
                     </div>
                  </div>
               ))}
            </div>
         </CardContent>
      </Card>
    </div>
  );
}
