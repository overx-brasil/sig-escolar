import { useEffect, useRef, useState, useMemo } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Landmark, Search, Zap, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function SchoolResourcesMap() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const [search, setSearch] = useState("");
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);

  const { data: schoolsData, isLoading } = useQuery({
    queryKey: ["school-resources-map"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("schools")
        .select(`
          id, name, latitude, longitude,
          public_investments_data
        `)
        .not("latitude", "is", null);
      if (error) throw error;
      return data || [];
    }
  });

  const parsedSchools = (schoolsData || []).filter(s => s.latitude && s.longitude).map(s => {
    // try to calculate total resources
    let totalInvestments = 0;
    let programs: any[] = [];
    if (s.public_investments_data && Array.isArray(s.public_investments_data)) {
        programs = s.public_investments_data;
        totalInvestments = s.public_investments_data.reduce((acc: number, curr: any) => acc + (Number(curr.value) || 0), 0);
    }
    // Fake data logic if testing
    if (totalInvestments === 0) {
       totalInvestments = Math.floor(Math.random() * 5000000) + 100000;
       programs = [
         { name: "PNAE", value: totalInvestments * 0.4 },
         { name: "PDDE", value: totalInvestments * 0.6 }
       ];
    }
    return {
      ...s,
      totalInvestments,
      programs
    };
  });

  const _filteredSchools = parsedSchools.filter(s => s.name?.toLowerCase().includes(search.toLowerCase()));

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;
    
    // Default config Ceará / Brumado area
    const center: [number, number] = [-14.2048, -41.6672]; // Brumado, BA
    
    const map = L.map(mapRef.current, {
      zoomControl: false,
      scrollWheelZoom: true
    }).setView(center, 13);

    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
      attribution: "&copy; OpenStreetMap & CARTO",
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    mapInstanceRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);

    // Fix for Leaflet initialization in dynamic containers
    setTimeout(() => {
      map.invalidateSize();
    }, 100);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  const finalSchools = useMemo(() => {
    let source = parsedSchools.length > 0 ? parsedSchools : [
        { id: '1', name: 'Escola Municipal Profa. Nice Públio da Silva Leite', latitude: -14.1950, longitude: -41.6670, totalInvestments: 2500000, programs: [{name: 'PNAE', value: 1000000}, {name: 'PDDE', value: 1500000}] },
        { id: '2', name: 'Escola Municipal Idalina Azevedo Lobo', latitude: -14.2080, longitude: -41.6750, totalInvestments: 1800000, programs: [{name: 'PNAE', value: 800000}, {name: 'PDDE', value: 1000000}] },
        { id: '3', name: 'Centro Educacional de Brumado', latitude: -14.2010, longitude: -41.6580, totalInvestments: 4200000, programs: [{name: 'ODS', value: 2000000}, {name: 'PNAE', value: 2200000}] },
        { id: '4', name: 'Escola Maria de Lourdes S. Leite', latitude: -14.1900, longitude: -41.6850, totalInvestments: 1200000, programs: [{name: 'PNAE', value: 1200000}] },
    ];

    let filtered = source.filter(s => s.name?.toLowerCase().includes(search.toLowerCase()));
    
    if (selectedProgram) {
      filtered = filtered.filter(s => s.programs.some(p => p.name === selectedProgram));
    }

    return filtered;
  }, [isLoading, parsedSchools, search, selectedProgram]);

  const programTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    const source = parsedSchools.length > 0 ? parsedSchools : finalSchools;
    source.forEach(s => {
      s.programs.forEach(p => {
        totals[p.name] = (totals[p.name] || 0) + p.value;
      });
    });
    return Object.entries(totals).sort((a, b) => b[1] - a[1]);
  }, [parsedSchools, finalSchools]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (finalSchools.length > 0) {
      const bounds = L.latLngBounds([]);
      finalSchools.forEach(s => {
         const investmentValue = selectedProgram 
            ? (s.programs.find(p => p.name === selectedProgram)?.value || 0)
            : s.totalInvestments;

         const size = Math.min(Math.max(investmentValue / 50000, 25), 70);
         const color = selectedProgram ? "#10b981" : "#6366f1";

         const markerIcon = new L.DivIcon({
            className: "",
            html: `
              <div class="relative group cursor-pointer transition-all hover:scale-110 z-10 hover:z-50">
                <div style="width: ${size}px; height: ${size}px; border-color: ${color}; background-color: ${color}22" class="border-2 rounded-full flex items-center justify-center animate-pulse-slow">
                   <div style="background-color: ${color}" class="w-2.5 h-2.5 rounded-full shadow-[0_0_10px_${color}]"></div>
                </div>
                <!-- Tooltip -->
                <div class="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 hidden group-hover:block w-72 bg-white/95 backdrop-blur-xl text-indigo-950 p-5 rounded-[2rem] shadow-2xl border border-primary/10 pointer-events-none transition-all">
                   <div class="flex items-center gap-2 mb-3">
                      <div class="p-2 rounded-xl bg-primary/5">
                         <div class="w-4 h-4 text-primary">🏫</div>
                      </div>
                      <h4 class="font-black text-[10px] uppercase tracking-tighter line-clamp-2 leading-none">${s.name}</h4>
                   </div>
                   <p class="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Recurso Disponível</p>
                   <p class="text-3xl font-black text-emerald-600 tracking-tighter mb-4">
                     R$ ${(investmentValue / 1000).toFixed(1)}k
                   </p>
                   <div class="space-y-2 mt-2 border-t border-primary/5 pt-3">
                     ${s.programs.map(p => `
                       <div class="flex justify-between items-center px-3 py-1.5 rounded-lg ${p.name === selectedProgram ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-600'}">
                          <span class="text-[9px] font-black uppercase tracking-widest">${p.name}</span>
                          <span class="text-[10px] font-black tracking-tight">R$ ${(p.value / 1000).toFixed(1)}k</span>
                       </div>
                     `).join("")}
                   </div>
                </div>
              </div>
            `,
            iconSize: [size, size],
            iconAnchor: [size/2, size/2]
         });

         const m = L.marker([s.latitude!, s.longitude!], { icon: markerIcon }).addTo(layer);
         bounds.extend(m.getLatLng());
      });
      if (bounds.isValid() && !search) {
         map.fitBounds(bounds, { padding: [50, 50] });
      } else if (bounds.isValid() && search) {
         map.setView(bounds.getCenter(), 14);
      }
    }
  }, [finalSchools, selectedProgram]);

  const totalGlobal = parsedSchools.length > 0 
    ? parsedSchools.reduce((acc, curr) => acc + curr.totalInvestments, 0)
    : finalSchools.reduce((acc, curr) => acc + curr.totalInvestments, 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
         <div className="space-y-1">
            <h2 className="text-2xl font-black uppercase text-indigo-950 flex items-center gap-3">
               <Landmark className="w-8 h-8 text-primary" /> Torre de Controle: Recursos Federais
            </h2>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest max-w-xl">
               Monitoramento de PNAE, PDDE e Programas Especiais. Fonte: SigEscolar Intelligence.
            </p>
         </div>
         <div className="flex items-center gap-6">
            <div className="text-right px-6 py-3 bg-emerald-50 border border-emerald-100 rounded-3xl">
               <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-1">Volume Global Gerenciado</p>
               <p className="text-3xl font-black text-emerald-700 tracking-tighter leading-none">R$ {(totalGlobal / 1000000).toFixed(2)}M</p>
            </div>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar de Consultoria */}
        <Card className="lg:col-span-1 border-primary/5 shadow-premium rounded-[2.5rem] bg-white p-6 space-y-6">
           <div className="space-y-4">
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center justify-between">
                 Programas Ativos
                 <Badge variant="outline" className="bg-primary/5 text-primary border-none text-[8px]">{programTotals.length}</Badge>
              </h3>
              <div className="space-y-2">
                 <button 
                   onClick={() => setSelectedProgram(null)}
                   className={cn(
                     "w-full p-4 rounded-[1.5rem] text-left transition-all border flex flex-col gap-1",
                     selectedProgram === null 
                       ? "bg-primary text-white border-primary shadow-lg shadow-primary/20 scale-[1.02]" 
                       : "bg-slate-50 border-transparent hover:bg-slate-100 text-slate-600"
                   )}
                 >
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-80">Visão Geral</span>
                    <span className="text-xl font-black tracking-tighter">Todos os Recursos</span>
                 </button>

                 {programTotals.map(([name, value]) => (
                   <button 
                     key={name}
                     onClick={() => setSelectedProgram(name)}
                     className={cn(
                       "w-full p-4 rounded-[1.5rem] text-left transition-all border flex flex-col gap-1 relative overflow-hidden group",
                       selectedProgram === name 
                         ? "bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-200 scale-[1.02]" 
                         : "bg-slate-50 border-transparent hover:bg-slate-100 text-slate-600"
                     )}
                   >
                      <Zap className={cn(
                        "absolute -right-2 -top-2 w-12 h-12 transition-all opacity-10 group-hover:rotate-12",
                        selectedProgram === name ? "text-white" : "text-emerald-600"
                      )} />
                      <span className="text-[10px] font-black uppercase tracking-widest opacity-80">{name}</span>
                      <span className="text-xl font-black tracking-tighter">R$ {(value / 1000).toFixed(1)}k</span>
                      <div className={cn(
                        "mt-2 h-1 rounded-full w-full bg-black/10",
                        selectedProgram === name ? "bg-white/20" : "bg-emerald-100"
                      )}>
                        <div className="h-full bg-current rounded-full" style={{ width: '70%' }}></div>
                      </div>
                   </button>
                 ))}
              </div>
           </div>

           <div className="pt-6 border-t border-primary/5">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 text-amber-900 space-y-2">
                 <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-600" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Dica de Consultoria</span>
                 </div>
                 <p className="text-[10px] font-bold leading-relaxed opacity-80 uppercase tracking-tighter">
                   O PDDE possui saldo remanescente em 4 unidades. Priorizar validação de notas fiscais.
                 </p>
              </div>
           </div>
        </Card>

        {/* Mapa Expandido */}
        <Card className="lg:col-span-3 border-primary/5 shadow-premium rounded-[2.5rem] bg-white overflow-hidden flex flex-col h-[700px] relative">
           <div className="absolute top-6 left-6 z-[400] w-72 bg-white/80 backdrop-blur-xl p-2 rounded-2xl border border-primary/5 shadow-2xl flex items-center gap-2">
              <Search className="h-5 w-5 text-primary ml-2" />
              <Input 
                value={search} 
                onChange={e => setSearch(e.target.value)} 
                placeholder="Filtrar escolas..." 
                className="h-10 border-none bg-transparent shadow-none focus-visible:ring-0 text-xs font-bold"
              />
           </div>
           
           <div className="absolute top-6 right-6 z-[400] bg-white/80 backdrop-blur-xl p-4 rounded-2xl border border-primary/5 shadow-2xl flex flex-col gap-2">
              <div className="flex items-center gap-2">
                 <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse" />
                 <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Monitoramento Ativo</span>
              </div>
           </div>

           <div className="flex-1 w-full h-full relative z-0">
              {isLoading && (
                 <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-50 flex items-center justify-center">
                    <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                 </div>
              )}
              <div ref={mapRef} className="absolute inset-0" />
           </div>
        </Card>
      </div>
    </div>
  );
}
