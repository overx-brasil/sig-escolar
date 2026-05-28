import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Bus, QrCode, Play, Square, 
  Users, Navigation, ChevronRight, MessageSquare, LogOut,
  Bell
} from "lucide-react";
import { format } from "date-fns";

import { QuantumBoardingHub } from "@/components/transport/QuantumBoardingHub";
import { DriverMapModule } from "@/components/driver/DriverMapModule";
import { useTransportMutations } from "@/hooks/useTransportMutations";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function DriverDashboard() {
  const { profile, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState("home");
  const [activeTrip, setActiveTrip] = useState<any>(null);
  const [selectedRoute, setSelectedRoute] = useState<any>(null);
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);

  // Queries
  const { data: assignedRoutes = [], isLoading: routesLoading } = useQuery({
    queryKey: ["driver-routes", profile?.id],
    queryFn: async () => {
      // For now, get all active routes for the same school
      const { data, error } = await supabase
        .from("transport_routes")
        .select("*, transport_vehicles(plate, model, capacity)")
        .eq("school_id", profile?.school_id || "")
        .eq("is_active", true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!profile?.school_id,
  });

  const { data: routeStudents = [] } = useQuery({
    queryKey: ["route-students-list", selectedRoute?.id],
    queryFn: async () => {
      if (!selectedRoute?.id) return [];
      const { data, error } = await supabase
        .from("transport_students")
        .select("*, students(full_name, id)")
        .eq("route_id", selectedRoute.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedRoute?.id,
  });

  const { data: tripAttendance = [], refetch: refetchAttendance } = useQuery({
    queryKey: ["trip-attendance", activeTrip?.id],
    queryFn: async () => {
      if (!activeTrip?.id) return [];
      const { data, error } = await supabase
        .from("transport_attendance")
        .select("*")
        .eq("trip_id", activeTrip.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!activeTrip?.id,
  });

  // Mutations
  const { addTrip, toggleBoardingStudent } = useTransportMutations({
    schoolId: profile?.school_id,
    profileId: profile?.id,
    routes: assignedRoutes,
    vehicles: [], // not strictly needed for toggleBoarding
    transportStudents: routeStudents,
    setStudentDialog: () => {}
  });

  const handleStartTrip = async () => {
    if (!selectedRoute) return;
    
    try {
      const now = new Date();
      const tripData = {
        route_id: selectedRoute.id,
        vehicle_id: selectedRoute.vehicle_id,
        trip_date: format(now, "yyyy-MM-dd"),
        shift: selectedRoute.shift,
        km_start: 0,
        km_end: 0,
        observations: `Iniciada via Driver Dashboard. WhatsApp: ${whatsappEnabled ? 'ON' : 'OFF'}`,
      };

      // We'll use the supabase directly to get the ID back conveniently
      const { data, error } = await supabase
        .from("transport_trips")
        .insert({ ...tripData, created_by: profile?.id })
        .select()
        .single();

      if (error) throw error;
      
      setActiveTrip(data);
      toast.success("Viagem iniciada! Tenha um bom percurso.");
    } catch (e: any) {
      toast.error("Erro ao iniciar viagem: " + e.message);
    }
  };

  const handleEndTrip = async () => {
    if (!activeTrip) return;
    
    try {
      const { error } = await supabase
        .from("transport_trips")
        .update({ km_end: 0 }) // Placeholder for a real km input
        .eq("id", activeTrip.id);

      if (error) throw error;
      
      setActiveTrip(null);
      setSelectedRoute(null);
      setActiveTab("home");
      toast.success("Viagem finalizada com sucesso.");
    } catch (e: any) {
      toast.error("Erro ao finalizar viagem.");
    }
  };

  const handleToggleBoarding = async (data: { tripId: string; studentId: string; boarded: boolean }) => {
    await toggleBoardingStudent.mutateAsync(data);
    refetchAttendance();

    // Trigger notification if boarding is true
    if (data.boarded) {
      // In a real scenario, this would be an edge function call as planned
       toast.info(`Notificando pais de ${routeStudents.find(s => s.student_id === data.student_id)?.students?.full_name}`);
    }
  };

  if (routesLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FE] flex items-center justify-center p-8">
        <div className="space-y-4 text-center">
           <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
           <p className="font-black text-[10px] uppercase tracking-widest text-muted-foreground">Inicializando Quantum Driver...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FE] pb-24 font-sans select-none">
      {/* Dynamic Mobile Header */}
      <div className="bg-white px-6 pt-12 pb-6 flex items-center justify-between border-b border-slate-100 sticky top-0 z-50">
        <div className="flex flex-col">
          <span className="text-[10px] font-black uppercase tracking-widest text-primary">SigEscolar Driver</span>
          <h1 className="text-xl font-black uppercase text-slate-900 tracking-tight">Quantum Cockpit</h1>
        </div>
        <div className="flex items-center gap-3">
           <Button variant="ghost" size="icon" className="rounded-full bg-slate-50 relative">
              <Bell className="h-5 w-5 text-slate-600" />
              <div className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white" />
           </Button>
           <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-black text-xs shadow-lg shadow-indigo-200">
              {profile?.full_name?.charAt(0) || "D"}
           </div>
        </div>
      </div>

      <div className="p-6 max-w-md mx-auto">
        {!activeTrip ? (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
            {/* Start Section */}
            <div className="space-y-2">
              <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Selecione sua Rota</h2>
              <div className="grid grid-cols-1 gap-4">
                {assignedRoutes.map((r: any) => (
                  <button
                    key={r.id}
                    onClick={() => setSelectedRoute(r)}
                    className={cn(
                      "p-6 rounded-[2.5rem] text-left transition-all relative overflow-hidden group",
                      selectedRoute?.id === r.id 
                        ? "bg-slate-900 text-white shadow-2xl scale-[1.02]" 
                        : "bg-white border border-slate-100 shadow-sm"
                    )}
                  >
                    <div className="flex items-center justify-between mb-4">
                       <div className={cn(
                         "w-12 h-12 rounded-2xl flex items-center justify-center transition-colors",
                         selectedRoute?.id === r.id ? "bg-white/10" : "bg-primary/5 text-primary"
                       )}>
                          <Bus className="h-6 w-6" />
                       </div>
                       <Badge className={cn(
                         "rounded-full px-3",
                         selectedRoute?.id === r.id ? "bg-white/10 text-white" : "bg-emerald-50 text-emerald-600"
                       )}>
                          {r.shift || "Integral"}
                       </Badge>
                    </div>
                    <div>
                       <h3 className="font-black text-lg uppercase leading-none mb-1">{r.name}</h3>
                       <p className={cn(
                         "text-[10px] font-bold uppercase tracking-widest",
                         selectedRoute?.id === r.id ? "text-white/40" : "text-muted-foreground"
                       )}>
                          {r.transport_vehicles?.plate} • {r.transport_vehicles?.capacity} Alunos
                       </p>
                    </div>
                    {selectedRoute?.id === r.id && (
                       <ChevronRight className="absolute right-6 bottom-6 h-6 w-6 text-white/20" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {selectedRoute && (
              <div className="space-y-6 pt-4 animate-in fade-in zoom-in-95 duration-500">
                 <div className="p-6 rounded-[2.5rem] bg-indigo-50 border border-indigo-100 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                       <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-indigo-600 shadow-sm">
                          <MessageSquare className="h-5 w-5" />
                       </div>
                       <div className="flex flex-col">
                          <span className="text-sm font-black text-indigo-900 uppercase">Notificar Pais</span>
                          <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest leading-none">Via WhatsApp (Beta)</span>
                       </div>
                    </div>
                    <button 
                      onClick={() => setWhatsappEnabled(!whatsappEnabled)}
                      className={cn(
                        "w-14 h-8 rounded-full relative transition-all",
                        whatsappEnabled ? "bg-emerald-500" : "bg-slate-300"
                      )}
                    >
                       <div className={cn(
                         "absolute top-1 w-6 h-6 rounded-full bg-white transition-all shadow-md",
                         whatsappEnabled ? "right-1" : "left-1"
                       )} />
                    </button>
                 </div>

                 <Button 
                   onClick={handleStartTrip}
                   className="w-full h-20 rounded-[2.5rem] bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-200 border-none font-black text-lg uppercase tracking-widest flex items-center justify-center gap-4 active:scale-95 transition-all"
                 >
                    <Play className="h-6 w-6 fill-white" /> Iniciar Viagem
                 </Button>
              </div>
            )}

            <Button 
              variant="ghost" 
              onClick={signOut}
              className="w-full h-14 rounded-2xl text-rose-500 font-black uppercase text-[10px] tracking-widest gap-2 hover:bg-rose-50"
            >
               <LogOut className="h-4 w-4" /> Deslogar do Sistema
            </Button>
          </div>
        ) : (
          <div className="space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-5 duration-700">
             {/* Active Trip Header */}
             <div className="p-6 rounded-[2.5rem] bg-slate-900 text-white relative overflow-hidden shadow-2xl">
                <div className="relative z-10 space-y-4">
                   <div className="flex items-center justify-between">
                      <Badge className="bg-emerald-500 text-white border-none uppercase text-[9px] font-black px-3 py-1 animate-pulse">Viagem em Curso</Badge>
                      <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">{format(new Date(), "HH:mm")}</span>
                   </div>
                   <div>
                      <h3 className="text-2xl font-black uppercase tracking-tighter italic">{selectedRoute.name}</h3>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">{selectedRoute.transport_vehicles?.plate}</p>
                   </div>
                   <div className="grid grid-cols-2 gap-4 pt-2">
                      <div className="bg-white/5 p-4 rounded-3xl border border-white/5">
                         <p className="text-[8px] font-black text-white/30 uppercase tracking-widest mb-1">Embarcados</p>
                         <p className="text-2xl font-black italic">{tripAttendance.filter(a => a.boarded).length}<span className="text-xs text-white/30 not-italic ml-1">/ {routeStudents.length}</span></p>
                      </div>
                      <div className="bg-white/5 p-4 rounded-3xl border border-white/5">
                         <p className="text-[8px] font-black text-white/30 uppercase tracking-widest mb-1">Próxima Parada</p>
                         <p className="text-sm font-black uppercase text-emerald-400 truncate">Centro</p>
                      </div>
                   </div>
                </div>
                <Users className="absolute -right-8 -bottom-8 h-40 w-40 text-white/[0.03] rotate-12" />
             </div>

             {/* Tabbed Content */}
             <Tabs defaultValue="scanner" className="w-full space-y-6" onValueChange={setActiveTab}>
                <div className="flex bg-white p-1.5 rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden sticky top-[90px] z-[45]">
                   <TabsList className="bg-transparent h-14 w-full grid grid-cols-2 gap-1 p-0">
                      <TabsTrigger value="scanner" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white font-black text-[10px] uppercase tracking-widest flex items-center gap-2">
                         <QrCode className="h-4 w-4" /> Scanner
                      </TabsTrigger>
                      <TabsTrigger value="map" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white font-black text-[10px] uppercase tracking-widest flex items-center gap-2">
                         <Navigation className="h-4 w-4" /> Mapa Rota
                      </TabsTrigger>
                   </TabsList>
                </div>

                <TabsContent value="scanner" className="mt-0 focus-visible:outline-none">
                   <div className="space-y-4">
                      <QuantumBoardingHub 
                        tripId={activeTrip.id}
                        routeStudents={routeStudents}
                        boardedIds={new Set(tripAttendance.filter(a => a.boarded).map(a => a.student_id))}
                        onToggleBoarding={handleToggleBoarding}
                      />
                   </div>
                </TabsContent>

                <TabsContent value="map" className="mt-0 focus-visible:outline-none">
                   <DriverMapModule 
                     route={selectedRoute}
                     students={routeStudents}
                     currentTripId={activeTrip.id}
                   />
                </TabsContent>
             </Tabs>

             {/* Footer Actions */}
             {activeTab === "scanner" && (
               <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-white via-white to-transparent pt-12 z-[100]">
                  <Button 
                    onClick={handleEndTrip}
                    variant="outline"
                    className="w-full h-16 rounded-[2rem] border-rose-100 text-rose-500 bg-white hover:bg-rose-500 hover:text-white font-black text-xs uppercase tracking-widest shadow-xl transition-all gap-3 overflow-hidden"
                  >
                     <Square className="h-4 w-4 fill-current" /> Encerrar Viagem Atual
                  </Button>
               </div>
             )}
          </div>
        )}
      </div>

      {/* Mock Navigation for active trip context */}
      {activeTrip && (
        <div className="fixed top-0 left-0 right-0 h-1 bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)] z-[100]" />
      )}
    </div>
  );
}
