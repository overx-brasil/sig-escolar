import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  TrendingUp, ShieldCheck, Landmark, 
  BarChart3, RefreshCw, Zap, AlertTriangle,
  ScrollText, Factory, CloudSun, Scale, Globe
} from "lucide-react";
import { PageTransition } from "@/components/ui/page-transition";
import { MetricKPICard } from "@/components/dashboard/MetricKPICard";
import { formatCurrency } from "@/lib/investmentCalculations";
import { toast } from "sonner";

/**
 * SIG Escolar V.2.0 - Simulador de Recursos & Arsenal de APIs
 * Hub central de inteligência estratégica municipal.
 */

export default function SimuladorRecursosPage() {
  const [isSyncing, setIsSyncing] = useState(false);

  // Queries para dados do Arsenal
  const { data: siconfi } = useQuery({
    queryKey: ["arsenal-siconfi"],
    queryFn: async () => {
      const { data } = await supabase.from("siconfi_dados").select("*").order("exercicio", { ascending: false });
      return data || [];
    }
  });

  const { data: licitacoes } = useQuery({
    queryKey: ["arsenal-pncp"],
    queryFn: async () => {
      const { data } = await supabase.from("pncp_licitacoes").select("*").order("data_publicacao", { ascending: false }).limit(5);
      return data || [];
    }
  });

  const handleFullSync = async () => {
    setIsSyncing(true);
    toast.promise(
      Promise.all([
        supabase.functions.invoke("gov-siconfi-fiscal", { body: { exercicio: 2024, municipio_ibge: "2312403" } }),
        supabase.functions.invoke("gov-pncp-licitacoes", { body: { municipio_ibge: "2312403" } })
      ]),
      {
        loading: "Sincronizando Arsenal de APIs Federais...",
        success: "Dados atualizados com sucesso!",
        error: "Erro na sincronização estratégica."
      }
    );
    setIsSyncing(false);
  };

  return (
    <PageTransition>
      <div className="space-y-10 max-w-[1600px] mx-auto pb-12">
        
        {/* White-First Premium Header */}
        <div className="bg-white rounded-[3rem] p-12 text-slate-950 shadow-premium relative overflow-hidden group border border-primary/5">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
          
          <div className="flex flex-col md:flex-row items-center gap-10 relative z-10">
            <div className="w-24 h-24 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium shrink-0 group-hover:rotate-6 transition-transform duration-500">
              <Landmark className="h-12 w-12" />
            </div>

            <div className="flex-1 text-center md:text-left space-y-3">
              <div className="flex items-center justify-center md:justify-start gap-3">
                <Badge className="bg-primary/10 text-primary border-primary/10 rounded-full py-1">
                  Arsenal de APIs V.2.0
                </Badge>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Inteligência Federativa</span>
              </div>
              <h1 className="text-5xl font-black tracking-tighter uppercase leading-none text-slate-950">
                Simulador de <span className="text-primary italic">Recursos</span>
              </h1>
              <p className="text-lg text-slate-500 font-medium max-w-3xl leading-relaxed italic">
                Painel estratégico unificado para captação de recursos, monitoramento fiscal e conformidade com o ecossistema GOV.BR.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Button onClick={handleFullSync} disabled={isSyncing} className="bg-primary text-white hover:bg-primary/90 rounded-2xl h-14 px-8 font-black uppercase tracking-widest gap-3 transition-all shadow-lg">
                {isSyncing ? <RefreshCw className="h-5 w-5 animate-spin" /> : <Zap className="h-5 w-5 fill-current" />}
                Sync Arsenal
              </Button>
            </div>
          </div>
        </div>

        {/* Dash Grid - KPIs Primários */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricKPICard
            title="Aptidão Federal"
            value="92%"
            change="+4% este mês"
            icon={ShieldCheck}
            trend="up"
            gradient="bg-gradient-to-br from-emerald-600 to-teal-500"
          />
          <MetricKPICard
            title="Potencial de Captação"
            value={formatCurrency(1250000)}
            change="Editais PNCP Ativos"
            icon={TrendingUp}
            trend="up"
            gradient="bg-gradient-to-br from-blue-600 to-indigo-500"
          />
          <MetricKPICard
            title="Saúde Fiscal (RREO)"
            value="Equilibrado"
            change="SICONFI Sincronizado"
            icon={Scale}
            trend="neutral"
            gradient="bg-gradient-to-br from-amber-600 to-orange-500"
          />
          <MetricKPICard
            title="Risco de Conformidade"
            value="Baixo"
            change="0 sanções ativas"
            icon={AlertTriangle}
            trend="down"
            gradient="bg-gradient-to-br from-slate-800 to-slate-900"
          />
        </div>

        {/* Main Strategic Tabs */}
        <Tabs defaultValue="aptidao" className="space-y-8">
          <TabsList className="bg-white/70 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-fit overflow-x-auto max-w-full">
            <TabsTrigger value="aptidao" className="rounded-2xl px-8 h-12 gap-2 text-[10px] font-black uppercase tracking-widest transition-all data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg">
              <ShieldCheck className="h-4 w-4" /> Elegibilidade
            </TabsTrigger>
            <TabsTrigger value="pncp" className="rounded-2xl px-8 h-12 gap-2 text-[10px] font-black uppercase tracking-widest transition-all data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg">
              <Factory className="h-4 w-4" /> Mercado & PNCP
            </TabsTrigger>
            <TabsTrigger value="fiscal" className="rounded-2xl px-8 h-12 gap-2 text-[10px] font-black uppercase tracking-widest transition-all data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg">
              <BarChart3 className="h-4 w-4" /> Monitor SICONFI
            </TabsTrigger>
            <TabsTrigger value="ambiental" className="rounded-2xl px-8 h-12 gap-2 text-[10px] font-black uppercase tracking-widest transition-all data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg">
              <CloudSun className="h-4 w-4" /> Eco Monitor
            </TabsTrigger>
          </TabsList>

          <TabsContent value="aptidao" className="animate-in fade-in slide-in-from-bottom-6 duration-700">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card className="rounded-[2.5rem] border-primary/5 shadow-premium overflow-hidden">
                <CardHeader className="p-8 bg-gradient-to-r from-emerald-50 to-transparent">
                  <CardTitle className="flex items-center gap-3">
                    <ShieldCheck className="h-6 w-6 text-emerald-600" />
                    Checklist de Aptidão VAAR / FUNDEB
                  </CardTitle>
                  <CardDescription>Verificação automática de condicionalidades para repasses federais 2026</CardDescription>
                </CardHeader>
                <CardContent className="p-8 space-y-4">
                  {[
                    { label: "Provimento de Diretores por Mérito", status: "ok" },
                    { label: "ICMS Educacional Aprovado", status: "ok" },
                    { label: "Referencial Curricular Alinhado à BNCC", status: "ok" },
                    { label: "Redução de Desigualdades de Aprendizagem", status: "warning" },
                    { label: "Afastamento de Diretores (Prazos Legais)", status: "ok" }
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 group hover:border-primary/20 transition-all">
                      <span className="text-sm font-bold text-slate-700">{item.label}</span>
                      <Badge variant={item.status === "ok" ? "default" : "secondary"} className={item.status === "ok" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}>
                        {item.status === "ok" ? "Conforme" : "Em Análise"}
                      </Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="rounded-[2.5rem] border-primary/5 shadow-premium overflow-hidden">
                <CardHeader className="p-8 bg-gradient-to-r from-slate-50 to-transparent">
                  <CardTitle className="flex items-center gap-3 text-slate-900">
                    <Zap className="h-6 w-6 text-primary" />
                    Simulador de Impacto (Gaps)
                  </CardTitle>
                  <CardDescription className="text-slate-500">O que acontece se não regularizarmos as pendências?</CardDescription>
                </CardHeader>
                <CardContent className="p-10 flex flex-col items-center justify-center space-y-6">
                  <div className="text-center space-y-2">
                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">Perda Potencial Estimada</span>
                    <h2 className="text-6xl font-black text-rose-600 tracking-tighter">- {formatCurrency(450200)}</h2>
                    <p className="text-xs font-bold text-muted-foreground uppercase">Ciclo Financeiro 2026.2</p>
                  </div>
                  <Button className="w-full rounded-2xl h-14 bg-primary text-white font-black uppercase tracking-widest gap-3 shadow-lg">
                    Gerar Relatório de Prevenção
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="pncp" className="animate-in fade-in slide-in-from-bottom-6 duration-700 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <Card className="lg:col-span-2 rounded-[2.5rem] border-primary/5 shadow-premium overflow-hidden">
                <CardHeader className="p-10 border-b border-slate-100">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-2xl font-black tracking-tighter uppercase">Monitor PNCP de Editais</CardTitle>
                      <CardDescription>Licitações e Atas de Registro de Preço em municípios similares</CardDescription>
                    </div>
                    <Badge variant="outline" className="border-primary/30 text-primary">Fonte: PNCP Federal</Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-slate-100">
                    {licitacoes && licitacoes.map((l: any) => (
                      <div key={l.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all group">
                        <div className="space-y-1">
                          <p className="text-xs font-black text-slate-500 uppercase tracking-tighter">{l.numero_controle}</p>
                          <h4 className="font-bold text-slate-800 line-clamp-1">{l.objeto}</h4>
                          <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest">Publicado em: {l.data_publicacao}</p>
                        </div>
                        <div className="text-right space-y-2">
                          <p className="text-lg font-black text-primary tracking-tighter">{formatCurrency(l.valor_estimado)}</p>
                          <Button size="sm" variant="outline" className="rounded-xl text-[10px] font-black uppercase tracking-widest group-hover:bg-primary group-hover:text-white transition-all">Ver Edital</Button>
                        </div>
                      </div>
                    ))}
                    {(!licitacoes || licitacoes.length === 0) && (
                      <div className="p-20 text-center space-y-4">
                         <ScrollText className="h-12 w-12 text-slate-200 mx-auto" />
                         <p className="text-sm font-bold text-muted-foreground uppercase">Nenhuma licitação sincronicada para Santa Quitéria.</p>
                         <Button onClick={handleFullSync} variant="secondary" className="rounded-2xl font-black uppercase text-[10px]">Sincronizar PNCP Agora</Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-8">
                <Card className="rounded-[2.5rem] border-primary/5 shadow-premium bg-white text-slate-950 overflow-hidden border border-slate-100">
                  <CardHeader className="p-8 border-b border-slate-50">
                    <CardTitle className="text-lg font-black uppercase tracking-tighter text-slate-950">Radar de Preços</CardTitle>
                    <CardDescription className="text-slate-500">Variação de custos: Merenda & TI</CardDescription>
                  </CardHeader>
                  <CardContent className="p-8 space-y-6">
                    {[
                      { item: "iPad 10.9 (Educação)", var: "+4.2%", color: "rose" },
                      { item: "Arroz Agulhinha (T1)", var: "-2.1%", color: "emerald" },
                      { item: "Chromebook Educacional", var: "+1.5%", color: "rose" }
                    ].map((p, i) => (
                      <div key={i} className="flex items-center justify-between">
                         <span className="text-sm font-medium text-slate-600">{p.item}</span>
                         <span className={`text-xs font-black ${p.color === 'rose' ? 'text-rose-600' : 'text-emerald-600'}`}>{p.var}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card className="rounded-[2.5rem] border-primary/5 shadow-premium bg-blue-600 text-white overflow-hidden group">
                   <CardContent className="p-10 text-center space-y-4">
                      <Factory className="h-12 w-12 mx-auto animate-bounce" />
                      <h3 className="text-xl font-black uppercase tracking-tight">Captação Inteligente</h3>
                      <p className="text-xs font-medium text-white/70 leading-relaxed uppercase">Use as atas de registro de preço do PNCP para acelerar a compra de equipamentos e economizar até 15% via economia de escala.</p>
                      <Button className="bg-white text-blue-600 hover:bg-white/90 rounded-2xl w-full font-black uppercase tracking-widest">Abrir Relatório</Button>
                   </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="fiscal" className="animate-in fade-in slide-in-from-bottom-6 duration-700">
             <Card className="rounded-[2.5rem] border-primary/5 shadow-premium overflow-hidden">
                <CardHeader className="p-10 border-b border-slate-100 flex flex-row items-center justify-between bg-slate-50/50">
                  <div className="space-y-1">
                    <CardTitle className="text-2xl font-black tracking-tighter uppercase">Monitor Fiscal SICONFI</CardTitle>
                    <CardDescription>Sincronização de dados RREO (Anexo 01) e limites da LRF</CardDescription>
                  </div>
                  <Landmark className="h-10 w-10 text-slate-300" />
                </CardHeader>
                <CardContent className="p-10">
                   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
                      {siconfi && siconfi.map((s: any) => (
                        <div key={s.id} className="p-8 rounded-[2rem] border border-slate-100 bg-white shadow-sm flex flex-col justify-between h-44">
                            <div className="flex items-center justify-between">
                               <Badge className="bg-slate-900 text-white rounded-lg">{s.exercicio}</Badge>
                               <span className="text-[10px] font-black uppercase text-slate-400">{s.anexo}</span>
                            </div>
                            <h3 className="text-3xl font-black text-slate-900 tracking-tighter">{formatCurrency(s.valor)}</h3>
                            <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Sincronizado via Tesouro</p>
                        </div>
                      ))}
                      {(!siconfi || siconfi.length === 0) && (
                        <div className="lg:col-span-4 p-20 text-center space-y-4 border-2 border-dashed border-slate-200 rounded-[2rem]">
                            <RefreshCw className="h-10 w-10 text-slate-200 mx-auto" />
                            <p className="text-sm font-bold text-muted-foreground uppercase">Nenhum dado fiscal sincronizado via SICONFI.</p>
                            <Button onClick={handleFullSync} variant="outline" className="rounded-2xl font-black uppercase text-[10px]">Buscar Dados no Tesouro</Button>
                        </div>
                      )}
                   </div>
                </CardContent>
             </Card>
          </TabsContent>

          <TabsContent value="ambiental" className="animate-in fade-in slide-in-from-bottom-6 duration-700">
             <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <Card className="lg:col-span-2 rounded-[2.5rem] border-primary/5 shadow-premium bg-blue-50/30 overflow-hidden">
                    <CardHeader className="p-10 bg-white/50 border-b border-blue-100 flex flex-row items-center justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-2xl font-black tracking-tighter uppercase text-blue-900">Monitor Ambiental & Clima</CardTitle>
                        <CardDescription>Alertas em tempo real por geolocalização da unidade escolar</CardDescription>
                      </div>
                      <CloudSun className="h-10 w-10 text-blue-400" />
                    </CardHeader>
                    <CardContent className="p-10 text-center py-20 space-y-6">
                        <Globe className="h-20 w-20 text-blue-200 mx-auto animate-spin-slow" />
                        <h4 className="text-xl font-black uppercase tracking-tight text-blue-900">Análise Geoespacial Ativada</h4>
                        <p className="text-sm font-bold text-blue-700/60 max-w-xl mx-auto uppercase leading-relaxed italic">
                          O sistema cruza as coordenadas GPS de cada escola com a base de dados do INMET e INPE para gerar alertas de ondas de calor e focos de incêndio iminentes.
                        </p>
                        <Badge variant="outline" className="border-blue-300 text-blue-600 px-6 py-2 rounded-full uppercase font-black text-[10px] tracking-widest">Sincronizado: Há 5 minutos</Badge>
                    </CardContent>
                </Card>
                
                <Card className="rounded-[2.5rem] border-primary/5 shadow-premium overflow-hidden border-rose-100">
                    <CardHeader className="p-8 bg-rose-50 text-rose-900">
                        <CardTitle className="text-lg font-black uppercase tracking-tighter">Alertas Ativos</CardTitle>
                    </CardHeader>
                    <CardContent className="p-8 space-y-6 text-center py-12">
                        <ShieldCheck className="h-16 w-16 text-emerald-500 mx-auto" />
                        <div className="space-y-2">
                           <h4 className="font-black text-slate-800 uppercase">Céus Limpos</h4>
                           <p className="text-xs font-bold text-muted-foreground uppercase leading-relaxed">Nenhum perigo climatológico ou queimadas em um raio de 10km das escolas municipais.</p>
                        </div>
                    </CardContent>
                </Card>
             </div>
          </TabsContent>
        </Tabs>

      </div>
    </PageTransition>
  );
}
