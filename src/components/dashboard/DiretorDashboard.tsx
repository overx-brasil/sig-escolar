import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";

import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import QualityIndexCard from "@/components/dashboard/QualityIndexCard";
import AcademicYearFilter from "@/components/dashboard/AcademicYearFilter";
import { useDiretorDashboard } from "@/hooks/useDiretorDashboard";
import DropoutRiskCard from "@/components/dashboard/DropoutRiskCard";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSchoolSelector } from "@/hooks/useSchoolSelector";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Building2, AlertTriangle, Megaphone, Utensils, PiggyBank,
  ArrowRight, Search, ShieldCheck, Sparkles, LineChart
} from "lucide-react";
import { PageTransition } from "@/components/ui/page-transition";

function StatusBadge({ value }: { value: number | null }) {
  if (value === null) return <Badge variant="secondary" className="rounded-full px-2 py-0 h-5 text-[10px] font-black">N/A</Badge>;
  const isGood = value >= 90;
  const isWarning = value >= 75 && value < 90;
  
  return (
    <Badge className={cn(
      "rounded-full px-2 py-0 h-5 text-[10px] font-black border-none",
      isGood ? "bg-emerald-500/10 text-emerald-600" : 
      isWarning ? "bg-amber-500/10 text-amber-600" : "bg-rose-500/10 text-rose-600"
    )}>
      {value}%
    </Badge>
  );
}

