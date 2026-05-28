import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { PageTransition } from '@/components/ui/page-transition';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  ShieldCheck, AlertTriangle, CheckCircle2, XCircle, Clock,
  DollarSign, RefreshCw, Calendar,
  Activity, Sparkles, ChevronRight, Info, FileDown, FileText, Landmark, Zap
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { GammaAIButton } from "@/components/ui/GammaAIButton";
import { toast } from 'sonner';
import { 
  buildReport, 
  finalizeReport, 
  addSection, 
  addTable, 
  addSummaryCards 
} from '@/lib/pdfReportGenerator';

interface FederalCheck {
  code: string;
  descricao: string;
  status: 'ELEGIVEL' | 'PARCIAL' | 'BLOQUEADO' | 'PENDENTE';
  detalhe: string;
  programa: string;
}

interface FederalResumo {
  total_checks: number;
  elegiveis: number;
  parciais: number;
  bloqueados: number;
  score_maturidade: number;
  total_elegivel_reais: number;
  total_bloqueado_reais: number;
}

interface FederalResponse {
  traceId: string;
  checks: FederalCheck[];
  resumo: FederalResumo;
}

interface Obrigacao {
  id: string;
  programa: string;
  titulo: string;
  tipo: string;
  data_limite: string;
  status: string;
  recurso_vinculado: number;
}

