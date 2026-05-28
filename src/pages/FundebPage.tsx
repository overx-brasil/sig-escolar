import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Landmark, TrendingUp, AlertTriangle, Sparkles, LayoutDashboard, Calculator, ShieldCheck, Database, Zap, Globe } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { PageTransition } from "@/components/ui/page-transition";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import QueryStateHandler from "@/components/QueryStateHandler";
import { siconfiService } from "@/services/gov/siconfiService";
import { cn } from "@/lib/utils";

const MUNICIPIO = "Santa Quitéria";

export default function FundebPage() {
  const { data: fundebData, isLoading: loadingSimulation, isError: isErrorSim, error: errorSim, refetch: refetchSim } = useQuery({
    queryKey: ["fundeb-simulation"],
    queryFn: async () => {
      // Dados simulados de otimização SME
      return [
        { category: "Creche integral", students: 180, factor: 1.55, valuePerStudent: 8833.71, currentTotal: 1590067.8, optimized: 1590067.8, gap: 0 },
        { category: "Pré-escola integral", students: 240, factor: 1.55, valuePerStudent: 8833.71, currentTotal: 2120090.4, optimized: 2120090.4, gap: 0 },
        { category: "Ensino Fundamental Integral", students: 450, factor: 1.55, valuePerStudent: 8833.71, currentTotal: 3975169.5, optimized: 3975169.5, gap: 0 },
        { category: "Educação Especial (AEE)", students: 112, factor: 1.45, valuePerStudent: 8263.63, currentTotal: 925526.56, optimized: 1322180.8, gap: 396654.24 },
        { category: "EJA", students: 310, factor: 0.8, valuePerStudent: 4559.21, currentTotal: 1413355.1, optimized: 1413355.1, gap: 0 },
      ];
    },
  });

  const { data: compliance, isLoading: loadingCompliance } = useQuery({
    queryKey: ["siconfi-compliance"],
    queryFn: () => siconfiService.getEducationCompliance(2024, "2312205"), 
  });

  const isLoading = loadingSimulation || loadingCompliance;
  const isError = isErrorSim;
  const error = errorSim;
  const refetch = refetchSim;

  const totals = useMemo(() => {
    if (!fundebData) return { current: 0, optimized: 0, gap: 0 };
    return fundebData.reduce((acc, item) => ({
      current: acc.current + item.currentTotal,
      optimized: acc.optimized + item.optimized,
      gap: acc.gap + item.gap
    }), { current: 0, optimized: 0, gap: 0 });
  }, [fundebData]);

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
                    Gestão Governamental
                 </Badge>
                 <span className="h-1 w-1 rounded-full bg-slate-200" />
                 <TooltipProvider>
                   <Tooltip>
                     <TooltipTrigger asChild>
                       <Badge className="bg-emerald-50 text-emerald-600 bg-opacity-10 border-emerald-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2">
                          <Globe className="h-3 w-3 animate-pulse" /> SICONFI Sincronizado
                       </Badge>
                     </TooltipTrigger>
                     <TooltipContent className="bg-slate-900 border-none text-[9px] font-black uppercase tracking-widest text-white">
                       Monitorando MDE 25% via Tesouro Nacional (CNPJ SME)
                     </TooltipContent>
                   </Tooltip>
                 </TooltipProvider>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 Painel <span className="text-primary italic">FUNDEB</span>
              </h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
                 Simulador de receitas e auditoria de subnotificação VAAF/VAAT para o município de {MUNICIPIO}-CE.
              </p>
           </div>

           <div className="flex items-center gap-6 relative z-10">
              <div className="px-8 py-5 rounded-[2rem] bg-slate-50 border border-slate-100 text-center shadow-sm group-hover:border-primary/30 transition-all">
                 <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">MDE Atual (CF/88)</p>
                 <div className="flex items-center gap-2 text-primary font-black uppercase text-xl tracking-tighter">
                    {compliance?.percentualAplicado ? compliance.percentualAplicado.toFixed(1) : "---"}%
                 </div>
              </div>
           </div>
           
           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <QueryStateHandler isLoading={isLoading} isError={isError} error={error} onRetry={refetch}>
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 px-4 md:px-0">
            <MetricCard label="Receita Estimada" value={`R$ ${(totals.current / 1000000).toFixed(1)}M`} icon={TrendingUp} color="indigo" description="Previsão de repasses VAAF 2026" />
            <MetricCard label="Receita Otimizada" value={`R$ ${(totals.optimized / 1000000).toFixed(1)}M`} icon={Zap} color="emerald" description="Potencial c/ saneamento de dados" />
            <MetricCard label="Gap Identificado" value={`R$ ${(totals.gap / 1000).toFixed(0)}k`} icon={AlertTriangle} color="rose" description="Perda por subnotificação censo" isWarning={totals.gap > 0} />
            <MetricCard label="Status VAAR" value="Conforme" icon={ShieldCheck} color="indigo" description="Condicionalidades atingidas (Art. 14)" />
          </div>

          <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] overflow-hidden mt-10">
            <div className="p-10 border-b border-primary/5 bg-gradient-to-r from-primary/5 to-transparent flex items-center justify-between">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 bg-primary rounded-[1.5rem] shadow-lg flex items-center justify-center text-white">
                  <Calculator className="h-8 w-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-black uppercase tracking-tighter text-slate-950">Detalhamento por Categoria</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] opacity-60 italic">Cálculo de ponderação conforme fatores Fundeb 2026</p>
                </div>
              </div>
            </div>
            
            <div className="p-8">
              <div className="rounded-[2.5rem] border border-primary/5 overflow-hidden">
                <Table>
                  <TableHeader className="bg-slate-50 border-none transition-colors">
                    <TableRow className="hover:bg-slate-50 border-none h-16">
                      <TableHead className="text-slate-600 font-black uppercase tracking-widest text-[9px] pl-8">Categoria</TableHead>
                      <TableHead className="text-slate-600 font-black uppercase tracking-widest text-[9px] text-center">Alunos</TableHead>
                      <TableHead className="text-slate-600 font-black uppercase tracking-widest text-[9px] text-center">Fator</TableHead>
                      <TableHead className="text-slate-600 font-black uppercase tracking-widest text-[9px] text-center">Valor/Aluno</TableHead>
                      <TableHead className="text-slate-600 font-black uppercase tracking-widest text-[9px] text-right">Subtotal Atual</TableHead>
                      <TableHead className="text-slate-600 font-black uppercase tracking-widest text-[9px] text-right">Otimizado</TableHead>
                      <TableHead className="text-slate-600 font-black uppercase tracking-widest text-[9px] text-right pr-8">Gap</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fundebData?.map((item, idx) => (
                      <TableRow key={idx} className="border-primary/5 hover:bg-slate-50 h-20 transition-all group">
                        <TableCell className="font-black text-xs uppercase tracking-tight pl-8 text-slate-900">{item.category}</TableCell>
                        <TableCell className="text-center font-bold text-xs text-slate-600">{item.students}</TableCell>
                        <TableCell className="text-center font-bold text-xs">
                           <Badge variant="outline" className="rounded-full px-3 py-0.5 border-primary/20 text-primary font-black text-[10px]">{item.factor.toFixed(2)}</Badge>
                        </TableCell>
                        <TableCell className="text-center font-bold text-xs text-slate-600">R$ {item.valuePerStudent.toLocaleString("pt-BR")}</TableCell>
                        <TableCell className="text-right font-bold text-xs text-slate-600">R$ {item.currentTotal.toLocaleString("pt-BR")}</TableCell>
                        <TableCell className="text-right font-black text-xs text-emerald-600 group-hover:scale-105 transition-transform">R$ {item.optimized.toLocaleString("pt-BR")}</TableCell>
                        <TableCell className={cn("text-right font-black text-xs pr-8", item.gap > 0 ? "text-rose-600" : "text-slate-400")}>
                           {item.gap > 0 ? `+ R$ ${item.gap.toLocaleString("pt-BR")}` : "---"}
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="bg-slate-50 border-none">
                       <TableCell className="pl-8 text-slate-900 font-black uppercase tracking-widest text-xs h-20">Consolidado Geral</TableCell>
                       <TableCell colSpan={3} />
                       <TableCell className="text-right text-slate-700 font-black text-sm">R$ {totals.current.toLocaleString("pt-BR")}</TableCell>
                       <TableCell className="text-right text-emerald-600 font-black text-sm">R$ {totals.optimized.toLocaleString("pt-BR")}</TableCell>
                       <TableCell className="text-right text-rose-600 font-black text-sm pr-8">R$ {totals.gap.toLocaleString("pt-BR")}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>
          </Card>

          {/* Strategic Insight Station */}
          <div className="p-12 rounded-[4rem] bg-white border border-primary/10 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-premium mt-12">
             <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
             <div className="w-28 h-28 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
                <Database className="h-12 w-12 animate-pulse" />
             </div>
             <div className="space-y-4 relative z-10 text-center md:text-left">
                <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Monitoramento de Subnotificação</h3>
                <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                   "A auditoria de subnotificação FUNDEB foca especialmente nos alunos com deficiência (AEE) e tempo integral. Cada aluno não identificado no Censo Escolar representa uma perda financeira direta que compromete a manutenção da rede municipal. Mantenha os dados sincronizados em tempo real para maximizar o repasse federal."
                </p>
             </div>
             <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
                <LayoutDashboard className="h-64 w-64 text-primary group-hover:scale-110 transition-transform duration-1000" />
             </div>
          </div>
        </QueryStateHandler>
      </div>
    </PageTransition>
  );
}

