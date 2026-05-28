import { useState, useCallback } from "react";
import QueryStateHandler from "@/components/QueryStateHandler";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VehiclesTab } from "@/components/transport/VehiclesTab";
import { RoutesTab } from "@/components/transport/RoutesTab";
import { StudentsTab } from "@/components/transport/StudentsTab";
import { TripsTab } from "@/components/transport/TripsTab";
import { TransportDashboardTab } from "@/components/transport/TransportDashboardTab";
import { RouteMap } from "@/components/transport/RouteMap";
import { RouteOptimizationTab } from "@/components/transport/RouteOptimizationTab";
import { format } from "date-fns";
import { 
  Bus, Route, Users, Download, FileText, MapPin, 
  BarChart3, Sparkles, Truck, Zap, Landmark,
  Compass, Activity, Globe, Lock
} from "lucide-react";
import { QuantumRouteSimulator } from "@/experimental/quip/components/QuantumRouteSimulator";
import { QuantumFleetMap } from "@/experimental/quip/components/QuantumFleetMap";
import { useGodModeStore } from "@/stores/useGodModeStore";
import { QuantumBoardingHub } from "@/components/transport/QuantumBoardingHub";

import { exportToCsv } from "@/lib/exportCsv";

import { drawStandardHeader, drawStandardFooter } from "@/lib/pdfReportGenerator";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { isMasterRole } from "@/lib/roleHelpers";
import { usePermissions } from "@/hooks/usePermissions";
import { useTransportMutations } from "@/hooks/useTransportMutations";
import { toast } from "sonner";
import { PageTransition } from "@/components/ui/page-transition";
import { GammaAIButton } from "@/components/ui/GammaAIButton";
import BbGestaoAgilExportButton from "@/components/gov/BbGestaoAgilExportButton";
import { MOCK_SCHOOLS, MOCK_TRANSPORT_VEHICLES, MOCK_TRANSPORT_ROUTES, MOCK_STUDENTS } from "@/lib/mockData";
import { cn } from "@/lib/utils";

