import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClipboardList, BarChart3, GraduationCap, Sparkles, LayoutDashboard } from "lucide-react";
import GradesEntryTab from "@/components/notas/GradesEntryTab";
import BoletimTab from "@/components/notas/BoletimTab";
import GradesDashboardTab from "@/components/notas/GradesDashboardTab";
import { PageTransition } from "@/components/ui/page-transition";
import { Badge } from "@/components/ui/badge";

export default function GradesPage() {
  const [activeTab, setActiveTab] = useState("lancamento");

  return (
    <PageTransition>
      <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-12">
        {/* Dynamic Header Lucid Art */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
               <ClipboardList className="h-6 w-6 text-primary" /> Notas dos Alunos
            </h1>
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-muted-foreground">
                Aqui você lança as notas, confere os boletins e vê como está o aprendizado de cada um.
              </p>
              <Badge className="bg-primary/5 text-primary border-none rounded-full px-2 py-0 h-5 text-[10px] font-black uppercase tracking-widest shadow-inner">
                 Espaço do Professor
              </Badge>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-2 px-4 py-2 bg-white/40 backdrop-blur-md rounded-2xl border border-primary/5 shadow-sm">
               <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
               <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none">Período para dar notas está aberto</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-white/40 backdrop-blur-md border border-primary/5 flex items-center justify-center text-primary shadow-premium group hover:rotate-6 transition-transform">
               <Sparkles className="h-5 w-5 animate-sparkle" />
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[1.5rem] border border-primary/5 shadow-soft w-full md:w-fit overflow-x-auto scrollbar-hide">
            <TabsList className="bg-transparent h-11 gap-1">
              <TabsTrigger value="lancamento" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <ClipboardList className="h-3.5 w-3.5 mr-2" /> Lançar Notas
              </TabsTrigger>
              <TabsTrigger value="boletim" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <GraduationCap className="h-3.5 w-3.5 mr-2" /> Ver Boletins
              </TabsTrigger>
              <TabsTrigger value="dashboard" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <LayoutDashboard className="h-3.5 w-3.5 mr-2" /> Resumo do Aprendizado
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <TabsContent value="lancamento" className="focus-visible:outline-none"><GradesEntryTab /></TabsContent>
            <TabsContent value="boletim" className="focus-visible:outline-none"><BoletimTab /></TabsContent>
            <TabsContent value="dashboard" className="focus-visible:outline-none"><GradesDashboardTab /></TabsContent>
          </div>
        </Tabs>

        {/* Cognitive Footer Insight Lucid Art */}
        <div className="p-10 rounded-[3rem] bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent border border-primary/10 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden group shadow-inner mt-12">
           <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform">
              <BarChart3 className="h-10 w-10 animate-sparkle" />
           </div>
           <div className="space-y-1 relative z-10 text-center md:text-left">
              <h3 className="text-xl font-black text-foreground tracking-tighter uppercase leading-none mb-2">Avaliação de Alto Rendimento</h3>
              <p className="text-sm text-muted-foreground font-medium max-w-4xl leading-relaxed italic">
                 A precisão no registro do rendimento acadêmico é a base para a personalização do ensino. Utilize os dados de performance para identificar lacunas de aprendizagem em tempo real e orquestrar intervenções pedagógicas baseadas em evidências. A excelência educacional começa com a transparência dos resultados.
              </p>
           </div>
           <Sparkles className="absolute -right-12 -top-12 h-64 w-64 text-primary/5 group-hover:rotate-45 transition-transform duration-1000" />
        </div>
      </div>
    </PageTransition>
  );
}
