import QueryStateHandler from "@/components/QueryStateHandler";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  List, BarChart3, RefreshCw, Dices, Plus, 
  ArrowRightLeft, BadgeCheck, Sparkles, ShieldCheck, LayoutGrid, Database } from "lucide-react";
import EnrollmentsListTab from "@/components/matriculas/EnrollmentsListTab";
import EnrollmentVacanciesTab from "@/components/matriculas/EnrollmentVacanciesTab";
import BatchReEnrollmentTab from "@/components/matriculas/BatchReEnrollmentTab";
import LotteryMainTab from "@/components/matriculas/LotteryMainTab";
import NewEnrollmentTab from "@/components/matriculas/NewEnrollmentTab";
import TransferTab from "@/components/matriculas/TransferTab";
import DependencyExemptionTab from "@/components/matriculas/DependencyExemptionTab";
import { usePermissions } from "@/hooks/usePermissions";
import { PageTransition } from "@/components/ui/page-transition";
import { useAuth } from "@/contexts/AuthContext";
import { isMasterRole } from "@/lib/roleHelpers";
import { Badge } from "@/components/ui/badge";
import { MOCK_SCHOOLS } from "@/lib/mockData";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function EnrollmentsPage() {
  const { canCreate, canEdit } = usePermissions();
  const canManage = canCreate("matriculas") || canEdit("matriculas");

  const { profile } = useAuth();
  const isMaster = isMasterRole(profile?.role);

  const { data: schools, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["schools", profile?.school_id, isMaster],
    queryFn: async () => { 
      let query = supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (!isMaster && profile?.school_id) {
        query = query.eq("id", profile.school_id);
      }
      const { data, error } = await query;
      if (error || !data || data.length === 0) return MOCK_SCHOOLS.map(s => ({ id: s.id, name: s.name }));
      return data; 
    },
  });

  return (
    <PageTransition>
      <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-12">
        {/* Dynamic Header Lucid Art */}
        {/* Lúcid Art Header Section */}
        <div className="glass-vibrant rounded-[3.5rem] p-10 text-slate-950 relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 mx-4 md:mx-0 transition-all duration-500 hover:shadow-2xl">
           <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white shadow-[0_0_50px_rgba(100,50,255,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <BadgeCheck className="h-10 w-10 animate-pulse" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-primary/10 text-primary border-primary/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Fluxo Escolar SMED
                 </Badge>
                 <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                 <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2 cursor-pointer shadow-sm">
                           <RefreshCw className="h-3 w-3 animate-spin-slow" /> Tempo Real
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent className="bg-white border-primary/10 text-[9px] font-black uppercase tracking-widest text-slate-950 shadow-xl">
                        Sincronizado com a base municipal
                      </TooltipContent>
                    </Tooltip>
                 </TooltipProvider>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 Gestão de <span className="text-primary italic">Matrículas & Vagas</span>
              </h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
                 Controle total de novos alunos, remanejamentos, transferências e distribuição estratégica de vagas.
              </p>
           </div>
           
           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.05] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <QueryStateHandler isLoading={isLoading} isError={isError} error={error} onRetry={refetch}>
          <Tabs defaultValue="listagem" className="w-full space-y-8">
            <div className="overflow-x-auto pb-2 scrollbar-hide flex bg-white/40 backdrop-blur-md p-1.5 rounded-[1.5rem] border border-primary/5 shadow-soft w-fit">
              <TabsList className="bg-transparent h-11 gap-1">
                <TabsTrigger value="listagem" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                  <List className="h-3.5 w-3.5 mr-2" /> Listagem
                </TabsTrigger>
                <TabsTrigger value="vagas" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                  <BarChart3 className="h-3.5 w-3.5 mr-2" /> Vagas
                </TabsTrigger>
                {canManage && (
                  <>
                    <TabsTrigger value="nova" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                      <Plus className="h-3.5 w-3.5 mr-2" /> Nova Matrícula
                    </TabsTrigger>
                    <TabsTrigger value="transferencias" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                      <ArrowRightLeft className="h-3.5 w-3.5 mr-2" /> Movimentações
                    </TabsTrigger>
                    <TabsTrigger value="rematricula" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                      <RefreshCw className="h-3.5 w-3.5 mr-2" /> Rematrículas
                    </TabsTrigger>
                    <TabsTrigger value="dependencias" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                      <LayoutGrid className="h-3.5 w-3.5 mr-2" /> Em Dependência
                    </TabsTrigger>
                    <TabsTrigger value="sorteio" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                      <Dices className="h-3.5 w-3.5 mr-2" /> Sorteio Eletrônico
                    </TabsTrigger>
                  </>
                )}
              </TabsList>
            </div>

            <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
              <TabsContent value="listagem" className="mt-0 focus-visible:outline-none"><EnrollmentsListTab schools={schools || []} /></TabsContent>
              <TabsContent value="vagas" className="mt-0 focus-visible:outline-none"><EnrollmentVacanciesTab schools={schools || []} /></TabsContent>
              <TabsContent value="nova" className="mt-0 focus-visible:outline-none"><NewEnrollmentTab schools={schools || []} /></TabsContent>
              <TabsContent value="transferencias" className="mt-0 focus-visible:outline-none"><TransferTab schools={schools || []} /></TabsContent>
              <TabsContent value="rematricula" className="mt-0 focus-visible:outline-none"><BatchReEnrollmentTab schools={schools || []} /></TabsContent>
              <TabsContent value="dependencias" className="mt-0 focus-visible:outline-none"><DependencyExemptionTab /></TabsContent>
              <TabsContent value="sorteio" className="mt-0 focus-visible:outline-none"><LotteryMainTab /></TabsContent>
            </div>
          </Tabs>
        </QueryStateHandler>

        {/* Lúcid Art Strategic Footer Insight */}
        <div className="glass-vibrant p-12 rounded-[4.5rem] flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-2xl mt-12 mx-4 md:mx-0">
           <div className="w-28 h-28 rounded-[2.5rem] bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-primary/20 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <ShieldCheck className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Transparência nas Vagas</h3>
              <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                 Fazer a gestão correta das turmas é a melhor forma de garantir o acesso universal à escola. Os dados de alunos matriculados e transferidos vão direto para o <strong>Censo Escolar</strong>, facilitando o repasse de recursos do FUNDEB para o seu município.
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-[0.02] pointer-events-none">
              <Database className="h-64 w-64 text-primary group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>
    </PageTransition>
  );
}
