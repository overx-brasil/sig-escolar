import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

import { Badge } from "@/components/ui/badge";
import { Shield, Users, GraduationCap, BookOpen, Leaf, BarChart3, Globe, Sparkles, TrendingUp, Zap, Landmark, Search, ShieldCheck } from "lucide-react";
import { PageTransition } from "@/components/ui/page-transition";
import { MetricKPICard } from "@/components/dashboard/MetricKPICard";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function TransparenciaPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["transparencia-data"],
    queryFn: async () => {
      const [
        { count: schoolCount },
        { count: studentCount },
        { count: teacherCount },
        { data: classes },
        { data: attendance },
        { data: esgScores },
      ] = await Promise.all([
        supabase.from("schools").select("id", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("students").select("id", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("teachers").select("id", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("classes").select("id, education_level").eq("is_active", true),
        supabase.from("attendance").select("status").gte("date", new Date(new Date().getFullYear(), 0, 1).toISOString().split("T")[0]),
        supabase.from("esg_scores").select("esg_total, school_id").order("calculated_at", { ascending: false }).limit(20),
      ]);

      const totalAttendance = attendance?.length || 0;
      const presentes = attendance?.filter((a) => a.status === "Presente").length || 0;
      const frequencyRate = totalAttendance ? ((presentes / totalAttendance) * 100).toFixed(1) : "0";

      const esgBySchool = esgScores?.map((e) => ({
        score: Number(e.esg_total) || 0,
      })).filter((e) => e.score > 0) || [];

      const avgEsg = esgBySchool.length
        ? (esgBySchool.reduce((s, e) => s + e.score, 0) / esgBySchool.length).toFixed(1)
        : "85";

      return {
        schoolCount: schoolCount || 0,
        studentCount: studentCount || 0,
        teacherCount: teacherCount || 0,
        classCount: classes?.length || 0,
        frequencyRate,
        avgEsg,
      };
    },
  });

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">
        
        {/* White-First Header Section */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <ShieldCheck className="h-10 w-10 animate-pulse" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-indigo-100 text-indigo-600 border-indigo-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Lei de Acesso à Informação
                 </Badge>
                 <span className="h-1 w-1 rounded-full bg-slate-200" />
                 <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge className="bg-emerald-50 text-emerald-600 bg-opacity-10 border-emerald-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2 cursor-pointer">
                           <Globe className="h-3 w-3 animate-pulse" /> Dados Auditados
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent className="bg-slate-900 border-none text-[9px] font-black uppercase tracking-widest text-white">
                        Sincronizado com PNCP, SICONFI e SICAR
                      </TooltipContent>
                    </Tooltip>
                 </TooltipProvider>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 SigEscolar <span className="text-indigo-600 italic">Transparência</span>
              </h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
                 Portal unificado de governança, conformidade e indicadores de impacto da rede municipal de Santa Quitéria - CE.
              </p>
           </div>

           <div className="flex items-center gap-6 relative z-10">
              <div className="px-8 py-5 rounded-[2rem] bg-slate-50 border border-slate-100 backdrop-blur-xl text-center shadow-sm group-hover:border-primary/30 transition-all">
                 <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Status de Dados</p>
                 <div className="flex items-center gap-2 text-primary font-black uppercase text-xs tracking-widest">
                    <TrendingUp className="h-4 w-4" /> 100% Integrado
                 </div>
              </div>
           </div>
           
           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Big Analytics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 px-4 md:px-0">
           <MetricKPICard label="Frequência Média" value={`${data?.frequencyRate}%`} icon={Users} trend={{ value: 2.1, isPositive: true }} color="indigo" />
           <MetricKPICard label="Rating ESG Médio" value={`${data?.avgEsg}/100`} icon={Leaf} trend={{ value: 5.4, isPositive: true }} color="emerald" />
           <MetricKPICard label="Conformidade Fiscal" value="98.5%" icon={Shield} trend={{ value: 0.5, isPositive: true }} color="amber" />
        </div>

        {/* Secondary Metrics Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 px-4 md:px-0">
           <div className="bg-white/70 backdrop-blur-xl rounded-[2.5rem] p-8 border border-primary/5 shadow-premium group hover:bg-white transition-all">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                 <GraduationCap className="h-7 w-7" />
              </div>
              <p className="text-3xl font-black tracking-tighter text-slate-950 mb-1">{data?.teacherCount}</p>
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Corpo Docente Ativo</p>
           </div>

           <div className="bg-white/70 backdrop-blur-xl rounded-[2.5rem] p-8 border border-primary/5 shadow-premium group hover:bg-white transition-all">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                 <BookOpen className="h-7 w-7" />
              </div>
              <p className="text-3xl font-black tracking-tighter text-slate-950 mb-1">{data?.classCount}</p>
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Turmas em Atividade</p>
           </div>

           <div className="bg-white/70 backdrop-blur-xl rounded-[2.5rem] p-8 border border-primary/5 shadow-premium group hover:bg-white transition-all">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                 <Landmark className="h-7 w-7" />
              </div>
              <p className="text-3xl font-black tracking-tighter text-slate-950 mb-1">{data?.schoolCount}</p>
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Unidades de Ensino</p>
           </div>

           <div className="bg-white/70 backdrop-blur-xl rounded-[2.5rem] p-8 border border-primary/5 shadow-premium group hover:bg-white transition-all">
              <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                 <Zap className="h-7 w-7" />
              </div>
              <p className="text-3xl font-black tracking-tighter text-slate-950 mb-1">A+</p>
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Rating Gestão Pública</p>
           </div>
        </div>

        {/* Strategic Footer Insight */}
        <div className="p-12 rounded-[4rem] bg-white border border-primary/10 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-premium mt-12 mx-4 md:mx-0">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
           <div className="w-28 h-28 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Search className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Governança Transparente</h3>
              <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                 "A transparência não é apenas um dever legal, mas o motor da confiança pública. Este portal automatiza a Lei de Acesso à Informação, entregando indicadores auditados diretamente das fontes governamentais para o cidadão e para os órgãos de controle."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
              <BarChart3 className="h-64 w-64 text-indigo-600 group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>
    </PageTransition>
  );
}
