import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Calendar as CalendarIcon, Plus, FileDown, Clock, MapPin, Sparkles, Database, LayoutDashboard, Zap, Globe } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { PageTransition } from "@/components/ui/page-transition";
import QueryStateHandler from "@/components/QueryStateHandler";
import { MOCK_CALENDAR_EVENTS } from "@/lib/mockData";
import { brazilApiService, type Holiday } from "@/services/gov/brazilApiService";
import { cn } from "@/lib/utils";

interface InternalEvent {
  id: string;
  title: string;
  date: string;
  type: string;
  location?: string;
  is_holiday: boolean;
}

export default function CalendarioPage() {
  const currentYear = new Date().getFullYear();

  const { data: events, isLoading, isError, error, refetch } = useQuery<InternalEvent[]>({
    queryKey: ["calendar-events", currentYear],
    queryFn: async () => {
      // 1. Local Events (Supabase)
      const { data: localData } = await supabase.from("calendar_events").select("*").order("event_date");
      
      // 2. National Holidays (BrazilAPI)
      const holidays = await brazilApiService.getHolidays(currentYear);
      
      // Normalização
      const normalizedLocal: InternalEvent[] = (localData || []).map((e: any) => ({
        id: e.id,
        title: e.title,
        date: e.event_date,
        type: e.event_type,
        location: e.location || "Unidade Escolar",
        is_holiday: e.is_holiday
      }));

      const normalizedHolidays: InternalEvent[] = (holidays || []).map((h: Holiday, idx: number) => ({
        id: `holiday-${idx}`,
        title: h.name,
        date: h.date,
        type: "Feriado",
        location: "Nacional",
        is_holiday: true
      }));

      const normalizedMocks: InternalEvent[] = MOCK_CALENDAR_EVENTS.map((e: any) => ({
        id: e.id,
        title: e.title,
        date: e.event_date,
        type: e.event_type,
        location: e.location || "Unidade Escolar",
        is_holiday: e.is_holiday
      }));

      const allEvents = [...normalizedLocal, ...normalizedHolidays];
      
      if (allEvents.length === 0) return normalizedMocks;

      return allEvents.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    },
  });

  const handleExportPdf = () => { window.print(); };
  const handleExportCsv = () => { console.log("Exporting CSV..."); };

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">
        
        {/* Quantum Black Header Section */}
        <div className="bg-slate-950 rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-white/5">
           <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-[0_0_50px_rgba(100,50,255,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <CalendarIcon className="h-10 w-10 animate-pulse" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-primary/20 text-primary border-primary/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Agenda Oficial SME
                 </Badge>
                 <span className="h-1 w-1 rounded-full bg-white/20" />
                 <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2 cursor-pointer">
                           <Globe className="h-3 w-3 animate-pulse" /> BrazilAPI Sincronizado
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent className="bg-slate-900 border-none text-[9px] font-black uppercase tracking-widest text-white">
                        Feriados nacionais atualizados via BrazilAPI
                      </TooltipContent>
                    </Tooltip>
                 </TooltipProvider>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-white">
                 Calendário <span className="italic">Escolar Integrado</span>
              </h1>
              <p className="text-sm text-white/80 font-medium max-w-2xl leading-relaxed italic">
                 Gestão unificada de dias letivos, feriados e eventos pedagógicos da rede municipal de Santa Quitéria.
              </p>
           </div>

           <div className="flex items-center gap-3 relative z-10">
              <TooltipProvider>
                <div className="flex items-center gap-3 bg-white/5 p-2 rounded-2xl border border-white/10 backdrop-blur-md">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" onClick={handleExportPdf} className="h-10 w-10 text-white hover:bg-white/10 rounded-xl">
                        <FileDown className="h-5 w-5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-900 border-white/10 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2">
                       Exportar PDF
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" onClick={handleExportCsv} className="h-10 w-10 text-white hover:bg-white/10 rounded-xl">
                        <Database className="h-5 w-5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-900 border-white/10 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2">
                       Exportar CSV
                    </TooltipContent>
                  </Tooltip>
                </div>
              </TooltipProvider>

              <Button className="h-12 bg-primary text-white hover:bg-primary/90 px-8 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-primary/20 transition-all active:scale-95">
                 <Plus className="h-4 w-4 mr-2" /> Novo Evento
              </Button>
           </div>
           
           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-white/[0.02] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <QueryStateHandler isLoading={isLoading} isError={isError} error={error} onRetry={refetch}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 px-4 md:px-0">
             {events?.map((event: InternalEvent) => (
                <Card key={event.id} className="border-primary/5 shadow-xl bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden group hover:scale-[1.02] transition-all">
                   <div className="p-8">
                      <div className="flex items-center justify-between mb-6">
                         <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary group-hover:rotate-12 transition-transform">
                            <Clock className="h-6 w-6" />
                         </div>
                         <Badge className={cn(
                            "rounded-full px-3 py-1 font-black text-[9px] uppercase tracking-widest border-none",
                            event.is_holiday ? "bg-rose-500 text-white" : "bg-primary text-white"
                         )}>
                            {event.type}
                         </Badge>
                      </div>
                      <h3 className="text-sm font-black uppercase tracking-tight mb-2 leading-tight">{event.title}</h3>
                      <div className="flex flex-col gap-2 mt-4">
                         <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                            <CalendarIcon className="h-3.5 w-3.5 text-primary/50" />
                            {new Date(event.date).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}
                         </div>
                         {event.location && (
                           <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                              <MapPin className="h-3.5 w-3.5 text-primary/50" />
                              {event.location}
                           </div>
                         )}
                      </div>
                   </div>
                </Card>
             ))}
          </div>
        </QueryStateHandler>

        {/* Strategic Footer Insight */}
        <div className="p-12 rounded-[4rem] bg-slate-950 border border-white/5 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-2xl mt-12">
           <div className="w-28 h-28 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Zap className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-white tracking-tighter uppercase mb-2">Engajamento Pedagógico</h3>
              <p className="text-sm text-white/40 font-medium max-w-4xl leading-relaxed italic">
                 "O calendário escolar é a espinha dorsal do planejamento pedagógico. Ao centralizar eventos e feriados, garantimos que todas as unidades escolares sigam o mesmo ritmo letivo, otimizando o transporte escolar, a distribuição de merenda e as metas de ensino do município."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-20 pointer-events-none">
              <LayoutDashboard className="h-64 w-64 text-primary group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>
    </PageTransition>
  );
}
