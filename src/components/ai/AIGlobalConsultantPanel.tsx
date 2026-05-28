import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

import { Badge } from "@/components/ui/badge";
import { BrainCircuit, Globe2, Network, Leaf, Landmark, ChevronRight, Cpu } from "lucide-react";
import { toast } from "sonner";

export default function AIGlobalConsultantPanel({
  open,
  onOpenChange,
  contextData
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  contextData?: any;
}) {
  const [analyzing, setAnalyzing] = useState(false);
  const [insight, setInsight] = useState<any>(null);

  const startConsulting = () => {
     setAnalyzing(true);
     setInsight(null);
     
     // Simulating Edge Function Gemini call cross-referencing ODS, ESG and Federal Funds
     setTimeout(() => {
        setInsight({
           title: "Plano Finlandês de Integração de Assentamentos",
           viability: 92,
           federalPrograma: "PDDE Campo & Transporte Inclusivo",
           ods: ["4: Educação de Qualidade", "10: Redução das Desigualdades"],
           esg: "$82.000 em Green Bonds Elegíveis - Categoria G (Governança Solidária)",
           description: "A leitura dos dados do SigEscolar apontam que 58% dos alunos da Escola M. Agrotécnica transitam mais de 12km. Sugerimos a implantação do modelo escolar híbrido-finlandês (TVE/Remoto 2x/Semana).",
           conclusion: "Isso reduzirá a Pegada de Carbono do transporte em 40%, qualificando The Town para selos ESG e liberando o piso integral do PDDE no FNDE em 14 dias úteis."
        });
        setAnalyzing(false);
        toast.success("O World Model da Inteligência mapeou a melhor estratégia global.");
     }, 4000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl bg-slate-950 border-slate-800 text-slate-100 shadow-premium overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/20 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-600/10 rounded-full blur-[80px] pointer-events-none" />

        <DialogHeader className="relative z-10">
          <div className="flex items-center gap-3">
             <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-indigo-400">
                <BrainCircuit className="h-6 w-6" />
             </div>
             <div>
                <DialogTitle className="text-2xl font-black uppercase tracking-tighter text-white">Consultoria Algorítmica Global</DialogTitle>
                <DialogDescription className="font-bold text-slate-400 uppercase text-[10px] tracking-widest mt-1">Cross-Reference Engine &mdash; ODS 🌍 ESG 🌱 FNDE 🏛️</DialogDescription>
             </div>
          </div>
        </DialogHeader>

        <div className="mt-6 relative z-10 h-96 flex flex-col items-center justify-center border border-slate-800 rounded-3xl bg-slate-900/50">
           {!analyzing && !insight && (
              <div className="text-center space-y-4 p-8">
                 <Globe2 className="h-16 w-16 text-slate-600 mx-auto" />
                 <h3 className="text-lg font-black text-slate-200 uppercase tracking-widest">A Máquina de Prosperidade</h3>
                 <p className="text-sm font-medium text-slate-400 max-w-lg mx-auto">
                    Conforme estipulado pela Lei 11 Inviolável (JEPA), o modelo traçará os dados carregados das escolas e auditará estratégias pedagógicas mundiais viáveis para maximizar a captação de recursos públicos e privados.
                 </p>
                 <Button onClick={startConsulting} className="h-14 mt-4 px-8 rounded-xl font-black text-xs tracking-[0.2em] uppercase bg-indigo-600 hover:bg-indigo-500 text-white shadow-xl shadow-indigo-900/50 group">
                    <Cpu className="h-4 w-4 mr-2 group-hover:animate-spin" /> Acionar Inteligência Consultiva
                 </Button>
              </div>
           )}

           {analyzing && (
              <div className="text-center space-y-6">
                 <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                    <div className="absolute inset-0 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
                    <Network className="h-8 w-8 text-indigo-400 animate-pulse" />
                 </div>
                 <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-400 animate-pulse">Sintetizando Cenário (World Model)...</p>
                    <p className="text-xs text-slate-500">Mapeando base educacional contra ODS e Manuais FNDE.</p>
                 </div>
              </div>
           )}

           {insight && (
              <div className="w-full h-full p-6 animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col justify-between">
                 <div className="space-y-4">
                    <div className="flex justify-between items-start">
                       <div>
                          <Badge className="bg-indigo-500/10 text-indigo-400 border-indigo-500/20 uppercase tracking-widest text-[9px] mb-2 font-black">Planejamento Estratégico Gerado</Badge>
                          <h2 className="text-xl md:text-2xl font-black text-white">{insight.title}</h2>
                       </div>
                       <div className="text-right flex flex-col items-end">
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Viabilidade (Energy Score)</span>
                          <span className="text-3xl font-black text-emerald-400">{insight.viability}%</span>
                       </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                       <div className="bg-slate-950/50 p-4 border border-slate-800 rounded-2xl">
                          <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-1 mb-2"><Leaf className="h-3 w-3 text-emerald-500"/> Pacto ESG</h4>
                          <p className="text-xs font-bold text-emerald-300">{insight.esg}</p>
                       </div>
                       <div className="bg-slate-950/50 p-4 border border-slate-800 rounded-2xl">
                          <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-1 mb-2"><Landmark className="h-3 w-3 text-amber-500"/> Retorno MEC/FNDE</h4>
                          <p className="text-xs font-bold text-amber-300">{insight.federalPrograma}</p>
                       </div>
                    </div>

                    <div className="bg-indigo-950/30 p-5 border border-indigo-900/50 rounded-2xl">
                       <p className="text-sm font-medium text-indigo-100 leading-relaxed">
                          "{insight.description} {insight.conclusion}"
                       </p>
                    </div>

                 </div>

                 <div className="flex justify-between items-center rounded-xl px-2">
                    <div className="flex gap-2">
                       {insight.ods.map((odsItem: string, i: number) => (
                           <Badge key={i} className="bg-slate-800 text-slate-300 border-slate-700 uppercase font-black text-[9px]">{odsItem}</Badge>
                       ))}
                    </div>
                    <Button variant="outline" className="h-10 border-indigo-500/30 text-indigo-400 hover:bg-indigo-950 hover:text-indigo-300 uppercase tracking-widest font-black text-[10px]">
                       Exportar Plano de Ação (PDF) <ChevronRight className="h-3 w-3 ml-1" />
                    </Button>
                 </div>
              </div>
           )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