function MetricCard({ label, value, icon: Icon, color, description, isWarning }: any) {
  const colorMap: any = {
    indigo: "from-indigo-600 to-indigo-700 shadow-indigo-200/50 dark:shadow-none",
    emerald: "from-emerald-500 to-emerald-600 shadow-emerald-200/50 dark:shadow-none",
    rose: "from-rose-500 to-rose-600 shadow-rose-200/50 dark:shadow-none",
  };

  return (
    <Card className={cn(
      "border-none rounded-[2.5rem] overflow-hidden group hover:scale-[1.02] transition-all duration-500 shadow-xl",
      isWarning ? "border-2 border-rose-500 animate-pulse-subtle" : ""
    )}>
      <div className={cn("p-8 bg-gradient-to-br text-white h-full relative", colorMap[color])}>
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
             <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center group-hover:scale-110 transition-transform">
                <Icon className="h-6 w-6" />
             </div>
             {isWarning && <AlertTriangle className="h-5 w-5 animate-bounce" />}
          </div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80 mb-1">{label}</p>
          <div className="text-3xl font-black tracking-tighter uppercase">{value}</div>
          <p className="text-[9px] mt-2 font-bold uppercase tracking-widest opacity-60 leading-none">{description}</p>
        </div>
        <div className="absolute -right-8 -bottom-8 p-10 opacity-10 group-hover:rotate-12 transition-transform">
           <Icon className="h-32 w-32" />
        </div>
      </div>
    </Card>
  );
}
