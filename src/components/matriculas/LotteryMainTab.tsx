import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, Users, Dices, MapPin, BarChart3, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import LotteryConfigTab from "./LotteryConfigTab";
import LotteryEntriesTab from "./LotteryEntriesTab";
import LotteryExecutionTab from "./LotteryExecutionTab";
import LotteryReassignmentMap from "./LotteryReassignmentMap";
import LotteryDashboardTab from "./LotteryDashboardTab";
import { Card, CardContent, CardTitle } from "@/components/ui/card";

export default function LotteryMainTab() {
  const [configId, setConfigId] = useState<string | undefined>();

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-12">
      <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] overflow-hidden">
        <div className="p-10 bg-primary/5 border-b border-primary/10 flex items-center justify-between relative overflow-hidden group">
           <div className="flex items-center gap-8 relative z-10">
              <div className="w-20 h-20 rounded-[2rem] bg-indigo-600 flex items-center justify-center text-white shadow-xl shadow-indigo-200 shrink-0 group-hover:rotate-6 transition-transform">
                 <Trophy className="h-10 w-10 animate-sparkle" />
              </div>
              <div>
                 <CardTitle className="text-3xl font-black tracking-tighter text-indigo-950 uppercase leading-none">Sorteio Eletrônico</CardTitle>
                 <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-2 flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5" /> Algoritmo de Seleção Aleatória Homologado
                 </p>
              </div>
           </div>
           <Sparkles className="absolute -right-12 -top-12 h-48 w-48 text-indigo-500/5 group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <CardContent className="p-8 md:p-12 space-y-8">
          <Tabs defaultValue="config" className="w-full space-y-8">
            <div className="overflow-x-auto pb-2 scrollbar-hide flex bg-primary/5 backdrop-blur-md p-1.5 rounded-[1.5rem] border border-primary/5 shadow-soft w-fit mx-auto lg:mx-0">
               <TabsList className="bg-transparent h-11 gap-1">
                 <TabsTrigger value="config" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                   <Settings className="h-3.5 w-3.5 mr-2" /> Configuração
                 </TabsTrigger>
                 <TabsTrigger value="entries" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                   <Users className="h-3.5 w-3.5 mr-2" /> Inscrições
                 </TabsTrigger>
                 <TabsTrigger value="execution" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                   <Dices className="h-3.5 w-3.5 mr-2" /> Execução
                 </TabsTrigger>
                 <TabsTrigger value="map" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                   <MapPin className="h-3.5 w-3.5 mr-2" /> Mapa
                 </TabsTrigger>
                 <TabsTrigger value="dashboard" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                   <BarChart3 className="h-3.5 w-3.5 mr-2" /> Dashboard
                 </TabsTrigger>
               </TabsList>
            </div>

            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <TabsContent value="config" className="mt-0 focus-visible:outline-none">
                <LotteryConfigTab configId={configId} onConfigChange={setConfigId} />
              </TabsContent>
              <TabsContent value="entries" className="mt-0 focus-visible:outline-none">
                <LotteryEntriesTab configId={configId} />
              </TabsContent>
              <TabsContent value="execution" className="mt-0 focus-visible:outline-none">
                <LotteryExecutionTab configId={configId} />
              </TabsContent>
              <TabsContent value="map" className="mt-0 focus-visible:outline-none">
                <LotteryReassignmentMap configId={configId} />
              </TabsContent>
              <TabsContent value="dashboard" className="mt-0 focus-visible:outline-none">
                <LotteryDashboardTab configId={configId} />
              </TabsContent>
            </div>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
