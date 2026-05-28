// src/components/quip/ESGRevenueDashboard.tsx
import { BarChart3, TrendingUp, ArrowUpRight, Landmark, Building2, Utensils } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export function ESGRevenueDashboard() {
   const stats = {
      totalRevenue: "R$ 152.450,00",
      pendingSales: "R$ 45.000,00",
      tokenPrice: "R$ 12,40",
      allocation: [
         { label: "Infraestrutura Escolar", percentage: 40, color: "bg-indigo-500", icon: <Building2 className="h-4 w-4" /> },
         { label: "Complemento Alimentar", percentage: 35, color: "bg-emerald-500", icon: <Utensils className="h-4 w-4" /> },
         { label: "Capacitação Docente", percentage: 25, color: "bg-amber-500", icon: <Landmark className="h-4 w-4" /> },
      ]
   };

   return (
      <div className="space-y-8 animate-in fade-in duration-1000">
         <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center gap-3 mb-6">
            <Badge className="bg-amber-500 hover:bg-amber-600 text-white font-black">EXPERIMENTAL</Badge>
            <p className="text-[10px] font-bold text-amber-800 uppercase tracking-tight">
               Este módulo utiliza a rede Quip (VCM) em ambiente de testes. Os valores e tokens são simulações acadêmicas sem valor monetário imediato.
            </p>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-white border-none shadow-premium rounded-[2.5rem] p-8">
               <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2">Receita Total Acumulada</p>
               <h3 className="text-3xl font-black text-slate-950 tracking-tighter">{stats.totalRevenue}</h3>
               <div className="flex items-center gap-1 text-emerald-600 text-[10px] font-black mt-4">
                  <TrendingUp className="h-3 w-3" /> +24% vs ano anterior
               </div>
            </Card>

            <Card className="bg-white border-none shadow-premium rounded-[2.5rem] p-8">
               <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2">Vendas em Negociação</p>
               <h3 className="text-3xl font-black text-indigo-600 tracking-tighter">{stats.pendingSales}</h3>
               <div className="flex items-center gap-1 text-slate-400 text-[10px] font-black mt-4 uppercase">
                  Aguardando Auditoria Quip
               </div>
            </Card>

            <Card className="bg-gradient-to-br from-indigo-950 to-slate-900 border-none shadow-2xl rounded-[2.5rem] p-8 text-white relative overflow-hidden">
               <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-2">Cotação SIG-C/BRL</p>
               <h3 className="text-3xl font-black tracking-tighter">{stats.tokenPrice}</h3>
               <Badge className="mt-4 bg-white/10 text-white border-white/20">Quip Exchange v0.8</Badge>
               <Landmark className="absolute -right-4 -bottom-4 h-24 w-24 text-white/5" />
            </Card>
         </div>

         <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Allocation Breakdown */}
            <Card className="bg-white border-none shadow-premium rounded-[3rem] p-10 overflow-hidden group">
               <CardHeader className="px-0 pt-0">
                  <CardTitle className="text-xl font-black tracking-tighter uppercase mb-6">Alocação de Recursos Carbono</CardTitle>
               </CardHeader>
               <CardContent className="px-0 space-y-8">
                  {stats.allocation.map((item, i) => (
                     <div key={i} className="space-y-3">
                        <div className="flex justify-between items-center">
                           <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-lg ${item.color.replace('bg-', 'text-')} bg-opacity-10 bg-current`}>
                                 {item.icon}
                              </div>
                              <span className="text-sm font-black text-slate-700">{item.label}</span>
                           </div>
                           <span className="text-sm font-black text-slate-900">{item.percentage}%</span>
                        </div>
                        <Progress value={item.percentage} className={`h-2 bg-slate-100 ${item.color}`} />
                     </div>
                  ))}
               </CardContent>
            </Card>

            {/* Market Insight & Trends */}
            <Card className="bg-indigo-600 text-white border-none shadow-premium rounded-[3rem] p-10 flex flex-col justify-between relative overflow-hidden">
               <div className="relative z-10 space-y-6">
                  <div className="flex items-center gap-4">
                     <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                        <BarChart3 className="h-6 w-6" />
                     </div>
                     <div>
                        <h4 className="text-lg font-black tracking-tighter">Projeção ESG 2026</h4>
                        <p className="text-xs text-white/60 font-medium">Município Auto-Sustentável</p>
                     </div>
                  </div>
                  <p className="text-sm font-medium leading-relaxed opacity-80">
                     Com o ritmo atual de otimização de frota via rede Quip, o município deve atingir a neutralidade carbônica plena até Dezembro de 2026, gerando um excedente de capital de R$ 450k para reinvestimento direto.
                  </p>
                  <Button className="w-full h-12 bg-white text-indigo-950 font-black text-xs uppercase tracking-widest rounded-2xl shadow-xl hover:bg-slate-50 transition-all">
                     Ver Relatório PQC Financeiro
                  </Button>
               </div>
               <ArrowUpRight className="absolute -right-8 -bottom-8 h-64 w-64 text-white/5 group-hover:scale-110 transition-transform duration-1000" />
            </Card>
         </div>
      </div>
   );
}