export default function TransportePage() {
  const { profile } = useAuth();
  const { modules } = useGodModeStore();
  const showSchoolSelector = isMasterRole(profile?.role);
  const { canCreate: canCreatePerm, canEdit: canEditPerm } = usePermissions();
  const canManage = canCreatePerm("transporte") || canEditPerm("transporte");
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>("");
  const schoolId = (showSchoolSelector ? selectedSchoolId : profile?.school_id) ?? undefined;
  const [studentDialog, setStudentDialog] = useState(false);
  const [selectedTripRoute, setSelectedTripRoute] = useState("");
  const [tripDate, setTripDate] = useState(format(new Date(), "yyyy-MM-dd"));

  // ═══ Queries ═══
  const { data: schools = [] } = useQuery({
    queryKey: ["schools-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if ((error || !data || data.length === 0) && profile?.role === "desenvolvedor") {
        return MOCK_SCHOOLS.filter(s => isMasterRole(profile?.role) || s.id === profile?.school_id).map(s => ({ id: s.id, name: s.name }));
      }
      return data || [];
    },
    enabled: showSchoolSelector,
  });

  const { data: vehicles = [], isLoading: vehiclesLoading, isError: vehiclesError, error: vehiclesErr, refetch: refetchVehicles } = useQuery({
    queryKey: ["transport-vehicles", schoolId],
    queryFn: async () => {
      let q = supabase.from("transport_vehicles").select("*");
      if (schoolId) q = q.eq("school_id", schoolId);
      const { data, error } = await q;
      if ((error || !data || data.length === 0) && profile?.role === "desenvolvedor") {
        return MOCK_TRANSPORT_VEHICLES.filter(v => !schoolId || v.school_id === schoolId);
      }
      return data || [];
    },
    enabled: !!schoolId,
  });

  const { data: routes = [] } = useQuery({
    queryKey: ["transport-routes", schoolId],
    queryFn: async () => {
      let q = supabase.from("transport_routes").select("*, transport_vehicles(plate, model)");
      if (schoolId) q = q.eq("school_id", schoolId);
      const { data, error } = await q;
      if ((error || !data || data.length === 0) && profile?.role === "desenvolvedor") {
        return MOCK_TRANSPORT_ROUTES.filter(r => !schoolId || r.school_id === schoolId).map(r => ({
            ...r, transport_vehicles: MOCK_TRANSPORT_VEHICLES.find(v => v.id === r.vehicle_id)
          }));
      }
      return data || [];
    },
    enabled: !!schoolId,
  });

  const { data: transportStudents = [] } = useQuery({
    queryKey: ["transport-students", schoolId],
    queryFn: async () => {
      let q = supabase.from("transport_students").select("*, students(full_name), transport_routes!inner(school_id, name)") as any;
      if (schoolId) q = q.eq("transport_routes.school_id", schoolId);
      const { data, error } = await q;
      if ((error || !data || data.length === 0) && profile?.role === "desenvolvedor") {
        return MOCK_STUDENTS.slice(0, 10).map((s, i) => ({
          id: `ts-${i}`, route_id: MOCK_TRANSPORT_ROUTES[0]?.id || "r1", student_id: s.id, address: "Rua Mock, 123", stop_location: "Entrada Principal",
          students: { full_name: s.full_name }, transport_routes: { school_id: schoolId || 's1', name: MOCK_TRANSPORT_ROUTES[0]?.name || "Rota M1" }
        }));
      }
      if (error && (!data || data.length === 0)) return [];
      return data || [];
    },
    enabled: !!schoolId,
  });

  const { data: seatReservations = [] } = useQuery({
    queryKey: ["transport-seat-reservations", schoolId],
    queryFn: async () => { 
      const routeIds = routes.map((r: any) => r.id); 
      if (routeIds.length === 0) return []; 
      const { data, error } = await supabase.from("transport_seat_reservations" as any).select("*").in("route_id", routeIds); 
      if ((error || !data) && profile?.role === "desenvolvedor") return [];
      return data || []; 
    },
    enabled: routes.length > 0,
  });

  const { data: fuelConfigs = [] } = useQuery({
    queryKey: ["transport-fuel-config", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase.from("transport_fuel_config" as any).select("*").eq("school_id", schoolId!);
      if (error && (!data || data.length === 0)) {
        return [{ id: "fuel-1", school_id: schoolId, fuel_type: "Diesel", current_price: 5.85, last_update: new Date().toISOString() }];
      }
      return data || [];
    },
    enabled: !!schoolId,
  });

  const { data: availableStudents = [] } = useQuery({
    queryKey: ["transport-available-students", schoolId],
    queryFn: async () => { 
      const { data, error } = await supabase.from("students").select("id, full_name, enrollment_number").eq("school_id", schoolId!).eq("is_active", true).order("full_name"); 
      if ((error || !data) && profile?.role === "desenvolvedor") return MOCK_STUDENTS;
      return data || []; 
    },
    enabled: !!schoolId && studentDialog,
  });

  const { data: trips = [] } = useQuery({
    queryKey: ["transport-trips", schoolId],
    queryFn: async () => {
      const routeIds = routes.map((r: any) => r.id);
      if (routeIds.length === 0) return [];
      const { data, error } = await supabase.from("transport_trips").select("*, transport_routes(name), transport_vehicles(plate, model)").in("route_id", routeIds).order("trip_date", { ascending: false }).limit(100);
      if ((error || !data || data.length === 0) && profile?.role === "desenvolvedor") {
        return routes.map(r => ({
          id: `trip-${r.id}`, route_id: r.id, trip_date: new Date().toISOString().split("T")[0], shift: r.shift,
          km_total: 45.5, fuel_liters: 12.5, fuel_cost: 73.12, maintenance_cost: 0, transport_routes: { name: r.name },
          transport_vehicles: (r as any).transport_vehicles
        }));
      }
      return data || [];
    },
    enabled: routes.length > 0,
  });

  const { data: tripAttendance = [] } = useQuery({
    queryKey: ["transport-attendance", selectedTripRoute, tripDate],
    queryFn: async () => { 
      const trip = trips.find((t: any) => (t as any).route_id === selectedTripRoute && (t as any).trip_date === tripDate); 
      if (!trip) return []; 
      const { data, error } = await supabase.from("transport_attendance").select("*, students(full_name)").eq("trip_id", (trip as any).id); 
      if ((error || !data) && profile?.role === "desenvolvedor") return [];
      return data || []; 
    },
    enabled: !!selectedTripRoute && trips.length > 0,
  });

  const mutations = useTransportMutations({
    schoolId, profileId: profile?.id, routes, vehicles, transportStudents, setStudentDialog,
  });

  const handlePnatePDF = useCallback(() => {
    const totalKm = trips.reduce((s: number, t: any) => s + (Number(t.km_total) || 0), 0);
    const totalFuelCost = trips.reduce((s: number, t: any) => s + (Number(t.fuel_cost) || 0), 0);
    const totalMaintenanceCost = trips.reduce((s: number, t: any) => s + (Number(t.maintenance_cost) || 0), 0);
    const totalTransportCost = totalFuelCost + totalMaintenanceCost;
    const costPerStudent = transportStudents.length > 0 ? totalTransportCost / transportStudents.length : 0;

    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const config = { title: `Relatório PNATE — Transporte Escolar ${new Date().getFullYear()}`, subtitle: "Programa Nacional de Apoio ao Transporte do Escolar", filename: `pnate_${new Date().getFullYear()}.pdf`, orientation: "landscape" as const, municipio: "Santa Quitéria" };
    const pw = doc.internal.pageSize.getWidth();
    const margin = 14;
    let y = drawStandardHeader(doc, config);

    doc.setFillColor(245, 247, 250);
    doc.roundedRect(margin, y, pw - margin * 2, 18, 2, 2, "F");
    const cols = [
      [`${vehicles.length}`, "Veículos"], [`${routes.filter((r: any) => r.is_active).length}`, "Rotas Ativas"],
      [`${transportStudents.length}`, "Alunos Transportados"], [`${totalKm.toFixed(0)} km`, "Km Total"],
      [`R$ ${totalTransportCost.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, "Custo Total"],
      [`R$ ${costPerStudent.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, "Custo/Aluno"],
    ];
    cols.forEach(([val, label], i) => {
      const cw = (pw - margin * 2) / cols.length; const cx = margin + cw * i + cw / 2;
      doc.setFontSize(10); doc.setFont("helvetica", "bold"); doc.setTextColor(27, 79, 114); doc.text(val, cx, y + 8, { align: "center" });
      doc.setFontSize(6.5); doc.setFont("helvetica", "normal"); doc.setTextColor(100, 100, 100); doc.text(label, cx, y + 13, { align: "center" });
    });
    y += 22;

    autoTable(doc, { startY: y, margin: { left: margin, right: margin }, head: [["Placa", "Modelo", "Capacidade", "Motorista", "Telefone", "Layout"]], body: vehicles.map((v: any) => [v.plate, v.model, v.capacity, v.driver_name || "—", v.driver_phone || "—", v.seat_layout]), headStyles: { fillColor: [27, 79, 114], fontSize: 7 }, bodyStyles: { fontSize: 7 }, alternateRowStyles: { fillColor: [245, 247, 250] } });
    y = (doc as any).lastAutoTable?.finalY + 6 || y + 30;

    autoTable(doc, { startY: y, margin: { left: margin, right: margin }, head: [["Rota", "Veículo", "Turno", "Alunos", "Capacidade", "Ocupação"]], body: routes.filter((r: any) => r.is_active).map((r: any) => { const occupied = transportStudents.filter((ts: any) => ts.route_id === r.id).length; const cap = vehicles.find((v: any) => v.id === r.vehicle_id)?.capacity || 0; return [r.name, r.transport_vehicles?.plate || "—", r.shift || "—", occupied, cap, cap > 0 ? `${Math.round((occupied / cap) * 100)}%` : "—"]; }), headStyles: { fillColor: [27, 79, 114], fontSize: 7 }, bodyStyles: { fontSize: 7 }, alternateRowStyles: { fillColor: [245, 247, 250] } });
    y = (doc as any).lastAutoTable?.finalY + 6 || y + 30;

    if (trips.length > 0) {
      if (y > 160) { doc.addPage(); y = drawStandardHeader(doc, { ...config, title: "Detalhamento de Viagens" }); }
      autoTable(doc, { startY: y, margin: { left: margin, right: margin }, head: [["Data", "Rota", "Veículo", "Turno", "Km", "Combustível (L)", "Custo Comb. (R$)", "Manutenção (R$)"]], body: trips.slice(0, 50).map((t: any) => [format(new Date(t.trip_date), "dd/MM/yyyy"), t.transport_routes?.name || "—", t.transport_vehicles?.plate || "—", t.shift || "—", Number(t.km_total || 0).toFixed(1), Number(t.fuel_liters || 0).toFixed(1), Number(t.fuel_cost || 0).toFixed(2), Number(t.maintenance_cost || 0).toFixed(2)]), headStyles: { fillColor: [27, 79, 114], fontSize: 7 }, bodyStyles: { fontSize: 7 }, alternateRowStyles: { fillColor: [245, 247, 250] }, columnStyles: { 4: { halign: "right" }, 5: { halign: "right" }, 6: { halign: "right" }, 7: { halign: "right" } } });
    }
    drawStandardFooter(doc);
    doc.save(config.filename);
    toast.success("Relatório PNATE exportado em PDF");
  }, [trips, vehicles, routes, transportStudents]);

  return (
    <PageTransition>
      <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-12">
        {/* White-First Header */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
          
          <div className="w-24 h-24 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <Bus className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-primary/10 text-primary border-primary/10 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Nossos Ônibus e Rotas
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Cuidado com o Transporte Oficial</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
              Transporte <span className="text-primary italic">Escolar Digital</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic text-balance">
              Controle de ônibus, rotas e alunos transportados com otimização quântica e conformidade total PNATE/FNDE.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
            <div className="px-8 py-5 rounded-[2rem] bg-slate-50 border border-slate-100 backdrop-blur-xl text-center shadow-sm group-hover:border-primary/30 transition-all">
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Situação dos Ônibus</p>
              <div className="flex items-center gap-2 text-emerald-600 font-black uppercase text-xs tracking-widest leading-none">
                <Activity className="h-4 w-4" /> Tudo Funcionando
              </div>
            </div>
            <GammaAIButton 
              prompt={`Relatório de Logística de Transporte Escolar - Santa Quitéria. Veículos: ${vehicles.length}, Rotas: ${routes.length}. Análise de eficiência PNATE e custos de combustível.`}
              buttonText="Logística AI"
              variant="outline"
              className="text-slate-600 border-slate-200 hover:bg-slate-50 shadow-sm"
            />
            <BbGestaoAgilExportButton programa="PNATE" malhaFinaScore={85} />
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <div className="flex items-center justify-end gap-3 md:-mt-16 mb-8 relative z-10">
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-2xl border border-primary/5 shadow-premium h-12">
             <button onClick={handlePnatePDF} className="p-2.5 hover:bg-white rounded-xl transition-all text-primary/60 hover:text-primary active:scale-95 border-r border-primary/5 pr-4 flex items-center gap-2 mr-2" title="PNATE PDF">
                <FileText className="h-5 w-5" />
                <span className="text-[10px] font-black uppercase tracking-widest">Relatório PNATE</span>
             </button>
             <button onClick={() => { 
                 const h = ["Placa", "Modelo", "Capacidade", "Motorista", "Telefone"]; 
                 const r = vehicles.map((v: any) => [v.plate, v.model, v.capacity, v.driver_name, v.driver_phone]); 
                 exportToCsv("transporte.csv", h, r); 
               }} className="p-2.5 hover:bg-white rounded-xl transition-all text-primary/60 hover:text-primary active:scale-95" title="CSV">
                <Download className="h-5 w-5" />
             </button>
          </div>
        </div>

        {showSchoolSelector && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-white/50 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium">
            <div className="md:col-span-8 flex items-center gap-4">
               <div className="w-12 h-12 rounded-[1.2rem] bg-primary flex items-center justify-center text-white shadow-lg">
                  <Landmark className="h-6 w-6" />
               </div>
               <div className="flex-1">
                  <Select value={selectedSchoolId} onValueChange={setSelectedSchoolId}>
                    <SelectTrigger className="h-14 bg-white/60 border-primary/5 rounded-2xl font-black text-xs uppercase tracking-widest px-6 shadow-sm hover:bg-white transition-all">
                      <SelectValue placeholder="Escolha a Escola" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                      {schools.map((s: any) => <SelectItem key={s.id} value={s.id} className="text-xs font-bold uppercase">{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
               </div>
            </div>
            <div className="md:col-span-4 flex items-center justify-end px-4">
               <p className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] leading-tight text-right">Acesso Restrito<br/>Secretaria Geral</p>
            </div>
          </div>
        )}

        {showSchoolSelector && !selectedSchoolId ? (
          <div className="py-32 text-center space-y-6 bg-white/40 backdrop-blur-md rounded-[3rem] border border-dashed border-primary/10 animate-in fade-in zoom-in-95 duration-700">
             <div className="w-24 h-24 rounded-full bg-primary/5 mx-auto flex items-center justify-center text-primary/20 animate-pulse">
                <Truck className="h-12 w-12" />
             </div>
             <div className="space-y-2">
                <h3 className="text-lg font-black text-foreground uppercase tracking-widest">Aguardando a Escola</h3>
                <p className="text-xs text-muted-foreground font-black uppercase tracking-[0.2em] opacity-40">Selecione uma escola acima para ver os ônibus e rotas.</p>
             </div>
          </div>
        ) : (
          <QueryStateHandler isLoading={vehiclesLoading} isError={vehiclesError} error={vehiclesErr} onRetry={refetchVehicles}>
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
              {/* Quick Summary Cards Lucid Art */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <MetricCard icon={Bus} label="Total de Ônibus" value={vehicles.length} color="text-primary" />
                <MetricCard icon={Route} label="Rotas Ativas" value={routes.filter((r: any) => r.is_active).length} color="text-emerald-600" />
                <MetricCard icon={Users} label="Alunos que Usam" value={transportStudents.length} color="text-amber-600" />
              </div>

              {/* Navigation Tabs Lucid Art */}
              <Tabs defaultValue="frota" className="w-full space-y-8">
                <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[1.5rem] border border-primary/5 shadow-soft w-full md:w-fit overflow-x-auto scrollbar-hide">
                  <TabsList className="bg-transparent h-11 gap-1">
                    <TabsTrigger value="frota" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                       <Truck className="h-3.5 w-3.5 mr-2" /> Ônibus e Caminhos
                    </TabsTrigger>
                    <TabsTrigger value="alunos" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                      <Users className="h-3.5 w-3.5 mr-2" /> Nossos Alunos
                    </TabsTrigger>
                    <TabsTrigger value="operacao" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                      <Compass className="h-3.5 w-3.5 mr-2" /> Diário de Viagens
                    </TabsTrigger>
                    <TabsTrigger value="dashboard" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                      <BarChart3 className="h-3.5 w-3.5 mr-2" /> Resumo do Uso
                    </TabsTrigger>
                    <TabsTrigger value="mapa" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                      <MapPin className="h-3.5 w-3.5 mr-2" /> Mapa das Rotas
                    </TabsTrigger>
                    <TabsTrigger value="embarque-resiliente" className="rounded-xl data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[10px] font-black uppercase tracking-widest transition-all gap-2">
                      <Lock className="h-3.5 w-3.5" /> Embarque Resiliente
                    </TabsTrigger>
                    <TabsTrigger value="ia" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all text-indigo-600">
                      <Sparkles className="h-3.5 w-3.5 mr-2" /> Caminhos Mais Rápidos
                    </TabsTrigger>
                     {modules.quip && (
                       <>
                         <TabsTrigger value="quantum-logistics" className="rounded-xl data-[state=active]:bg-amber-500 data-[state=active]:text-slate-900 data-[state=active]:shadow-lg px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                           <Zap className="h-3.5 w-3.5 mr-2" /> Planejamento Inteligente
                         </TabsTrigger>
                         <TabsTrigger value="fleet-live" className="rounded-xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                           <Globe className="h-3.5 w-3.5 mr-2" /> Ônibus em Movimento
                         </TabsTrigger>
                       </>
                     )}
                  </TabsList>
                </div>

                <div className="mt-0">
                  <TabsContent value="frota" className="focus-visible:outline-none">
                     <Tabs defaultValue="vehicles" className="space-y-8">
                       <TabsList className="flex gap-4 border-b border-primary/5 pb-4 bg-transparent justify-start h-auto w-full rounded-none px-0">
                          <TabsTrigger value="vehicles" className="text-[10px] font-black uppercase tracking-widest data-[state=active]:text-primary border-b-2 border-transparent data-[state=active]:border-primary rounded-none h-auto bg-transparent shadow-none px-4 pb-2">Lista de Veículos</TabsTrigger>
                          <TabsTrigger value="routes" className="text-[10px] font-black uppercase tracking-widest data-[state=active]:text-primary border-b-2 border-transparent data-[state=active]:border-primary rounded-none h-auto bg-transparent shadow-none px-4 pb-2">Lista de Rotas</TabsTrigger>
                       </TabsList>
                       <TabsContent value="vehicles">
                         <VehiclesTab
                           vehicles={vehicles} canManage={canManage} fuelConfigs={fuelConfigs}
                           onAddVehicle={(form) => mutations.addVehicle.mutate(form)}
                           onUpdateVehicle={(id, form) => mutations.updateVehicle.mutate({ id, form })}
                           onDeleteVehicle={(id) => mutations.deleteVehicle.mutate(id)}
                           onSaveFuelConfig={mutations.saveFuelConfig}
                           isAdding={mutations.addVehicle.isPending} isUpdating={mutations.updateVehicle.isPending}
                         />
                       </TabsContent>
                       <TabsContent value="routes">
                         <RoutesTab
                           routes={routes as any} vehicles={vehicles} canManage={canManage}
                           onAddRoute={(form) => mutations.addRoute.mutate(form)}
                           onUpdateRoute={(id, updates) => mutations.updateRouteFields.mutate({ id, updates })}
                           onDeleteRoute={(id) => mutations.deleteRoute.mutate(id)}
                         />
                       </TabsContent>
                     </Tabs>
                  </TabsContent>
                  <TabsContent value="alunos" className="focus-visible:outline-none">
                    <StudentsTab
                      routes={routes as any} vehicles={vehicles} transportStudents={transportStudents}
                      availableStudents={availableStudents} seatReservations={seatReservations} canManage={canManage}
                      studentDialogOpen={studentDialog} onOpenStudentDialog={setStudentDialog}
                      onAddStudent={(form) => mutations.addStudentToRoute.mutate(form)}
                      onRemoveStudent={(id) => mutations.removeStudentFromRoute.mutate(id)}
                      onAssignSeat={mutations.handleAssignSeat} onBatchAssignSeats={mutations.handleBatchAssignSeats}
                      onAddReservation={mutations.handleAddReservation} onRemoveReservation={mutations.handleRemoveReservation}
                    />
                  </TabsContent>
                  <TabsContent value="operacao" className="focus-visible:outline-none">
                    <TripsTab
                      routes={routes as any} vehicles={vehicles} trips={trips as any} transportStudents={transportStudents}
                      tripAttendance={tripAttendance} canManage={canManage}
                      selectedTripRoute={selectedTripRoute} tripDate={tripDate}
                      onSelectTripRoute={setSelectedTripRoute} onSetTripDate={setTripDate}
                      onAddTrip={(form) => mutations.addTrip.mutate(form)}
                      onToggleBoarding={(data) => mutations.toggleBoardingStudent.mutate(data)}
                      onExportPnatePDF={handlePnatePDF}
                    />
                  </TabsContent>
                  <TabsContent value="dashboard" className="focus-visible:outline-none">
                    <TransportDashboardTab trips={trips as any} routes={routes as any} vehicles={vehicles} transportStudents={transportStudents} />
                  </TabsContent>
                  <TabsContent value="mapa" className="focus-visible:outline-none">
                    <RouteMap routes={routes as any} transportStudents={transportStudents} canManage={canManage} />
                  </TabsContent>
                  <TabsContent value="embarque-resiliente" className="focus-visible:outline-none animate-in fade-in slide-in-from-bottom-2 duration-500">
                    <div className="max-w-4xl mx-auto py-6">
                      <QuantumBoardingHub 
                        tripId={trips[0]?.id || "manual-trip"} 
                        routeStudents={transportStudents.filter((s: any) => s.route_id === (selectedTripRoute || routes[0]?.id))}
                        boardedIds={new Set(tripAttendance.filter((a: any) => a.present).map((a: any) => a.student_id))}
                        onToggleBoarding={(data) => mutations.toggleBoardingStudent.mutate(data)}
                      />
                    </div>
                  </TabsContent>
                  <TabsContent value="ia" className="focus-visible:outline-none">
                    <RouteOptimizationTab
                      routes={routes as any} vehicles={vehicles} transportStudents={transportStudents}
                      trips={trips as any} schoolId={schoolId} fuelConfigs={fuelConfigs} onSaveFuelConfig={mutations.saveFuelConfig}
                    />
                  </TabsContent>
                  <TabsContent value="quantum-logistics" className="focus-visible:outline-none">
                     <div className="max-w-4xl mx-auto py-6">
                        <QuantumRouteSimulator />
                     </div>
                  </TabsContent>
                  <TabsContent value="fleet-live" className="focus-visible:outline-none">
                     <div className="py-6">
                        <QuantumFleetMap />
                     </div>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
          </QueryStateHandler>
        )}

        {/* White-First Footer Insight */}
        <div className="p-12 rounded-[4rem] bg-white border border-primary/10 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-premium mt-12 mx-4 md:mx-0">
           <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent pointer-events-none" />
           <div className="w-28 h-28 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium relative shrink-0 group-hover:rotate-6 transition-transform duration-700">
              <Compass className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase leading-none">Eficiência Logística & Governança</h3>
              <p className="text-sm text-slate-500 font-medium max-w-5xl leading-relaxed italic">
                 "A gestão otimizada do transporte escolar não é apenas uma questão de logística, mas de garantia do acesso à educação. Cada rota monitorada e cada quilômetro auditado assegura que os recursos do PNATE sejam aplicados com máxima transparência, protegendo o direito fundamental de ir e vir de nossos estudantes."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
              <Bus className="h-64 w-64 text-primary group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>
      </PageTransition>
  );
}

function MetricCard({ icon: Icon, label, value, color }: any) {
  return (
    <div className="p-6 rounded-[2.5rem] bg-white/70 backdrop-blur-md border border-primary/5 shadow-soft hover:shadow-premium transition-all duration-300 hover:scale-[1.02] flex items-center gap-6 group">
       <div className={cn("w-16 h-16 rounded-[1.5rem] flex items-center justify-center transition-all group-hover:rotate-6 shadow-sm border border-primary/5", "bg-primary/5 " + color)}>
          <Icon className="h-8 w-8" />
       </div>
       <div className="flex flex-col">
          <span className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-widest">{label}</span>
          <span className="text-4xl font-black tracking-tighter leading-none text-foreground">{value}</span>
       </div>
    </div>
  );
}
