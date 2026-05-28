import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, AlertTriangle, Bus, Database, ShieldCheck, Sparkles, Zap, DollarSign, Landmark, BarChart3, Target, CheckCircle2, Users, GraduationCap, Award, BookOpen, TrendingDown } from "lucide-react";
import { InvestmentImpactBanner } from "@/components/investment/InvestmentImpactBanner";
import { FundebSection } from "@/components/investment/FundebSection";
import { VaarSection } from "@/components/investment/VaarSection";
import { PnaeSection } from "@/components/investment/PnaeSection";
import { PddeSection } from "@/components/investment/PddeSection";
import { ExecutiveSummary } from "@/components/investment/ExecutiveSummary";
import { GapResolveModal } from "@/components/investment/GapResolveModal";
import {
  calculateFromSimulation,
  calculateFromRealData,
  getDefaultConfig,
  formatCurrency,
  type InvestmentConfig,
  type GapItem,
} from "@/lib/investmentCalculations";
import { toast } from "sonner";
import { PageTransition } from "@/components/ui/page-transition";
import { cn } from "@/lib/utils";
import { 
  buildReport, 
  finalizeReport, 
  addSection, 
  addTable, 
  addText, 
  addSummaryCards,
  drawHorizontalBarChart
} from "@/lib/pdfReportGenerator";
import { FileDown } from "lucide-react";

const MUNICIPIO = "Santa Quitéria";
const MIN_STUDENTS_FOR_REAL = 100;

