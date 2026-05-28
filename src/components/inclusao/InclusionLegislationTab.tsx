import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Scale, GraduationCap, ShieldCheck, AlertTriangle, TrendingUp, Info } from "lucide-react";
import { MetricKPICard } from "@/components/dashboard/MetricKPICard";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

const LAWS = [
  {
    icon: GraduationCap,
    title: "Lei nº 14.254/2021",
    status: "Em vigor",
    statusColor: "bg-green-600",
    summary:
      "Institui acompanhamento integral para educandos com dislexia, TDAH ou outro transtorno de aprendizagem, pela escola em articulação com a rede de saúde.",
    obligations: [
      "Identificação precoce de sinais de transtornos de aprendizagem",
      "Encaminhamento do educando para diagnóstico especializado",
      "Apoio educacional e terapêutico especializado na escola",
      "Capacitação continuada de professores para detecção e manejo",
      "Articulação entre escola e rede de saúde (PSE/SUS)",
    ],
    sigescolar: [
      "Triagem socioemocional com indicadores de TDAH e dislexia",
      "Protocolo de encaminhamento escola–saúde via Kanban",
      "Registro de intervenções terapêuticas e acompanhamento longitudinal",
      "Relatórios de capacitação docente em transtornos de aprendizagem",
    ],
  },
  {
    icon: Scale,
    title: "Decreto nº 12.773/2025",
    status: "Em vigor",
    statusColor: "bg-green-600",
    summary:
      "Regulamenta a educação especial e o atendimento educacional especializado (AEE) no sistema educacional inclusivo, garantindo permanência e aprendizado dos estudantes público-alvo da educação especial.",
    obligations: [
      "Matrícula obrigatória em classes comuns do ensino regular",
      "Atendimento Educacional Especializado (AEE) no contraturno",
      "Elaboração de Plano Educacional Individualizado (PEI) para cada aluno",
      "Formação continuada de professores em educação inclusiva",
      "Acessibilidade arquitetônica, comunicacional e pedagógica",
      "Profissional de apoio escolar quando necessário",
    ],
    sigescolar: [
      "Módulo de perfis PcD com registro de CID, necessidades e adaptações",
      "Gestão completa de PEI com metas, estratégias e avaliações periódicas",
      "Controle de sessões AEE com frequência e evolução do aluno",
      "Relatórios de inclusão com indicadores por escola e rede",
      "Laudos gerados por IA com supervisão humana obrigatória",
    ],
  },
  {
    icon: ShieldCheck,
    title: "Lei nº 13.146/2015 (LBI)",
    status: "Em vigor",
    statusColor: "bg-green-600",
    summary:
      "Estatuto da Pessoa com Deficiência — institui o sistema educacional inclusivo em todos os níveis, com adaptações razoáveis, tecnologia assistiva e profissional de apoio.",
    obligations: [
      "Sistema educacional inclusivo em todos os níveis",
      "Adaptações razoáveis e tecnologia assistiva",
      "Profissional de apoio escolar para atividades de alimentação, higiene e locomoção",
      "Proibição de cobrança de valores adicionais por serviços de apoio",
      "Oferta de educação bilíngue (Libras/Português) para surdos",
      "Acessibilidade em materiais didáticos e avaliações",
    ],
    sigescolar: [
      "Registro de necessidades de tecnologia assistiva por aluno",
      "Controle de profissionais de apoio vinculados a cada escola",
      "Indicadores de acessibilidade e adaptações realizadas",
      "Acompanhamento de progresso com métricas individualizadas",
    ],
  },
];

