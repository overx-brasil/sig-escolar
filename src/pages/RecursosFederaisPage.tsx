import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, BarChart3, FileDown, Landmark, Sparkles, Database, TrendingUp } from "lucide-react";
import { PageHelp } from "@/components/help/PageHelp";
import VaarSection from "@/components/recursos-federais/VaarSection";
import MonitorSection from "@/components/recursos-federais/MonitorSection";
import ReportsSection from "@/components/recursos-federais/ReportsSection";
import { PageTransition } from "@/components/ui/page-transition";
import { Badge } from "@/components/ui/badge";

import { Button } from "@/components/ui/button";

import { 
  buildReport, 
  finalizeReport, 
  addSection, 
  addTable, 
  addSummaryCards 
} from "@/lib/pdfReportGenerator";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { GammaAIButton } from "@/components/ui/GammaAIButton";

export default function RecursosFederaisPage() {
  const { profile } = useAuth();
  
  const handleExportConsolidated = () => {
    const municipio = profile?.school_id || "Brumado";
    const { doc, y: startY, pageWidth, margin } = buildReport({
      title: "Relatório Consolidado de Captação Federal",
      subtitle: `Gestão de Recursos e Programas FNDE — ${municipio}`,
      filename: `CONSOLIDADO_FEDERAL_${municipio}.pdf`,
      municipio
    });

    let y = startY;

    y = addSummaryCards(doc, [
      { label: "Status VAAR", value: "80%" },
      { label: "Programas", value: "12" },
      { label: "Elegíveis", value: "4" },
      { label: "Sincronia Simec", value: "Ok" }
    ], margin, y, pageWidth - margin * 2);

    y = addSection(doc, "Programas em Monitoramento", y, margin);
    y = addTable(doc, y, ["Programa", "Status", "Valor Estimado", "Ação Requerida"], [
      ["PNAE", "RECEBENDO", "R$ 450.000", "Nenhuma"],
      ["PNATE", "PENDENTE", "R$ 120.000", "Aderir"],
      ["PDDE Básico", "VALIDADO", "R$ 85.000", "Prestar Contas"],
      ["PAR", "EM ANÁLISE", "R$ 1.2M", "Aguardar"]
    ], margin);

    finalizeReport(doc, `CONSOLIDADO_FEDERAL_${municipio}.pdf`, profile?.name);
    toast.success("Relatório consolidado gerado!");
  };
  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">
        
        {/* White-First Header Section */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <Landmark className="h-10 w-10 animate-pulse" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-primary/10 text-primary border-primary/10 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Operações FNDE
                 </Badge>
                 <span className="h-1 w-1 rounded-full bg-slate-200" />
                 <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Sincronia Simec/Siope</span>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 Captação & <span className="text-primary italic">Recursos Federais</span>
              </h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
                 Gestão de condicionalidades VAAR, monitoramento de programas e repasses extraordinários.
              </p>
           </div>

           <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
              <Button 
                variant="outline" 
                className="bg-white border-slate-200 text-slate-600 hover:bg-slate-50 gap-2 rounded-full px-6 shadow-sm"
                onClick={handleExportConsolidated}
              >
                <FileDown className="h-4 w-4" />
                Relatório Geral
              </Button>
              <GammaAIButton 
                prompt="Analise os programas federais (PNAE, PNATE, PDDE) e a conformidade do VAAR. Gere um resumo de prioridades para evitar perda de fundos em Santa Quitéria CE."
                buttonText="Insights VAAR/FNDE"
                variant="outline"
                className="bg-white border-slate-200 text-slate-600 hover:bg-slate-50 gap-2 rounded-full px-6 shadow-sm"
              />
              <PageHelp />
           </div>
           
           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Navigation Core Station */}
        <Tabs defaultValue="vaar" className="w-full space-y-10">
          <div className="flex bg-white/70 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto">
            <TabsList className="bg-transparent h-12 gap-1.5">
              <TabsTrigger value="vaar" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                 <Shield className="h-4 w-4" /> Checklist VAAR
              </TabsTrigger>
              <TabsTrigger value="monitor" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <BarChart3 className="h-4 w-4" /> Monitor de Programas
              </TabsTrigger>
              <TabsTrigger value="relatorios" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <FileDown className="h-4 w-4" /> Repasses & Relatórios
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <TabsContent value="vaar" className="focus-visible:outline-none"><VaarSection /></TabsContent>
            <TabsContent value="monitor" className="focus-visible:outline-none"><MonitorSection /></TabsContent>
            <TabsContent value="relatorios" className="focus-visible:outline-none"><ReportsSection /></TabsContent>
          </div>
        </Tabs>

        {/* Strategic Footer Insight */}
        <div className="p-12 rounded-[4rem] bg-white border border-primary/10 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-premium">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
           <div className="w-28 h-28 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Database className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Conformidade e Transparência</h3>
              <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                 "A captação de recursos federais é diretamente proporcional à qualidade dos dados informados ao Simec e SIOPE. Este monitor garante que todas as condicionalidades para o recebimento do VAAR sejam atendidas com antecedência e precisão cirúrgica."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
              <TrendingUp className="h-64 w-64 text-primary group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>
    </PageTransition>
  );
}
