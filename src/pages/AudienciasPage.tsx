import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Megaphone, Users, CalendarSync, PenTool, CheckCircle, Radio } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import LiveHearingPanel from "@/components/audiencias/LiveHearingPanel";
import HearingFormDialog from "@/components/audiencias/HearingFormDialog";
import { format } from "date-fns";

export default function AudienciasPage() {
  const [selectedHearing, setSelectedHearing] = useState<any>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: hearings, isLoading } = useQuery({
    queryKey: ["public-hearings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("public_hearings").select("*").order("data_audiencia", { ascending: false });
      if (error && error.code !== '42P01') throw error;
      return data;
    },
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-primary tracking-tight flex items-center gap-2 uppercase">
            <Megaphone className="h-8 w-8 text-rose-600" />
            Assembleias & Participação
          </h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium">
            Painel de Audiências Públicas, Lei de Responsabilidade Fiscal e Plano Municipal.
          </p>
        </div>
        
        <Button 
          onClick={() => setDialogOpen(true)}
          className="h-12 bg-primary hover:bg-primary-dark text-white rounded-xl font-black text-xs uppercase tracking-widest px-6 shadow-premium gap-2"
        >
           <PenTool className="h-4 w-4" /> Convocar Sessão
        </Button>
      </div>

      <HearingFormDialog 
        open={dialogOpen} 
        onOpenChange={setDialogOpen} 
      />

      <div className="grid grid-cols-1 gap-6">
         {isLoading ? (
            <div className="h-32 flex items-center justify-center text-muted-foreground">Aguardando diário oficial...</div>
         ) : (
            hearings?.map((hearing: any) => (
               <Card key={hearing.id} className={`border-l-4 ${hearing.status === 'realizada' ? 'border-emerald-500' : 'border-rose-500'} shadow-sm hover:shadow-md transition-shadow overflow-hidden`}>
                 <div className="flex flex-col md:flex-row justify-between h-full bg-white">
                    <div className="p-6 flex-1 space-y-4">
                       <div className="flex gap-2 items-center">
                          <Badge variant="outline" className="text-[10px] font-black uppercase tracking-widest border-slate-200 text-slate-500">{hearing.tipo?.replace(/_/g, " ")}</Badge>
                          {hearing.status === "realizada" && <Badge className="bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border-none px-3 text-[9px] uppercase tracking-widest"><CheckCircle className="h-3 w-3 mr-1" /> Homologada</Badge>}
                          {hearing.status === "agendada" && <Badge className="bg-rose-50 text-rose-600 hover:bg-rose-100 border-none px-3 text-[9px] uppercase tracking-widest animate-pulse"><Radio className="h-3 w-3 mr-1" /> Em Breve</Badge>}
                       </div>
                       
                       <div>
                          <h3 className="text-xl font-black text-indigo-950">{hearing.titulo}</h3>
                          <div className="flex gap-6 mt-2 text-sm text-slate-500 font-medium">
                             <div className="flex items-center gap-2">
                               <CalendarSync className="h-4 w-4" /> {format(new Date(hearing.data_audiencia), 'dd/MM/yyyy HH:mm')}
                             </div>
                             <div className="flex items-center gap-2 text-rose-600 font-bold bg-rose-50 px-3 py-1 rounded-lg">
                               <Users className="h-4 w-4" /> {hearing.status === 'realizada' ? hearing.quorum_presente : hearing.quorum_esperado} Pessoas
                             </div>
                          </div>
                       </div>
                    </div>

                    <div className="bg-slate-50 p-6 md:w-64 border-t md:border-t-0 md:border-l border-slate-100 flex flex-col justify-center gap-3">
                       {hearing.status === "agendada" || hearing.status === "em_andamento" ? (
                          <Button className="w-full bg-rose-600 hover:bg-rose-700 text-white shadow-premium h-12 uppercase tracking-widest text-xs font-black" onClick={() => setSelectedHearing(hearing)}>Transmissão Ao Vivo</Button>
                       ) : (
                          <Button variant="outline" className="w-full border-primary/20 text-primary hover:bg-primary/5 h-12 uppercase tracking-widest text-xs font-black">Visualizar Ata Oficial</Button>
                       )}
                    </div>
                 </div>
               </Card>
            ))
         )}
      </div>

      {selectedHearing && (
         <LiveHearingPanel 
           open={!!selectedHearing} 
           hearing={selectedHearing}
           onOpenChange={(open) => !open && setSelectedHearing(null)}
           onSuccess={() => {/* Typically refetch list */}}
         />
      )}
    </div>
  );
}