export default function InvestmentPotentialPage() {
  const [tab, setTab] = useState("painel");
  const [selectedGap, setSelectedGap] = useState<GapItem | null>(null);

  const { data: configData } = useQuery({
    queryKey: ["investment-config"],
    queryFn: async () => {
      const { data } = await supabase.from("investment_potential_config").select("*").eq("academic_year", 2026).maybeSingle();
      return data;
    },
  });

  const { data: students } = useQuery({
    queryKey: ["investment-students"],
    queryFn: async () => {
      const { data, count } = await supabase.from("students").select("id, has_disability, disability_cid, has_aee, is_full_time, is_indigenous, is_quilombola, zone, def_tea, receives_bolsa_familia, is_active, mec_sync_status", { count: "exact" }).eq("is_active", true).limit(1500);
      return { rows: data || [], count: count || 0 };
    },
  });

  const { data: enrollmentData } = useQuery({
    queryKey: ["investment-enrollments"],
    queryFn: async () => {
      const { data } = await supabase.from("enrollments").select("student_id, classes(grade, education_level)").eq("status", "Matriculado").eq("academic_year", 2026).limit(1500);
      return data || [];
    },
  });

  const { data: schools } = useQuery({
    queryKey: ["investment-schools"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name").order("name").limit(200);
      return data || [];
    },
  });

  const config: InvestmentConfig = useMemo(() => {
    if (!configData) return getDefaultConfig();
    const c = getDefaultConfig();
    for (const key of Object.keys(c) as (keyof InvestmentConfig)[]) {
      if ((configData as any)[key] != null) (c as any)[key] = Number((configData as any)[key]);
    }
    return c;
  }, [configData]);

  const result = useMemo(() => {
    const isReal = students && students.count >= MIN_STUDENTS_FOR_REAL;
    if (isReal) {
      const enriched = (students.rows as any[]).map((s: any) => {
        const found = (enrollmentData || []).find(e => e.student_id === s.id);
        const cls = found?.classes as any;
        return { ...s, grade: cls?.grade || "", education_level: cls?.education_level || "" };
      });
      return calculateFromRealData(enriched, schools || [], [], config);
    }
    return calculateFromSimulation(config);
  }, [students, schools, enrollmentData, config]);

  const handleRecalculate = () => {
    toast.info("Os dados são recalculados automaticamente com base nos alunos cadastrados.");
  };

  const handleExportPdf = () => {
    const { doc, y: startY, pageWidth, margin } = buildReport({
      title: "Relatório de Potencial de Investimentos",
      subtitle: `Análise Estratégica de Receitas Federais — ${MUNICIPIO}-CE`,
      filename: `POTENCIAL_INVESTIMENTO_${MUNICIPIO}.pdf`,
      municipio: MUNICIPIO
    });

    let y = startY;

    y = addSummaryCards(doc, [
      { label: "Receita Atual", value: `R$ ${(result.totalCurrentRevenue / 1000000).toFixed(1)}M` },
      { label: "Otimizada", value: `R$ ${(result.totalOptimizedRevenue / 1000000).toFixed(1)}M` },
      { label: "GAP Anual", value: `R$ ${(result.totalGap / 1000).toFixed(0)}k`, highlight: true },
      { label: "ROI Est.", value: `${result.roi}%` }
    ], margin, y, pageWidth - margin * 2);

    y = addSection(doc, "Oportunidades de Recuperação (GAPs)", y, margin);
    const gapRows = result.gaps.map(g => [
      g.title,
      g.source,
      `R$ ${g.totalLoss.toLocaleString('pt-BR')}`,
      g.legalRef.substring(0, 30) + '...'
    ]);
    y = addTable(doc, y, ["Oportunidade", "Fonte", "Perda Est.", "Base Legal"], gapRows, margin);

    y = addSection(doc, "Distribuição por Categoria", y, margin);
    y = drawHorizontalBarChart(doc, result.fundebCategories.map(c => ({
      label: c.label,
      value: c.gap
    })).filter(c => c.value > 0), margin, y, pageWidth - margin * 2, "GAPs Financeiros por Categoria FUNDEB");

    y = addSection(doc, "Recomendações Estratégicas", y, margin);
    y = addText(doc, "1. Priorizar a regularização dos laudos médicos para alunos PcD para ativar o fator 1.40 do FUNDEB.", y, margin);
    y = addText(doc, "2. Implementar a busca ativa para alunos em zona rural não identificada (Fator 1.15).", y, margin);

    finalizeReport(doc, `POTENCIAL_INVESTIMENTO_${MUNICIPIO}.pdf`);
    toast.success("Relatório Estratégico gerado com sucesso!");
  };

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">

        {/* Quantum Black Header Section */}
        <div className="bg-slate-950 rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-white/5">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent pointer-events-none" />

          {/* Icon Station */}
          <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-[0_0_50px_rgba(100,50,255,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <TrendingUp className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-primary/20 text-primary border-primary/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Estratégia SME
              </Badge>
              <span className="h-1 w-1 rounded-full bg-white/20" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Ciclo Ativo 2026</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none">
              Potencial de <span className="text-primary italic">Investimentos</span>
            </h1>
            <p className="text-sm text-white/50 font-medium max-w-2xl leading-relaxed italic">
              Monitoramento cirúrgico de captação federal e otimização de receitas extraordinárias para o município de {MUNICIPIO}-CE.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
            <Button 
              variant="outline" 
              className="bg-white/10 border-white/20 text-white hover:bg-white/20 gap-2 rounded-full px-6"
              onClick={handleExportPdf}
            >
              <FileDown className="h-4 w-4" />
              Exportar Plano
            </Button>
            <div className="px-8 py-5 rounded-[2rem] bg-white/5 border border-white/10 backdrop-blur-xl text-center shadow-inner group-hover:border-primary/30 transition-all">
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-white/40 mb-1">Status da Auditoria</p>
              <div className="flex items-center gap-2 text-emerald-400 font-black uppercase text-xs tracking-widest">
                <ShieldCheck className="h-4 w-4" /> Em Conformidade
              </div>
            </div>
          </div>

          {/* Geometric Watermark */}
          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-white/[0.02] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Navigation Core Station */}
        <Tabs value={tab} onValueChange={setTab} className="w-full space-y-10">
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto">
            <TabsList className="bg-transparent h-12 gap-1.5">
              <TabsTrigger value="painel" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <BarChart3 className="h-4 w-4" /> Painel Geral
              </TabsTrigger>
              <TabsTrigger value="fundeb" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <DollarSign className="h-4 w-4" /> FUNDEB & VAAR
              </TabsTrigger>
              <TabsTrigger value="programas" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Target className="h-4 w-4" /> Programas Federais
              </TabsTrigger>
              <TabsTrigger value="pnate" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Bus className="h-4 w-4" /> PNATE
              </TabsTrigger>
              <TabsTrigger value="resumo" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <CheckCircle2 className="h-4 w-4" /> Resumo Executivo
              </TabsTrigger>
              <TabsTrigger value="metas" className="rounded-2xl data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Target className="h-4 w-4" /> Metas & Impacto
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <TabsContent value="painel" className="focus-visible:outline-none space-y-10">
              <InvestmentImpactBanner result={result} municipio={MUNICIPIO} onRecalculate={handleRecalculate} onExportPdf={handleExportPdf} />
              {result.isSimulation && (
                <div className="flex items-center gap-4 p-8 bg-amber-50/50 backdrop-blur-md rounded-[2.5rem] border border-amber-200/50 shadow-sm animate-in slide-in-from-top-4 duration-1000 group">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-600 shrink-0 group-hover:scale-110 transition-transform shadow-inner">
                    <AlertTriangle className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-amber-800">Cenário Simulado Ativado</h3>
                    <p className="text-xs font-bold text-amber-700 opacity-60 leading-relaxed uppercase tracking-tighter">
                      Baseado em rede municipal de porte similar ({result.totalSchools} escolas) por amostragem nominal.
                    </p>
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="fundeb" className="focus-visible:outline-none space-y-10">
              <FundebSection result={result} onResolveGap={(gap) => setSelectedGap(gap)} />
              <VaarSection result={result} />
            </TabsContent>

            <TabsContent value="programas" className="focus-visible:outline-none">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                <PnaeSection result={result} />
                <PddeSection result={result} />
              </div>
            </TabsContent>

            <TabsContent value="pnate" className="focus-visible:outline-none">
              <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] overflow-hidden group hover:shadow-2xl transition-all duration-500">
                <div className="p-10 border-b border-primary/5 bg-gradient-to-r from-primary/5 to-transparent flex items-center gap-6">
                  <div className="w-16 h-16 bg-white rounded-[1.5rem] shadow-xl border border-primary/10 flex items-center justify-center text-primary group-hover:rotate-6 transition-transform">
                    <Bus className="h-8 w-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-black uppercase tracking-tighter text-foreground">PNATE — Transporte Rural</h3>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] opacity-60 italic">Georreferenciamento e otimização de repasses via censo</p>
                  </div>
                </div>
                <div className="p-10">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                    <KPIMiniCard label="Matrículas Rurais" value={result.ruralStudents.toLocaleString("pt-BR")} color="indigo" />
                    <KPIMiniCard label="Alunos s/ Zona" value={result.ruralPotential.toLocaleString("pt-BR")} color="amber" isAlert={result.ruralPotential > 0} />
                    <KPIMiniCard label="Oportunidade PNATE" value={`+${formatCurrency(result.pnatePotential)}`} color="emerald" />
                  </div>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="resumo" className="focus-visible:outline-none">
              <ExecutiveSummary result={result} municipio={MUNICIPIO} />
            </TabsContent>

            <TabsContent value="metas" className="focus-visible:outline-none space-y-10">
              <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] overflow-hidden">
                <div className="p-10 border-b border-primary/5 bg-gradient-to-r from-primary/5 to-transparent">
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-white rounded-[1.5rem] shadow-xl border border-primary/10 flex items-center justify-center text-primary">
                      <Target className="h-8 w-8" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-xl font-black uppercase tracking-tighter text-foreground">Metas Acadêmicas & Impacto Financeiro</h3>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] opacity-60 italic">Como cada indicador pedagógico impacta diretamente a captação de recursos federais</p>
                    </div>
                  </div>
                </div>
                <div className="p-10">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <MetaCard
                      icon={TrendingUp}
                      label="Frequência (%)"
                      current="78%"
                      target="95%"
                      impact="+R$ 180k/ano via VAAR"
                      color="indigo"
                    />
                    <MetaCard
                      icon={Award}
                      label="Taxa de Aprovação (%)"
                      current="82%"
                      target="90%"
                      impact="+R$ 120k/ano via VAAR"
                      color="emerald"
                    />
                    <MetaCard
                      icon={TrendingDown}
                      label="Taxa de Evasão (%)"
                      current="5.2%"
                      target="< 2%"
                      impact="Retenção de R$ 95k/ano"
                      color="rose"
                    />
                    <MetaCard
                      icon={BookOpen}
                      label="Nota IDEB"
                      current="5.8"
                      target="7.0+"
                      impact="+R$ 250k/ano (VAAR + PDDE)"
                      color="amber"
                    />
                    <MetaCard
                      icon={Users}
                      label="Total de Matrículas"
                      current={result.totalStudents.toLocaleString("pt-BR")}
                      target="Censo atualizado"
                      impact="Base de cálculo FUNDEB"
                      color="blue"
                    />
                    <MetaCard
                      icon={GraduationCap}
                      label="Professores Capacitados (%)"
                      current="65%"
                      target="100%"
                      impact="+R$ 85k/ano (PDDE)"
                      color="purple"
                    />
                  </div>

                  <div className="mt-10 p-8 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-[2rem] border border-indigo-100">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center text-white shrink-0">
                        <Zap className="h-6 w-6" />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-indigo-900 uppercase tracking-tighter mb-2">Potencial Total com Metas Alcançadas</h4>
                        <p className="text-3xl font-black text-indigo-700 tracking-tighter">
                          +R$ 730.000/ano em recursos adicionais
                        </p>
                        <p className="text-xs text-indigo-600/60 mt-2 font-medium">
                          Soma de VAAR, PDDE e retenção de FUNDEB ao atingir todas as metas acadêmicas simultaneamente.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </TabsContent>
          </div>
        </Tabs>

        {/* Modal Fix */}
        <GapResolveModal gap={selectedGap} open={!!selectedGap} onClose={() => setSelectedGap(null)} />

        {/* Command Footer Station */}
        <div className="p-12 rounded-[4rem] bg-slate-950 border border-white/5 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-2xl">
          <div className="w-28 h-28 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
            <Database className="h-12 w-12 animate-pulse" />
          </div>
          <div className="space-y-4 relative z-10 text-center md:text-left">
            <h3 className="text-2xl font-black text-white tracking-tighter uppercase mb-2">Comando de Gestão Estratégica</h3>
            <p className="text-sm text-white/40 font-medium max-w-4xl leading-relaxed italic">
              "A excelência na gestão pública exige precisão cirúrgica no monitoramento de receitas. Este portal de Potencial de Investimentos é o centro de comando para garantir que o município não apenas receba o que lhe é de direito, mas otimize cada linha orçamentária federal disponível através do saneamento integral do Censo Escolar."
            </p>
          </div>
          <div className="absolute top-0 right-0 p-10 opacity-20 pointer-events-none">
            <Landmark className="h-64 w-64 text-primary group-hover:scale-110 transition-transform duration-1000" />
          </div>
        </div>
      </div>
    </PageTransition>
  );
}