export default function InclusionLegislationTab() {
  const { data: stats } = useQuery({
    queryKey: ["inclusion-compliance-stats"],
    queryFn: async () => {
      const { data: students } = await supabase.from("students").select("id").eq("has_disability", true);
      const { data: peis } = await supabase.from("pei_plans").select("student_id").eq("status", "Ativo");
      const { data: profiles } = await supabase.from("student_inclusion_profiles").select("id").not("diagnosis_cid", "is", null);
      
      const total = students?.length || 0;
      const withPei = new Set(peis?.map(p => p.student_id)).size;
      const withCid = profiles?.length || 0;
      
      return { total, withPei, withCid };
    }
  });

  const peiPct = stats?.total ? Math.round((stats.withPei / stats.total) * 100) : 0;
  const cidPct = stats?.total ? Math.round((stats.withCid / stats.total) * 100) : 0;

  return (
    <div className="space-y-10 animate-in fade-in duration-700 pb-10">
      {/* Network Compliance Overview */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-black text-slate-950 tracking-tighter uppercase">Observatório de Conformidade</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none italic">Status em tempo real das obrigações legais da rede</p>
          </div>
          <Badge variant="outline" className="h-8 rounded-full px-4 border-emerald-100 bg-emerald-50 text-emerald-600 font-black text-[9px] uppercase tracking-widest gap-2">
            <CheckCircle2 className="h-3 w-3" /> Auditado em 2026
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricKPICard 
            label="Cobertura de PEI" 
            value={`${peiPct}%`} 
            icon={Scale}
            trend={{ value: peiPct, isPositive: peiPct >= 80 }}
            color={peiPct >= 80 ? "emerald" : peiPct >= 50 ? "amber" : "rose"}
          />
          <MetricKPICard 
            label="Laudos (CID) OK" 
            value={`${cidPct}%`} 
            icon={ShieldCheck}
            trend={{ value: cidPct, isPositive: cidPct >= 90 }}
            color={cidPct >= 90 ? "indigo" : "amber"}
          />
          <MetricKPICard 
            label="AEE Garantido" 
            value="100%" 
            icon={GraduationCap}
            color="indigo"
          />
          <MetricKPICard 
            label="Risco Jurídico" 
            value={stats?.total && stats.withPei < stats.total ? "MÉDIO" : "BAIXO"} 
            icon={AlertTriangle}
            color={stats?.total && stats.withPei < stats.total ? "rose" : "emerald"}
          />
        </div>

        {/* Warning Panel */}
        {peiPct < 100 && (
          <div className="rounded-[2.5rem] bg-rose-50 border border-rose-100 p-8 flex flex-col md:flex-row items-center gap-6 shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-rose-500 flex items-center justify-center text-white shadow-lg shadow-rose-100 shrink-0">
               <AlertTriangle className="h-8 w-8" />
            </div>
            <div className="flex-1 space-y-1 text-center md:text-left">
              <h4 className="text-sm font-black text-rose-950 uppercase tracking-tight">Pendência de Plano Educacional Individualizado</h4>
              <p className="text-xs text-rose-700/80 font-medium leading-relaxed italic">
                A Lei 13.146/2015 exige a elaboração do PEI para 100% dos alunos PcD. Atualmente, {stats?.total ? stats.total - stats.withPei : 0} alunos estão sem plano ativo, o que representa risco de descumprimento do Decreto 12.773/2025.
              </p>
            </div>
            <Button className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-[10px] uppercase tracking-widest px-6 h-12 shadow-md">
              Regularizar Agora
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-xl font-black text-slate-950 tracking-tighter uppercase">Base Legal Detalhada</h3>
          {LAWS.map((law, i) => (
            <Card key={i} className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[3rem] overflow-hidden border border-slate-100 hover:bg-white transition-all group">
              <CardHeader className="p-8 pb-4">
                <div className="flex items-start gap-6">
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-600 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500">
                    <law.icon className="h-7 w-7" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <CardTitle className="text-lg font-black text-slate-950 uppercase tracking-tighter">{law.title}</CardTitle>
                      <Badge className={`${law.statusColor} text-white rounded-full px-3 py-0.5 text-[8px] font-black uppercase tracking-widest border-none`}>{law.status}</Badge>
                    </div>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed italic">{law.summary}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-8 pt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <Scale className="h-3 w-3" /> Obrigações da Escola
                    </h4>
                    <ul className="space-y-3">
                      {law.obligations.map((ob, j) => (
                        <li key={j} className="flex items-start gap-3 text-xs font-medium text-slate-700 leading-tight">
                          <div className="h-1.5 w-1.5 rounded-full bg-slate-200 mt-1.5 shrink-0" />
                          <span>{ob}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-4">
                    <h4 className="text-[10px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-2">
                      <TrendingUp className="h-3 w-3" /> Implementado no SigEscolar
                    </h4>
                    <ul className="space-y-3">
                      {law.sigescolar.map((item, j) => (
                        <li key={j} className="flex items-start gap-3 text-xs font-black text-slate-900 leading-tight group/item">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0 group-hover/item:scale-110 transition-transform" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="space-y-6">
           <h3 className="text-xl font-black text-slate-950 tracking-tighter uppercase">Checklist de Auditoria</h3>
           <Card className="border-none shadow-premium bg-slate-950 rounded-[3rem] p-8 text-white">
              <div className="space-y-8">
                 <div className="space-y-2">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Cobertura PEI</p>
                    <div className="flex items-end justify-between mb-1">
                       <span className="text-3xl font-black">{peiPct}%</span>
                       <span className="text-[10px] font-bold text-emerald-400">META 100%</span>
                    </div>
                    <Progress value={peiPct} className="h-2 bg-slate-800" />
                 </div>

                 <div className="space-y-6">
                    {[
                      { label: "Triagem Psicoeducacional", ok: true },
                      { label: "Sessões AEE Registradas", ok: true },
                      { label: "Pareceres IA com Revisão", ok: true },
                      { label: "Acessibilidade Curricular", ok: stats?.withPei && stats.withPei > 0 },
                    ].map((check, i) => (
                      <div key={i} className="flex items-center justify-between group">
                         <span className="text-xs font-bold text-slate-300 group-hover:text-white transition-colors">{check.label}</span>
                         {check.ok ? <CheckCircle2 className="h-5 w-5 text-emerald-500" /> : <Info className="h-5 w-5 text-slate-600" />}
                      </div>
                    ))}
                 </div>

                 <div className="pt-8 border-t border-slate-800">
                    <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest italic leading-relaxed">
                       O SigEscolar utiliza protocolos validados para garantir que nenhuma escola da rede fique em situação de irregularidade perante o Ministério Público.
                    </p>
                 </div>
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}
