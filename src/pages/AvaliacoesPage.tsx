import { useState } from "react";
import { FileQuestion, BookOpen, BarChart3, MessageSquare, TrendingUp, Sparkles, Target } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { QuestionBankTab } from "@/components/avaliacoes/QuestionBankTab";
import { AssessmentsTab } from "@/components/avaliacoes/AssessmentsTab";
import { AssessmentResultsTab } from "@/components/avaliacoes/AssessmentResultsTab";
import { NpsSurveysTab } from "@/components/avaliacoes/NpsSurveysTab";
import { NpsResultsDashboard } from "@/components/avaliacoes/NpsResultsDashboard";
import { PageTransition } from "@/components/ui/page-transition";

export default function AvaliacoesPage() {
  const [tab, setTab] = useState("banco");

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">
        {/* White-First Header Section */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5 mx-4 md:mx-0">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <FileQuestion className="h-10 w-10 animate-pulse" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-primary/10 text-primary border-primary/10 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Central de Métricas
                 </Badge>
                 <span className="h-1 w-1 rounded-full bg-slate-200" />
                 <Badge className="bg-emerald-50 text-emerald-600 bg-opacity-10 border-emerald-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2">
                    <Target className="h-3 w-3 animate-pulse" /> Desempenho Ativo
                 </Badge>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 Avaliações <span className="text-primary italic">& NPS</span>
               </h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
                 Gestão integral de resultados pedagógicos, banco de questões e apuração de satisfação da comunidade (NPS).
              </p>
           </div>
           
           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <Tabs value={tab} onValueChange={setTab} className="w-full space-y-10">
          <div className="flex bg-white/70 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto mx-4 md:mx-0">
            <TabsList className="bg-transparent h-12 gap-1.5 min-w-max">
              <TabsTrigger value="banco" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <BookOpen className="h-3.5 w-3.5" /> Banco
              </TabsTrigger>
              <TabsTrigger value="provas" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <FileQuestion className="h-3.5 w-3.5" /> Avaliações
              </TabsTrigger>
              <TabsTrigger value="resultados" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <BarChart3 className="h-3.5 w-3.5" /> Resultados
              </TabsTrigger>
              <TabsTrigger value="nps" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <MessageSquare className="h-3.5 w-3.5" /> Disparar NPS
              </TabsTrigger>
              <TabsTrigger value="nps-dashboard" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                <TrendingUp className="h-3.5 w-3.5" /> Analytics NPS
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
             <TabsContent value="banco" className="focus-visible:outline-none"><QuestionBankTab /></TabsContent>
             <TabsContent value="provas" className="focus-visible:outline-none"><AssessmentsTab /></TabsContent>
             <TabsContent value="resultados" className="focus-visible:outline-none"><AssessmentResultsTab /></TabsContent>
             <TabsContent value="nps" className="focus-visible:outline-none"><NpsSurveysTab /></TabsContent>
             <TabsContent value="nps-dashboard" className="focus-visible:outline-none"><NpsResultsDashboard /></TabsContent>
          </div>
        </Tabs>
      </div>
    </PageTransition>
  );
}
