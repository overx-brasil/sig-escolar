import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Map, Tractor, DollarSign, ShieldCheck, Download, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import CsvStagingMonitor from "@/components/data/CsvStagingMonitor";
import AIGlobalConsultantPanel from "@/components/ai/AIGlobalConsultantPanel";

import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export default function TransporteRuralPage() {
  const [showStaging, setShowStaging] = useState(false);
  const [showConsultant, setShowConsultant] = useState(false);

  const { data: ruralStatus, isLoading } = useQuery({
    queryKey: ["rural-funding"],
    queryFn: async () => {
      const { data, error } = await supabase.from("school_rural_status" as any).select(`*, schools(name)`).order("pct_alunos_rurais", { ascending: false });
      if (error && error.code !== '42P01') throw error;
      return data;
    },
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-amber-600 p-8 rounded-[2rem] text-white shadow-premium relative overflow-hidden">
        <Tractor className="absolute -right-4 -bottom-4 h-48 w-48 text-amber-500 opacity-20" />
        <div className="relative z-10">
          <Badge className="bg-amber-500 hover:bg-amber-400 border-none mb-3 text-[10px] font-black uppercase tracking-widest px-4 text-amber-950">Transporte & Alocação</Badge>
          <h1 className="text-3xl md:text-4xl font-black tracking-tighter flex items-center gap-2">
            Demografia Rural & Funding FNDE
          </h1>
          <p className="text-amber-100 mt-2 text-sm font-medium max-w-xl">
             Análise demográfica do SIG cruzando distâncias logísticas com o perfil dos alunos matriculados para buscar recursos de custeio federais paralisados em escolas vulneráveis.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 relative z-10">
          <Button 
            onClick={() => setShowStaging(true)} 
            variant="outline" 
            className="h-12 bg-white/10 hover:bg-white/20 text-white border-white/20 rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-xl gap-2 transition-transform active:scale-95"
          >
            <Download className="h-4 w-4" /> Importar CSV Geográfico
          </Button>
          
          <Button 
            onClick={() => setShowConsultant(true)} 
            className="h-12 bg-white hover:bg-slate-100 text-amber-900 rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-xl gap-2 transition-transform active:scale-95"
          >
            <Sparkles className="h-4 w-4" /> Inteligência Estratégica Rural
          </Button>
        </div>
      </div>



      <CsvStagingMonitor 
        open={showStaging} 
        onOpenChange={setShowStaging} 
        tableName="school_rural_status" 
        expectedColumns={["school_id", "pct_alunos_rurais", "coord_distancia", "elegivel_pdde_campo"]} 
      />
      
      <AIGlobalConsultantPanel 
        open={showConsultant} 
        onOpenChange={setShowConsultant} 
        contextData={ruralStatus} 
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <Card className="border-amber-600/20 shadow-sm bg-amber-600/5 col-span-1 md:col-span-2">
            <CardHeader className="pb-2">
               <CardDescription className="text-[10px] uppercase font-black tracking-widest text-amber-600/70 flex justify-between items-center">Diagnóstico Baseado em Rastreamento <Map className="h-3 w-3"/></CardDescription>
               <CardTitle className="text-lg font-bold text-amber-800 leading-tight mt-1">Escolas que registram <strong className="text-amber-600 font-black">50% ou mais</strong> de alunos matriculados dependentes do translado do transporte escolar rural destravam repasses do programa PDDE Campo (FNDE).</CardTitle>
            </CardHeader>
         </Card>
         <Card className="border-emerald-500/20 shadow-sm bg-emerald-500/5">
            <CardHeader className="pb-2">
               <CardDescription className="text-[10px] uppercase font-black tracking-widest text-emerald-600/70 flex justify-between items-center">Receita Estimada (Custeio) <DollarSign className="h-3 w-3"/></CardDescription>
               <CardTitle className="text-3xl font-black text-emerald-600 mt-1">R$ 14.500</CardTitle>
               <p className="text-xs text-emerald-700 font-medium">Extração de repasse por unidade habilitada ao ano.</p>
            </CardHeader>
         </Card>
      </div>

      <Card className="border-primary/10 shadow-sm overflow-hidden rounded-3xl">
         <div className="overflow-x-auto min-h-[400px]">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="h-16 px-8 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Unidade Escolar</th>
                  <th className="h-16 px-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Distância Média Logística</th>
                  <th className="h-16 px-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Matrículas Específicas (% Rural)</th>
                  <th className="h-16 px-8 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Recurso Federal Auditado (Habilitação)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                 {isLoading ? (
                    <tr>
                       <td colSpan={4} className="h-32 text-center text-xs font-black uppercase tracking-widest text-slate-400">Calculando roteirização geológica...</td>
                    </tr>
                 ) : (
                    ruralStatus?.map((item: any) => {
                       const isEligible = item.pct_alunos_rurais >= 50;

                       return (
                          <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                             <td className="h-20 px-8">
                                <span className="font-black text-xs text-slate-800 uppercase tracking-tight">{item.schools?.name || "Sem Vínculo"}</span>
                             </td>
                             <td className="h-20 px-6">
                                <div className="flex items-center gap-2">
                                   <Map className="h-4 w-4 text-slate-300" />
                                   <span className="font-bold text-slate-600">{item.coord_distancia} Km</span>
                                </div>
                             </td>
                             <td className="h-20 px-6 w-64">
                                <div className="flex flex-col justify-center max-w-[200px]">
                                   <div className="flex justify-between items-end mb-1">
                                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">População</span>
                                      <span className={`font-black text-xs ${isEligible ? 'text-amber-600' : 'text-slate-600'}`}>{item.pct_alunos_rurais}%</span>
                                   </div>
                                   <Progress value={item.pct_alunos_rurais} className={`h-1.5 ${isEligible ? '[&>div]:bg-amber-500' : '[&>div]:bg-slate-300'}`} />
                                </div>
                             </td>
                             <td className="h-20 px-8">
                                <div className="flex items-center gap-2">
                                   {isEligible ? (
                                      <>
                                         <Badge className="bg-emerald-50 text-emerald-600 border-emerald-200 uppercase tracking-widest px-3 py-1 font-black text-[9px]">
                                            <ShieldCheck className="h-3 w-3 mr-1" /> PDDE Campo Liberado
                                         </Badge>
                                         {item.elegivel_pdde_agua && (
                                            <Badge className="bg-sky-50 text-sky-600 border-sky-200 uppercase tracking-widest px-3 py-1 font-black text-[9px]">
                                              PDDE Água Adicionado
                                            </Badge>
                                         )}
                                      </>
                                   ) : (
                                      <Badge variant="outline" className="text-slate-400 border-slate-200 uppercase tracking-widest px-3 py-1 font-black text-[9px]">
                                         Não Elegível
                                      </Badge>
                                   )}
                                </div>
                             </td>
                          </tr>
                       );
                    })
                 )}
              </tbody>
            </table>
         </div>
      </Card>
    </div>
  );
}