function KPIMiniCard({ label, value, color, isAlert }: any) {
  const colorMap: any = {
    indigo: "bg-indigo-50 text-indigo-600 border-indigo-100",
    amber: "bg-amber-50 text-amber-700 border-amber-100",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
  };

  return (
    <div className={cn("p-8 rounded-[2.5rem] border text-center transition-all duration-500 group relative overflow-hidden", colorMap[color], isAlert && "animate-pulse shadow-lg")}>
      <div className="relative z-10">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-2 opacity-50">{label}</p>
        <p className="text-3xl font-black tracking-tighter leading-none group-hover:scale-110 transition-transform duration-500">{value}</p>
      </div>
      <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
}

function MetaCard({ icon: Icon, label, current, target, impact, color }: any) {
  const colorMap: any = {
    indigo: "border-indigo-100 bg-indigo-50/50",
    emerald: "border-emerald-100 bg-emerald-50/50",
    rose: "border-rose-100 bg-rose-50/50",
    amber: "border-amber-100 bg-amber-50/50",
    blue: "border-blue-100 bg-blue-50/50",
    purple: "border-purple-100 bg-purple-50/50",
  };
  const iconColorMap: any = {
    indigo: "text-indigo-600 bg-indigo-100",
    emerald: "text-emerald-600 bg-emerald-100",
    rose: "text-rose-600 bg-rose-100",
    amber: "text-amber-600 bg-amber-100",
    blue: "text-blue-600 bg-blue-100",
    purple: "text-purple-600 bg-purple-100",
  };

  return (
    <div className={cn("p-6 rounded-[2rem] border transition-all duration-300 hover:shadow-lg group", colorMap[color])}>
      <div className="flex items-center gap-3 mb-4">
        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", iconColorMap[color])}>
          <Icon className="h-5 w-5" />
        </div>
        <p className="text-xs font-black text-slate-600 uppercase tracking-tight">{label}</p>
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Atual</span>
          <span className="text-lg font-black text-slate-900">{current}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Meta</span>
          <span className="text-sm font-bold text-indigo-600">{target}</span>
        </div>
        <div className="pt-3 border-t border-slate-200/50">
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-tight">{impact}</p>
        </div>
      </div>
    </div>
  );
}