export default function DiretorDashboard() {
  const { school, profile } = useAuth();
  const navigate = useNavigate();
  const [academicYear, setAcademicYear] = useState(new Date().getFullYear());
  const { isMaster, schools, selectedSchoolId, setSelectedSchoolId, effectiveSchoolId } = useSchoolSelector();
  const schoolId = effectiveSchoolId;

  const {
    enrolledCount, classesCount, teachersCount,
    todayAttendance, monthAttendance,
    classeAttendance, comunicados, alertas,
    merendaInfo, financeiro, isLoading,
    frequencyTrend, enrolledTrend,
  } = useDiretorDashboard(schoolId, academicYear);

  return (
    <PageTransition>
      <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-12">
        {/* Superior Header Lucid Art */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
               <Building2 className="h-6 w-6 text-primary" /> Governança Quântica
            </h1>
            <p className="text-sm font-bold text-muted-foreground flex items-center gap-2">
               {school?.name || schools?.find(s => s.id === schoolId)?.name || "Unidade Escolar"}
               <Badge className="bg-primary/5 text-primary border-none rounded-full px-2 py-0 h-5 text-[10px] font-black uppercase tracking-widest">
                  Frequência {academicYear}
               </Badge>
            </p>
          </div>
          
          <div className="flex items-center gap-4">
             {isMaster && (
               <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-2xl border border-primary/5 shadow-premium">
                  <Select value={selectedSchoolId} onValueChange={setSelectedSchoolId}>
                    <SelectTrigger className="w-64 h-9 border-none bg-transparent hover:bg-white/40 focus:ring-0 text-[11px] font-black uppercase tracking-widest px-4">
                      <SelectValue placeholder="Alternar Unidade" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                      {schools?.map((s) => (
                        <SelectItem key={s.id} value={s.id} className="text-xs font-bold">{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
               </div>
             )}
             <AcademicYearFilter value={academicYear} onChange={setAcademicYear} />
          </div>
        </div>

        {!schoolId ? (
          <Card className="border-dashed border-primary/20 bg-primary/[0.02] rounded-[2.5rem] overflow-hidden shadow-inner translate-y-4 duration-700">
            <CardContent className="py-24 text-center text-muted-foreground flex flex-col items-center gap-4">
              <Search className="h-12 w-12 opacity-20" />
              <p className="font-black text-foreground uppercase tracking-widest text-xs">Aguardando seleção de unidade para processamento de dados.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            {/* KPI Metrics Scroller Lucid Art */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-6">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-[2rem]" />)
              ) : (
                <>
                  <MetricCard title="Alunos" value={String(enrolledCount)} icon="🎓" trend={enrolledTrend} className="bg-white/70 backdrop-blur-md border-primary/5 shadow-premium rounded-[2rem] hover:bg-white transition-all overflow-hidden" />
                  <MetricCard title="Turmas" value={String(classesCount)} icon="📚" className="bg-white/70 backdrop-blur-md border-primary/5 shadow-premium rounded-[2rem] hover:bg-white transition-all overflow-hidden" />
                  <MetricCard title="Professores" value={String(teachersCount)} icon="👨‍🏫" className="bg-white/70 backdrop-blur-md border-primary/5 shadow-premium rounded-[2rem] hover:bg-white transition-all overflow-hidden" />
                  <MetricCard title="Freq. Hoje" value={todayAttendance != null ? `${todayAttendance}%` : "—"} icon="✅" className="bg-white/70 backdrop-blur-md border-emerald-500/10 shadow-premium rounded-[2rem] hover:bg-white transition-all overflow-hidden" />
                  <MetricCard title="Freq. Mês" value={monthAttendance != null ? `${monthAttendance}%` : "—"} icon="📊" trend={frequencyTrend} className="bg-white/70 backdrop-blur-md border-emerald-500/10 shadow-premium rounded-[2rem] hover:bg-white transition-all overflow-hidden" />
                </>
              )}
            </div>

            {/* Quality Index Section Lucid Art */}
            <QualityIndexCard schoolId={schoolId} academicYear={academicYear} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
               {/* Dropout Risk Lucid Art */}
               <div className="lg:col-span-8 space-y-8">
                  <DropoutRiskCard schoolId={schoolId} />
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                     {/* Announcements Card */}
                     <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-8 overflow-hidden relative group">
                        <div className="flex items-center justify-between mb-8 relative z-10">
                           <h3 className="text-xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
                              <Megaphone className="h-6 w-6 text-primary" /> Informativos
                           </h3>
                           <button onClick={() => navigate("/comunicados")} className="text-[10px] font-black text-primary uppercase tracking-widest hover:underline underline-offset-4">Ver Mural ↗</button>
                        </div>
                        
                        <div className="space-y-4 relative z-10">
                           {comunicados.length > 0 ? comunicados.map((c: any, i: number) => (
                             <div key={i} className="flex items-center gap-4 p-3 rounded-2xl bg-white/40 border border-transparent hover:border-primary/5 hover:bg-white hover:shadow-lg transition-all cursor-pointer group/item">
                               <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary font-black text-[10px]">
                                  {c.data.split("/")[0]}
                               </div>
                               <span className="text-xs font-bold text-foreground line-clamp-1 group-hover/item:text-primary transition-colors">{c.titulo}</span>
                             </div>
                           )) : (
                             <div className="py-10 text-center opacity-30 italic text-xs font-bold">Nenhuma atualização vinculada.</div>
                           )}
                        </div>
                        <div className="absolute -right-6 -bottom-6 opacity-[0.02] pointer-events-none group-hover:scale-110 transition-transform">
                           <Megaphone className="h-32 w-32" />
                        </div>
                     </Card>

                     {/* Attendance Table Card */}
                     <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-8 overflow-hidden">
                        <h3 className="text-xl font-black text-foreground tracking-tighter uppercase mb-8 flex items-center gap-3">
                           <LineChart className="h-6 w-6 text-emerald-500" /> Fluxo de Presença
                        </h3>
                        
                        <div className="space-y-4 overflow-x-auto scrollbar-hide">
                           {classeAttendance.length > 0 ? (
                             <table className="w-full text-[11px] font-bold">
                               <thead>
                                 <tr className="text-left text-muted-foreground uppercase tracking-widest border-b border-primary/5">
                                   <th className="pb-3 font-black">Turma</th>
                                   <th className="pb-3 font-black">Presença</th>
                                   <th className="pb-3 font-black text-right">Ação</th>
                                 </tr>
                               </thead>
                               <tbody>
                                 {classeAttendance.map((t: any) => (
                                   <tr key={t.turma} className="group/row">
                                     <td className="py-3 pr-4">
                                        <div className="flex flex-col">
                                           <span className="text-foreground font-black tracking-tight">{t.turma}</span>
                                           <span className="text-[10px] text-muted-foreground opacity-60 font-bold">{t.alunos} alunos</span>
                                        </div>
                                     </td>
                                     <td className="py-3">
                                        <StatusBadge value={t.freq} />
                                     </td>
                                     <td className="py-3 text-right">
                                        <button className="h-7 w-7 rounded-lg bg-primary/5 text-primary flex items-center justify-center hover:bg-primary hover:text-white transition-all ml-auto">
                                           <ArrowRight className="h-4 w-4" />
                                        </button>
                                     </td>
                                   </tr>
                                 ))}
                               </tbody>
                             </table>
                           ) : (
                             <div className="py-10 text-center opacity-30 text-xs font-bold uppercase tracking-widest">Aguardando Diários</div>
                           )}
                        </div>
                     </Card>
                  </div>
               </div>

               {/* Side Widgets Lucid Art */}
               <div className="lg:col-span-4 space-y-8">
                  {/* Busca Ativa Metric Widget */}
                  <BuscaAtivaMetric schoolId={schoolId} />
                  
                  {/* Active Alerts Widget */}
                  <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-8 relative overflow-hidden group">
                     <h3 className="text-xl font-black text-foreground tracking-tighter uppercase mb-6 flex items-center gap-3">
                        <AlertTriangle className="h-6 w-6 text-rose-500" /> Monitor de Evasão
                     </h3>
                     
                     <div className="space-y-3">
                        {alertas.length > 0 ? alertas.map((a: any, i: number) => (
                          <div key={i} className="flex items-center justify-between p-4 rounded-3xl bg-rose-500/5 group/item hover:bg-white hover:shadow-xl hover:border-rose-500/20 border border-transparent transition-all cursor-pointer">
                             <div className="min-w-0">
                                <p className="font-black text-rose-950 text-xs truncate uppercase tracking-tight">{a.nome}</p>
                                <p className="text-[10px] font-bold text-rose-700/60 truncate">{a.turma} • {a.dias} dias ausente</p>
                             </div>
                             <ArrowRight className="h-4 w-4 text-rose-500/30 group-hover/item:translate-x-1 group-hover/item:text-rose-500 transition-all shrink-0 ml-4" />
                          </div>
                        )) : (
                          <div className="py-10 text-center flex flex-col items-center gap-3">
                             <ShieldCheck className="h-10 w-10 text-emerald-500/20" />
                             <p className="text-[10px] font-black text-emerald-600/40 uppercase tracking-widest">Rede Estabilizada</p>
                          </div>
                        )}
                     </div>
                  </Card>

                  {/* Operational Cards Grid */}
                  <div className="grid grid-cols-1 gap-6">
                     <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-8 relative overflow-hidden group hover:bg-white transition-all">
                        <div className="flex items-center justify-between mb-2 translate-y-0 group-hover:-translate-y-1 transition-transform">
                           <div className="h-12 w-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                              <Utensils className="h-6 w-6" />
                           </div>
                           <button aria-label="Gerenciar estoque de Merenda Dimensional" onClick={() => navigate("/merenda")} className="h-9 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest bg-amber-500/10 text-amber-600 border border-amber-500/5 hover:bg-amber-500 hover:text-white transition-all focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none">Estoque Quântico</button>
                        </div>
                        <h4 className="text-lg font-black text-foreground tracking-tighter uppercase mt-4">Merenda Dimensional</h4>
                        <p className="text-xs font-bold text-muted-foreground/60">{merendaInfo?.estoqueItens ?? 0} Itens Catalogados</p>
                     </Card>

                     <Card className="border-primary/5 shadow-premium bg-indigo-600/5 backdrop-blur-md rounded-[2.5rem] p-8 relative overflow-hidden group hover:bg-white transition-all">
                        <div className="flex items-center justify-between mb-2">
                           <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
                              <PiggyBank className="h-6 w-6" />
                           </div>
                           <button aria-label="Visualizar dossier de Entropia Financeira" onClick={() => navigate("/financeiro")} className="h-9 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest bg-indigo-500/10 text-indigo-600 border border-indigo-500/5 hover:bg-indigo-500 hover:text-white transition-all focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none">Dossier</button>
                        </div>
                        <h4 className="text-lg font-black text-foreground tracking-tighter uppercase mt-4">Entropia Financeira</h4>
                        <div className="mt-2 space-y-1">
                           <p className="text-sm font-black text-indigo-950">R$ {financeiro?.saldo?.toLocaleString("pt-BR") ?? "—"}</p>
                           <p className="text-[10px] font-black text-indigo-700/40 uppercase tracking-widest">Saldo Operacional</p>
                        </div>
                     </Card>
                  </div>
               </div>
            </div>

            {/* Cognitive Insight Center Lucid Art */}
            <div className="p-10 rounded-[3rem] bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent border border-primary/10 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden group shadow-inner">
               <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform">
                  <Sparkles className="h-10 w-10 animate-sparkle" />
               </div>
               <div className="space-y-1 relative z-10 text-center md:text-left">
                  <h3 className="text-xl font-black text-foreground tracking-tighter uppercase leading-none mb-2">Observatório Dimensional</h3>
                  <p className="text-sm text-muted-foreground font-medium max-w-4xl leading-relaxed italic">
                     "Pela Lei do Mentalismo, identificamos que a frequência média de <strong>{monthAttendance}%</strong> irradia uma economia operacional de R$ 2.450,00. Sinergia alcançada. Recomendada realocação de recursos."
                  </p>
               </div>
               <Sparkles className="absolute -right-12 -top-12 h-64 w-64 text-primary/5 group-hover:rotate-45 transition-transform duration-1000" />
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}

function BuscaAtivaMetric({ schoolId }: { schoolId?: string }) {
  const navigate = useNavigate();
  const { data: openCount = 0 } = useQuery({
    queryKey: ["busca-ativa-open-count", schoolId],
    enabled: !!schoolId,
    queryFn: async () => {
      const { count } = await supabase
        .from("busca_ativa_cases")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId!)
        .eq("status", "Aberto");
      return count || 0;
    },
  });

  return (
    <Card 
       className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-8 cursor-pointer group hover:bg-white transition-all overflow-hidden relative"
       onClick={() => navigate("/busca-ativa")}
    >
       <div className="flex items-center justify-between relative z-10">
          <div className="space-y-1">
             <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] leading-none mb-1">Status Protocolo</p>
             <p className="text-2xl font-black text-foreground tracking-tighter uppercase whitespace-nowrap">{openCount} Casos Abertos</p>
             <p className="text-[10px] font-bold text-rose-500/80 mt-2 flex items-center gap-1.5 uppercase tracking-widest">
                <ShieldCheck className="h-3 w-3" /> Monitoramento em tempo real
             </p>
          </div>
          <div className={cn("h-14 w-14 rounded-2xl flex items-center justify-center text-2xl shadow-xl transition-all duration-500 group-hover:rotate-12 group-hover:scale-110", 
             openCount > 0 ? "bg-rose-500/10 text-rose-500" : "bg-emerald-500/10 text-emerald-500")}>
             {openCount > 0 ? "🚨" : "🛡️"}
          </div>
       </div>
       {openCount > 0 && <div className="absolute top-0 right-0 h-1.5 w-1/2 bg-rose-500 blur-sm opacity-20" />}
    </Card>
  );
}
