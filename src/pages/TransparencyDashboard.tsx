import { useState } from "react";
import { ShieldCheck, Database, LayoutDashboard, Sparkles, Globe, ChartBar, FileText, ClipboardCheck, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageTransition } from "@/components/ui/page-transition";
import { SdgImpactHub } from "@/components/dashboard/SdgImpactHub";
import { EfgdCompliancePanel } from "@/components/governance/EfgdCompliancePanel";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { generateImpactReport } from "@/lib/pdfGenerator";
import { toast } from "sonner";

export default function TransparencyDashboard() {
  const [search, setSearch] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    toast.info("Processando Relatório de Impacto Municipal...", {
      description: "Sincronizando métricas ODS e conformidade EFGD."
    });

    try {
      await generateImpactReport({
        title: "Relatório Consolidado de Transparência Educacional",
        municipality: "Santa Quitéria",
        summary: "Este documento apresenta a consolidação dos indicadores educacionais do município, alinhados à Agenda 2030. Os dados refletem o compromisso com a transparência ativa, segurança alimentar e democratização do acesso ao ensino público de qualidade.",
        sdgMetrics: {
          ods4: "Alcançamos 94% de taxa de alfabetização na idade certa, com expansão de 15% na oferta de tempo integral.",
          ods10: "Garantimos 100% de inclusão para alunos PcD/TEA com suporte de mediadores especializados em todas as unidades.",
          ods16: "Implementação de 100% de canais digitais interativos para auditoria social e ouvidoria ativa escolar.",
        },
        data: [
          ["Investimento PNAE (Merenda)", "R$ 4.250.800,00", "+8.2%"],
          ["Refeições Nutricionais Servidas", "1.840.230", "+12%"],
          ["Vagas em Aberto (Rede)", "428", "-5.1%"],
          ["Taxa de Inclusão Especializada", "98.4%", "+2.4%"],
          ["Conformidade Dados Abertos", "100%", "Estável"],
        ]
      });
      toast.success("Relatório Gerado com Sucesso!", {
        description: "O arquivo PDF foi baixado para seu dispositivo."
      });
    } catch (error) {
      toast.error("Falha ao gerar relatório.");
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <PageTransition>
      <div className="space-y-12 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-24 px-4 md:px-0">
        
        {/* EFGD Premium Header Section */}
        <div className="glass-vibrant rounded-[4.5rem] p-12 text-slate-950 relative overflow-hidden group flex flex-col md:flex-row items-center gap-12 transition-all duration-500 hover:shadow-2xl">
           <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent pointer-events-none" />
           
           <div className="w-28 h-28 rounded-[3rem] bg-gradient-to-br from-[#00689D] to-indigo-600 flex items-center justify-center text-white shadow-[0_0_60px_rgba(0,104,157,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Globe className="h-12 w-12 animate-pulse" />
           </div>

           <div className="flex-1 space-y-4 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-4">
                 <Badge className="bg-[#003B5C] text-white border-none rounded-full px-5 py-1.5 text-[10px] font-black uppercase tracking-[0.25em] backdrop-blur-md shadow-lg">
                    Portal da Transparência Ativa
                  </Badge>
                 <span className="h-2 w-2 rounded-full bg-slate-300" />
                 <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 rounded-full px-5 py-1.5 text-[10px] font-black uppercase tracking-[0.25em] backdrop-blur-md flex items-center gap-3 cursor-pointer shadow-sm">
                           <ShieldCheck className="h-3.5 w-3.5 animate-pulse" /> Dados Abertos SIGESCOLAR
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent className="bg-white border-primary/10 text-[10px] font-black uppercase tracking-widest text-slate-950 shadow-xl p-4 max-w-[280px]">
                        Indicadores em conformidade com a Estratégia de Governo Digital e Agenda 2030.
                      </TooltipContent>
                    </Tooltip>
                 </TooltipProvider>
              </div>
              <h1 className="text-5xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 Monitor <span className="text-primary italic">Impacto Municipal</span>
              </h1>
              <p className="text-lg text-slate-500 font-semibold max-w-3xl leading-relaxed italic opacity-80">
                 Transparência radical na educação pública de Santa Quitéria. Acompanhe a evolução dos indicadores globais e a aplicação dos recursos do cidadão.
              </p>
           </div>

           <div className="flex items-center gap-4 relative z-10">
              <Button 
                onClick={handleGenerateReport}
                disabled={isGenerating}
                className="h-16 bg-[#00689D] text-white hover:bg-[#003B5C] px-12 rounded-[2rem] font-black text-[11px] uppercase tracking-[0.2em] shadow-xl shadow-[#00689D]/20 transition-all active:scale-95 flex items-center gap-4 group"
              >
                 <FileText className="h-6 w-6 group-hover:scale-110 transition-transform" /> 
                 {isGenerating ? "Gerando PDF..." : "Exportar Relatório Impacto"}
              </Button>
           </div>
           
           <Sparkles className="absolute -right-20 -bottom-20 h-96 w-96 text-primary/[0.05] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Search and Filters Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-white/50 backdrop-blur-xl p-6 rounded-[3.5rem] border border-primary/5 shadow-premium mt-8 mx-4 md:mx-0">
           <div className="lg:col-span-12 relative group">
              <Search className="absolute left-8 top-1/2 -translate-y-1/2 h-6 w-6 text-[#00689D]/40 group-focus-within:text-[#00689D] transition-all" />
              <Input 
                 placeholder="Busca por tema: Merenda, Vagas, IDEB, ODS 4..." 
                 value={search} 
                 onChange={e => setSearch(e.target.value)} 
                 className="h-20 pl-20 bg-white/60 border-primary/5 focus:ring-[#00689D]/10 rounded-[2.5rem] font-black text-sm uppercase tracking-widest transition-all hover:bg-white text-foreground shadow-inner" 
              />
           </div>
        </div>

        {/* Global Impact Section (Agenda 2030) */}
        <div className="space-y-6 pt-12">
            <div className="flex items-center justify-between px-4">
              <div className="space-y-2">
                 <h2 className="text-3xl font-black text-indigo-950 uppercase tracking-tighter flex items-center gap-4">
                    <Globe className="h-8 w-8 text-[#00689D] animate-spin-slow" /> Hub de Impacto Global
                 </h2>
                 <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest pl-12 italic opacity-60">
                    Sincronização com os Objetivos de Desenvolvimento Sustentável (ODS) da ONU
                 </p>
              </div>
              <Badge className="bg-indigo-50 text-indigo-600 border-indigo-100 rounded-full px-6 py-2 h-10 text-[10px] font-black uppercase tracking-widest flex items-center gap-3">
                 <Sparkles className="h-4 w-4 animate-pulse" /> Agenda 2030 v.Municipal
              </Badge>
            </div>
            <SdgImpactHub />
        </div>

        {/* EFGD 2024-2027 Strategic Alignment Section */}
        <div className="pt-12">
            <EfgdCompliancePanel />
        </div>

        {/* Detailed Indicators Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 pt-12">
           <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[4rem] overflow-hidden group">
              <div className="p-12 space-y-8">
                 <div className="flex items-start justify-between">
                    <div className="w-20 h-20 rounded-[2.2rem] bg-indigo-50 text-[#00689D] flex items-center justify-center border border-[#00689D]/5 shadow-sm group-hover:rotate-6 transition-transform">
                       <ChartBar className="h-10 w-10" />
                    </div>
                    <Badge className="bg-indigo-600 text-white border-none rounded-full px-5 py-1.5 h-8 text-[9px] font-black uppercase tracking-widest shadow-xl">
                       Execução Real-Time
                    </Badge>
                 </div>
                 <div className="space-y-3">
                    <h3 className="text-3xl font-black text-indigo-950 uppercase tracking-tighter">Merenda & Nutrição</h3>
                    <p className="text-sm text-slate-500 font-bold leading-relaxed italic opacity-70">
                       Investimento transparente no PNAE para garantir a segurança alimentar de 12.500 alunos da rede municipal.
                    </p>
                 </div>
                 <div className="grid grid-cols-2 gap-6 pt-6 border-t border-primary/5">
                    <div className="bg-primary/[0.02] p-6 rounded-[2.5rem] border border-primary/5">
                       <p className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-2">Investido (Ano)</p>
                       <p className="text-2xl font-black text-indigo-950 tracking-tighter">R$ 4.2M</p>
                    </div>
                    <div className="bg-primary/[0.02] p-6 rounded-[2.5rem] border border-primary/5">
                       <p className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-2">Refeições Servidas</p>
                       <p className="text-2xl font-black text-indigo-950 tracking-tighter">1.8M</p>
                    </div>
                 </div>
              </div>
           </Card>

           <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[4rem] overflow-hidden group">
              <div className="p-12 space-y-8">
                 <div className="flex items-start justify-between">
                    <div className="w-20 h-20 rounded-[2.2rem] bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-500/5 shadow-sm group-hover:-rotate-6 transition-transform">
                       <ClipboardCheck className="h-10 w-10" />
                    </div>
                    <Badge className="bg-emerald-600 text-white border-none rounded-full px-5 py-1.5 h-8 text-[9px] font-black uppercase tracking-widest shadow-xl">
                       Eficiência PNAE
                    </Badge>
                 </div>
                 <div className="space-y-3">
                    <h3 className="text-3xl font-black text-indigo-950 uppercase tracking-tighter">Vagas & Infraestrutura</h3>
                    <p className="text-sm text-slate-500 font-bold leading-relaxed italic opacity-70">
                       Disponibilidade imediata de matrículas distribuídas por distritos e nível de ensino para o Censo 2026.
                    </p>
                 </div>
                 <div className="grid grid-cols-2 gap-6 pt-6 border-t border-primary/5">
                    <div className="bg-primary/[0.02] p-6 rounded-[2.5rem] border border-primary/5">
                       <p className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-2">Vagas Livres</p>
                       <p className="text-2xl font-black text-indigo-950 tracking-tighter">428</p>
                    </div>
                    <div className="bg-primary/[0.02] p-6 rounded-[2.5rem] border border-primary/5">
                       <p className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-2">Ocupação</p>
                       <p className="text-2xl font-black text-indigo-950 tracking-tighter">96.4%</p>
                    </div>
                 </div>
              </div>
           </Card>
        </div>

        {/* EFGD Final Strategy Footer Insight */}
        <div className="glass-vibrant p-16 rounded-[5rem] flex flex-col md:flex-row items-center gap-16 relative overflow-hidden group shadow-2xl mt-24">
           <div className="w-32 h-32 rounded-[3.5rem] bg-gradient-to-br from-[#00689D] to-indigo-600 flex items-center justify-center text-white shadow-2xl shadow-[#00689D]/20 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Database className="h-16 w-16 animate-pulse" />
           </div>
           <div className="space-y-6 relative z-10 text-center md:text-left">
              <h3 className="text-4xl font-black text-slate-950 tracking-tighter uppercase leading-none">O Futuro da Governança Digital</h3>
              <p className="text-lg text-slate-500 font-bold max-w-5xl leading-relaxed italic opacity-80">
                 "A transparência ativa não é apenas uma obrigação legal, mas o maior ativo de confiança entre o cidadão e a gestão pública. Ao sincronizarmos o SIGESCOLAR com a Agenda 2030, estamos construindo uma rede de ensino que não apenas educa, mas transforma a realidade municipal sob supervisão de toda a sociedade."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-12 opacity-[0.03] pointer-events-none">
              <LayoutDashboard className="h-[24rem] w-[24rem] text-[#00689D] group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>
    </PageTransition>
  );
}