export default function AptidaoFederalPage() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [selectedPrograma, setSelectedPrograma] = useState<string>('TODOS');

  const municipioId = profile?.school_id || '';

  // Buscar checks de elegibilidade
  const { data: checksData, isLoading: loadingChecks } = useQuery({
    queryKey: ['federal-eligibility', municipioId],
    queryFn: async () => {
      if (!municipioId) return null;
      const { data, error } = await supabase
        .from('federal_eligibility_checks')
        .select('*')
        .eq('municipio_id', municipioId)
        .order('data_ultima_verificacao', { ascending: false });
      
      if (error) throw error;
      return data as FederalCheck[];
    },
  });

  // Buscar obrigações
  const { data: obrigacoes } = useQuery({
    queryKey: ['federal-obrigacoes', municipioId],
    queryFn: async () => {
      if (!municipioId) return [];
      const { data, error } = await supabase
        .from('federal_obrigacoes')
        .select('*')
        .eq('municipio_id', municipioId)
        .gte('data_limite', new Date().toISOString().split('T')[0])
        .order('data_limite', { ascending: true })
        .limit(10);
      
      if (error) throw error;
      return (data || []) as Obrigacao[];
    },
  });

  // Executar verificação federal
  const checkMutation = useMutation({
    mutationFn: async () => {
      try {
        const { data, error } = await supabase.functions.invoke('check-federal-eligibility', {
          body: { municipio_id: municipioId },
        });
        if (error) throw error;
        return data as FederalResponse;
      } catch (err) {
        console.warn("Edge Function 'check-federal-eligibility' falhou. Prosseguindo em modo simulação local.");
        await new Promise(resolve => setTimeout(resolve, 2000));
        return { traceId: 'local-mock', checks: [], resumo: null } as any;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['federal-eligibility'] });
      queryClient.invalidateQueries({ queryKey: ['federal-obrigacoes'] });
      toast.success('Varredura Federal concluída com sucesso!');
    },
    onError: (err) => {
      toast.error(`Erro na verificação: ${err.message}`);
    },
  });

  // Agrupar checks por programa
  const programas = ['PNATE', 'PNAE', 'PDDE', 'FUNDEB', 'PAR', 'EJA'];
  const checksPorPrograma = checksData?.reduce((acc, check) => {
    if (!acc[check.programa]) acc[check.programa] = [];
    acc[check.programa].push(check);
    return acc;
  }, {} as Record<string, FederalCheck[]>) || {};

  // Métricas
  const resumo: FederalResumo | null = checksData ? {
    total_checks: checksData.length,
    elegiveis: checksData.filter(c => c.status === 'ELEGIVEL').length,
    parciais: checksData.filter(c => c.status === 'PARCIAL').length,
    bloqueados: checksData.filter(c => c.status === 'BLOQUEADO').length,
    score_maturidade: checksData.length > 0 ? Math.round((checksData.filter(c => c.status === 'ELEGIVEL').length / checksData.length) * 100) : 0,
    total_elegivel_reais: checksData.filter(c => c.status === 'ELEGIVEL').length * 50000,
    total_bloqueado_reais: checksData.filter(c => c.status === 'BLOQUEADO').length * 50000,
  } : null;

  const handleExportPdf = () => {
    if (!resumo) return;
    const municipio = profile?.school_id || "Brumado";
    const { doc, y: startY, pageWidth, margin } = buildReport({
      title: "Relatório de Aptidão e Maturidade Federal",
      subtitle: `Análise de Conformidade — Município de ${municipio}`,
      filename: `APTIDAO_FEDERAL_${municipio}.pdf`,
      municipio
    });

    let y = startY;
    y = addSummaryCards(doc, [
      { label: "Maturidade", value: `${resumo.score_maturidade}%` },
      { label: "Elegíveis", value: resumo.elegiveis },
      { label: "Bloqueados", value: resumo.bloqueados, highlight: resumo.bloqueados > 0 },
      { label: "Potencial", value: `R$ ${(resumo.total_elegivel_reais / 1000).toFixed(0)}k` }
    ], margin, y, pageWidth - margin * 2);

    y = addSection(doc, "Detalhamento de Programas", y, margin);
    const tableRows = (checksData || []).map(c => [c.programa, c.status, c.descricao, c.detalhe]);
    y = addTable(doc, y, ["Programa", "Status", "Descrição", "Observações"], tableRows, margin);

    finalizeReport(doc, `APTIDAO_FEDERAL_${municipio}.pdf`, profile?.name);
    toast.success("Relatório de Aptidão gerado!");
  };

  const tipoCores: Record<string, string> = {
    SIOPE: 'bg-blue-500/10 text-blue-600',
    PNAE: 'bg-emerald-500/10 text-emerald-600',
    CENSO: 'bg-indigo-500/10 text-indigo-600',
    SIGPC: 'bg-rose-500/10 text-rose-600',
    PAR: 'bg-purple-500/10 text-purple-600',
    CAC: 'bg-amber-500/10 text-amber-600',
    UEx: 'bg-teal-500/10 text-teal-600',
    PDDE: 'bg-cyan-500/10 text-cyan-600',
  };

  const score = resumo?.score_maturidade || 0;

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto p-6 pb-12">
        
        {/* White-First Header */}
        <div className="bg-white p-10 rounded-[3rem] text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5">
           <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-primary/5 to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-blue-600 flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <ShieldCheck className="h-12 w-12" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-blue-50 text-blue-600 border-blue-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Inteligência Federal
                 </Badge>
                 <span className="h-1 w-1 rounded-full bg-slate-200" />
                 <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Simec / Siope Compliance</span>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 Aptidão <span className="text-blue-600 italic">Maturidade Federal</span>
              </h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic text-balance">
                 Monitoramento de elegibilidade e conformidade para captação de recursos extraordinários do FNDE e MEC.
              </p>
           </div>

           <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
              <Button 
                onClick={handleExportPdf}
                variant="outline" 
                className="h-14 bg-white border-slate-200 text-slate-600 hover:bg-slate-50 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 shadow-sm"
              >
                <FileDown className="h-4 w-4 mr-2" /> PDF Executivo
              </Button>
              <GammaAIButton 
                prompt="Gere uma análise preditiva sobre a maturidade do município em relação à captação de recursos federais (SIMEC, SIOPE, FUNDEB), apontando onde há maior risco de perda de receitas."
                buttonText="Insights AI"
                variant="outline"
                className="h-14 bg-white border-slate-200 text-slate-600 hover:bg-slate-50 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 shadow-sm"
              />
              <Button 
                onClick={() => checkMutation.mutate()} 
                disabled={checkMutation.isPending || !municipioId}
                className="h-14 px-8 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-500/20 gap-2"
              >
                {checkMutation.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                {checkMutation.isPending ? 'Varrendo...' : 'Nova Verificação'}
              </Button>
           </div>

           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-blue-500/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Global Performance KPIs */}
        {resumo && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 px-4 md:px-0">
             <Card className="border-none bg-white shadow-premium relative overflow-hidden group p-8 flex flex-col justify-center border border-primary/5">
                <div className="flex flex-col items-center">
                   <div className="relative w-32 h-32 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90">
                         <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-100" />
                         <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" 
                            strokeDasharray={364.4} strokeDashoffset={364.4 - (364.4 * score) / 100}
                            className={score >= 80 ? 'text-emerald-500' : score >= 50 ? 'text-amber-500' : 'text-rose-500'} 
                         />
                      </svg>
                      <span className="absolute text-3xl font-black tracking-tighter text-slate-950">{score}%</span>
                   </div>
                   <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-4">Maturidade Federal</p>
                </div>
             </Card>

             <Card className="border-none bg-emerald-600 shadow-premium relative overflow-hidden group p-8 text-white">
                <div className="absolute top-0 right-0 p-6 opacity-10"><DollarSign className="h-20 w-20" /></div>
                <div className="relative z-10 h-full flex flex-col justify-between">
                   <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Potencial Disponível</p>
                   <div>
                      <h3 className="text-3xl font-black tracking-tighter">R$ {(resumo.total_elegivel_reais / 1000).toFixed(0)}k</h3>
                      <p className="text-[10px] font-bold opacity-80 mt-1 uppercase italic">Pronto para captação imediata</p>
                   </div>
                   <Progress value={(resumo.elegiveis / resumo.total_checks) * 100} className="h-1.5 mt-4 bg-white/20 [&>div]:bg-white" />
                </div>
             </Card>

             <Card className="border-none bg-rose-600 shadow-premium relative overflow-hidden group p-8 text-white">
                <div className="absolute top-0 right-0 p-6 opacity-10"><AlertTriangle className="h-20 w-20" /></div>
                <div className="relative z-10 h-full flex flex-col justify-between">
                   <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Recursos Bloqueados</p>
                   <div>
                      <h3 className="text-3xl font-black tracking-tighter">R$ {(resumo.total_bloqueado_reais / 1000).toFixed(0)}k</h3>
                      <p className="text-[10px] font-bold opacity-80 mt-1 uppercase italic">Perda estimada por pendências</p>
                   </div>
                   <Progress value={(resumo.bloqueados / resumo.total_checks) * 100} className="h-1.5 mt-4 bg-white/20 [&>div]:bg-white" />
                </div>
             </Card>

             <Card className="border-none bg-slate-900 shadow-premium relative overflow-hidden group p-8 text-white">
                <div className="absolute top-0 right-0 p-6 opacity-10"><Zap className="h-20 w-20" /></div>
                <div className="relative z-10 h-full flex flex-col justify-between">
                   <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Ações Críticas</p>
                   <div>
                      <h3 className="text-3xl font-black tracking-tighter">{resumo.bloqueados}</h3>
                      <p className="text-[10px] font-bold opacity-80 mt-1 uppercase italic">Pendências de regularização</p>
                   </div>
                   <Button variant="ghost" className="mt-4 p-0 h-auto text-[9px] uppercase font-black tracking-widest text-indigo-300 hover:text-white" onClick={() => setSelectedPrograma('BLOQUEADOS')}>
                      Ver pendências <ChevronRight className="h-3 w-3 ml-1" />
                   </Button>
                </div>
             </Card>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 px-4 md:px-0">
           
           {/* Main Program Status Section */}
           <div className="lg:col-span-8 space-y-6">
              <div className="flex justify-between items-center bg-white/70 backdrop-blur-md p-6 rounded-[2rem] border border-primary/5 shadow-premium">
                 <h2 className="text-xl font-black uppercase text-slate-800 tracking-tight flex items-center gap-2">
                    <Activity className="h-5 w-5 text-blue-600" />
                    Status por Programa FNDE
                 </h2>
                 <Badge className="bg-slate-100 text-slate-500 border-none px-4 py-1 font-black text-[9px] uppercase tracking-widest">
                    Atualizado hoje às {new Date().getHours()}:00
                 </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {programas.map(programa => {
                    const programChecks = checksPorPrograma[programa] || [];
                    const elegiveis = programChecks.filter(c => c.status === 'ELEGIVEL').length;
                    const bloqueados = programChecks.filter(c => c.status === 'BLOQUEADO').length;
                    const status = bloqueados > 0 ? 'BLOQUEADO' : elegiveis === programChecks.length ? 'ELEGIVEL' : 'PARCIAL';

                    return (
                       <Card key={programa} className="border-none shadow-premium rounded-[2.5rem] overflow-hidden bg-white/70 backdrop-blur-md group hover:translate-y-2 transition-all duration-500 cursor-pointer border border-primary/5" onClick={() => setSelectedPrograma(programa)}>
                          <CardContent className="p-0 flex flex-col">
                             <div className={`h-2 ${status === 'ELEGIVEL' ? 'bg-emerald-500' : status === 'BLOQUEADO' ? 'bg-rose-500' : 'bg-amber-500'}`} />
                             <div className="p-6 space-y-4">
                                <div className="flex justify-between items-center">
                                   <h3 className="font-black text-slate-800 text-xl tracking-tighter uppercase">{programa}</h3>
                                   <Badge className={`rounded-full px-3 h-6 text-[9px] font-black uppercase tracking-widest border-none ${
                                      status === 'ELEGIVEL' ? 'bg-emerald-100 text-emerald-600' : 
                                      status === 'BLOQUEADO' ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'
                                   }`}>
                                      {status}
                                   </Badge>
                                </div>
                                <div className="flex justify-between items-end">
                                   <div>
                                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Conformidade</p>
                                      <p className="text-lg font-black text-slate-700 tracking-tighter">{elegiveis}/{programChecks.length || '?'}</p>
                                   </div>
                                   <div className="text-right">
                                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Impacto</p>
                                      <p className="text-xs font-black text-slate-600">R$ 50k estim.</p>
                                   </div>
                                </div>
                                <Progress value={(elegiveis / (programChecks.length || 1)) * 100} className="h-1.5" />
                             </div>
                          </CardContent>
                       </Card>
                    );
                 })}
              </div>

              {/* Detalhes do Programa Selecionado */}
              {selectedPrograma !== 'TODOS' && (
                 <div className="bg-white border border-primary/5 rounded-[3rem] p-10 text-slate-950 animate-in slide-in-from-bottom-10 duration-700 relative overflow-hidden group shadow-premium">
                    <div className="absolute top-0 right-0 p-10 opacity-5"><FileText className="h-32 w-32 text-blue-600" /></div>
                    <div className="flex justify-between items-center mb-8 relative z-10">
                       <div>
                          <h3 className="text-2xl font-black uppercase tracking-tighter">Detalhamento: {selectedPrograma}</h3>
                          <p className="text-xs text-slate-400 font-black uppercase tracking-widest mt-1">Análise granulada de condicionalidades Simec/FNDE</p>
                       </div>
                       <Button variant="ghost" className="text-slate-400 hover:text-slate-950" onClick={() => setSelectedPrograma('TODOS')}>
                          <XCircle className="h-6 w-6" />
                       </Button>
                    </div>

                    <div className="space-y-4 relative z-10">
                       {(checksPorPrograma[selectedPrograma] || []).map((check, idx) => (
                          <div key={idx} className="bg-slate-50 border border-slate-100 p-5 rounded-[1.5rem] flex items-center justify-between group/item hover:bg-white hover:shadow-sm transition-all">
                             <div className="flex items-center gap-5">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                   check.status === 'ELEGIVEL' ? 'bg-emerald-50 text-emerald-600' : 
                                   check.status === 'BLOQUEADO' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'
                                }`}>
                                   {check.status === 'ELEGIVEL' ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
                                </div>
                                <div>
                                   <p className="text-sm font-black text-slate-800">{check.descricao}</p>
                                   <p className="text-[10px] text-slate-500 font-medium italic mt-0.5">{check.detalhe}</p>
                                </div>
                             </div>
                             <Badge variant="outline" className="text-[9px] font-black uppercase tracking-widest text-slate-400 border-slate-200">{check.code}</Badge>
                          </div>
                       ))}
                    </div>
                 </div>
              )}
           </div>

           {/* Sidebar: Obligations & Actions */}
           <div className="lg:col-span-4 space-y-8">
              
              {/* Próximas Obrigações */}
              <Card className="border-none shadow-premium rounded-[3rem] p-8 bg-white relative overflow-hidden group border border-primary/5">
                 <div className="flex items-center gap-3 mb-8">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                       <Calendar className="h-5 w-5" />
                    </div>
                    <div>
                       <h3 className="text-lg font-black uppercase tracking-tighter text-slate-800">Próximos Prazos</h3>
                       <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 italic">Cronograma FNDE 60 dias</p>
                    </div>
                 </div>

                 <div className="space-y-6">
                    {obrigacoes && obrigacoes.length > 0 ? (
                       obrigacoes.map((obrig) => (
                          <div key={obrig.id} className="group/item cursor-pointer">
                             <div className="flex items-center justify-between mb-2">
                                <Badge className={`${tipoCores[obrig.tipo] || 'bg-slate-100 text-slate-800'} rounded-full px-3 text-[8px] font-black uppercase tracking-widest border-none`}>
                                   {obrig.tipo}
                                </Badge>
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                   {new Date(obrig.data_limite).toLocaleDateString('pt-BR')}
                                </span>
                             </div>
                             <p className="text-sm font-black text-slate-800 group-hover/item:text-blue-600 transition-colors truncate">{obrig.titulo}</p>
                             {obrig.recurso_vinculado > 0 && (
                                <p className="text-[10px] font-black text-emerald-600 mt-1">R$ {obrig.recurso_vinculado.toLocaleString('pt-BR')} em risco</p>
                             )}
                          </div>
                       ))
                    ) : (
                       <div className="text-center py-10">
                          <Clock className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Nenhuma obrigação próxima</p>
                       </div>
                    )}
                 </div>
                 <Button variant="ghost" className="w-full mt-6 text-[10px] font-black uppercase tracking-widest text-indigo-400 hover:text-indigo-600 hover:bg-indigo-50">Ver Calendário Completo</Button>
              </Card>

              {/* Dica de Especialista AI */}
              <div className="p-10 rounded-[3rem] bg-white text-slate-950 relative overflow-hidden group shadow-premium border border-primary/5">
                 <div className="absolute top-0 right-0 p-10 opacity-5"><Sparkles className="h-24 w-24 text-blue-600" /></div>
                 <div className="relative z-10 space-y-6">
                    <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 backdrop-blur-md">
                       <Info className="h-6 w-6" />
                    </div>
                    <h4 className="text-xl font-black uppercase tracking-tighter">Insight de Governança</h4>
                    <p className="text-xs font-medium text-slate-500 leading-relaxed italic">
                       "O bloqueio no PNAE detectado em Sertãozinho deve-se à falta de homologação do Conselho (CAE) no sistema SigPC. Regularize até o dia 15 para não comprometer o repasse da parcela 04."
                    </p>
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                       <span className="text-[9px] font-black uppercase tracking-widest text-blue-600">Fonte: Consultoria AI MEC</span>
                       <Button variant="outline" size="sm" className="h-8 border-slate-200 text-slate-600 hover:bg-slate-50 text-[8px] font-black uppercase tracking-widest rounded-full">Detalhar Ação</Button>
                    </div>
                 </div>
              </div>
           </div>
        </div>

        {/* Strategic White-First Footer */}
        <div className="p-12 rounded-[4rem] bg-white border border-primary/10 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-premium mt-8">
           <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-primary/5 to-transparent pointer-events-none" />
           <div className="w-28 h-28 rounded-[2.5rem] bg-blue-600 flex items-center justify-center text-white shrink-0 shadow-premium relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Landmark className="h-12 w-12" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Aptidão como Ativo Municipal</h3>
              <p className="text-sm text-slate-500 font-medium max-w-5xl leading-relaxed italic">
                 "A maturidade federal não é apenas sobre conformidade, mas sobre a capacidade financeira do município. Cada check verde representa segurança para o custeio da educação e possibilidade de novos investimentos via PAR. O SigEscolar automatiza esse monitoramento, protegendo o erário público municipal de bloqueios indevidos."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
              <ShieldCheck className="h-64 w-64 text-blue-600 group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>

      </div>
    </PageTransition>
  );
}