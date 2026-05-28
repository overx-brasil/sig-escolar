import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ExternalLink, Search, Clock, MapPin, Stethoscope, AlertTriangle } from "lucide-react";
import { TeacherMapModule } from "./TeacherMapModule";
import QueryStateHandler from "@/components/QueryStateHandler";

export function TeacherAttendanceDashboard() {
  const [search, setSearch] = useState("");

  const { data: attendanceData, isLoading, isError } = useQuery({
    queryKey: ["teacher-attendance-today"],
    queryFn: async () => {
      // Get today's attendance
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from("teacher_attendance")
        .select(`
          id, status, latitude, longitude, medical_certificate_url, check_in_time,
          teachers (
            id,
            profiles:user_id ( full_name, email )
          )
        `)
        .eq("attendance_date", today)
        .order("check_in_time", { ascending: false });
        
      if (error) throw error;
      return data || [];
    }
  });

  const parsedData = (attendanceData || []).map(r => ({
     id: r.id,
     teacherId: r.teachers?.id,
     name: (r.teachers as any)?.profiles?.full_name || "Desconhecido",
     status: r.status,
     lat: r.latitude,
     lng: r.longitude,
     time: new Date(r.check_in_time!).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
     certUrl: r.medical_certificate_url
  }));

  const filteredData = parsedData.filter(d => d.name.toLowerCase().includes(search.toLowerCase()));

  const mapData = filteredData.filter(d => Boolean(d.lat && d.lng));
  const atestadosData = filteredData.filter(d => d.status === "atestado");

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
         <div className="space-y-1">
            <h2 className="text-xl font-black uppercase text-indigo-950 flex items-center gap-2">
               <Clock className="w-5 h-5 text-primary" /> Frequência Docente
            </h2>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Painel em tempo real de assiduidade e atestados médicos.</p>
         </div>
         <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              value={search} 
              onChange={e => setSearch(e.target.value)} 
              placeholder="Buscar professor..." 
              className="pl-9 h-10 rounded-xl bg-white border-primary/10 shadow-sm"
            />
         </div>
      </div>

      <QueryStateHandler isLoading={isLoading} isError={isError} isEmpty={false}>
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Map Card */}
            <Card className="border-primary/5 shadow-premium rounded-[2.5rem] bg-white overflow-hidden flex flex-col h-[600px]">
               <CardHeader className="bg-primary/5 shrink-0 border-b border-primary/5">
                  <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center justify-between">
                     <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> Radar de Presença Real</span>
                     <Badge className="bg-white text-primary border-primary/10 text-[10px]">{mapData.length} Posicionados</Badge>
                  </CardTitle>
               </CardHeader>
               <CardContent className="p-0 flex-1 relative">
                  <TeacherMapModule teachers={mapData} />
               </CardContent>
            </Card>

            {/* Atestados Card */}
            <Card className="border-rose-500/10 shadow-premium rounded-[2.5rem] bg-white overflow-hidden flex flex-col h-[600px]">
               <CardHeader className="bg-rose-500/5 shrink-0 border-b border-rose-500/10">
                  <CardTitle className="text-sm font-black uppercase tracking-widest text-rose-950 flex items-center justify-between">
                     <span className="flex items-center gap-2"><Stethoscope className="h-4 w-4 text-rose-500" /> Triagem de Atestados</span>
                     <Badge className="bg-rose-500 text-white text-[10px]">{atestadosData.length} Recebidos</Badge>
                  </CardTitle>
               </CardHeader>
               <CardContent className="p-6 overflow-y-auto space-y-4 flex-1 bg-muted/10">
                  {atestadosData.length > 0 ? (
                    atestadosData.map(a => (
                       <div key={a.id} className="bg-white p-4 rounded-2xl border border-rose-500/10 shadow-sm flex items-start gap-4">
                          <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
                             <AlertTriangle className="h-6 w-6" />
                          </div>
                          <div className="flex-1 min-w-0 space-y-2">
                             <h4 className="font-black text-sm truncate">{a.name}</h4>
                             <div className="flex items-center gap-3 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                                <span>Enviado às {a.time}</span>
                             </div>
                             {a.certUrl && (
                                <a 
                                  href={a.certUrl} 
                                  target="_blank" 
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 mt-2 text-primary hover:text-indigo-600 transition-colors text-xs font-black uppercase tracking-wider"
                                >
                                   Ver Arquivo <ExternalLink className="h-3 w-3" />
                                </a>
                             )}
                          </div>
                       </div>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-3 opacity-50 p-8">
                       <Stethoscope className="h-12 w-12 text-muted-foreground" />
                       <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                          Nenhum atestado recebido hoje
                       </p>
                    </div>
                  )}
               </CardContent>
            </Card>

         </div>
      </QueryStateHandler>
    </div>
  );
}
