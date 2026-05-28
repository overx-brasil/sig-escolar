import { useEffect, useRef, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Navigation, Compass, ExternalLink } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Proper Leaflet Icon shadow fix
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

interface DriverMapModuleProps {
  route: any;
  students: any[];
  currentTripId?: string;
}

export function DriverMapModule({ route, students, currentTripId }: DriverMapModuleProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);

  const studentsWithCoords = useMemo(() => 
    students.filter(s => s.boarding_lat && s.boarding_lng),
    [students]
  );

  // Watch user location for real-time tracking
  useEffect(() => {
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
      },
      (err) => console.error("Erro geolocalização:", err),
      { enableHighAccuracy: true }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const map = L.map(mapRef.current, { zoomControl: false }).setView([-4.3317, -40.1522], 13);
    
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OSM",
    }).addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    mapInstanceRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Map layers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    // 1. Draw User Location
    if (userLocation) {
      const liveIcon = new L.DivIcon({
        className: "",
        html: `<div class="w-4 h-4 bg-blue-500 border-2 border-white rounded-full shadow-lg animate-pulse" />`,
        iconSize: [16, 16],
        iconAnchor: [8, 8]
      });
      L.marker(userLocation, { icon: liveIcon }).addTo(layer);
    }

    // 2. Draw Polyline (Route)
    if (route?.polyline_geojson) {
      try {
        const geojson = typeof route.polyline_geojson === 'string' 
          ? JSON.parse(route.polyline_geojson) 
          : route.polyline_geojson;
        L.geoJSON(geojson, {
          style: { color: "#3B82F6", weight: 5, opacity: 0.6 }
        }).addTo(layer);
      } catch (e) {
         // Fallback if geojson is invalid or not present
      }
    }

    // 3. Draw Student Stops
    studentsWithCoords.forEach((s) => {
      const lat = Number(s.boarding_lat);
      const lng = Number(s.boarding_lng);
      
      const stopIcon = new L.DivIcon({
        className: "",
        html: `<div class="w-8 h-8 bg-slate-900 border-2 border-white rounded-xl shadow-xl flex items-center justify-center text-white text-[10px] font-black">🎒</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      const marker = L.marker([lat, lng], { icon: stopIcon });
      marker.bindPopup(`
        <div class="p-2 space-y-2">
          <p class="font-black text-xs uppercase">${s.students?.full_name || "Aluno"}</p>
          <p class="text-[10px] text-muted-foreground uppercase">${s.boarding_point || "Ponto de Embarque"}</p>
          <a href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}" target="_blank" class="block w-full bg-blue-600 text-white text-center py-2 rounded-lg text-xs font-bold uppercase transition-colors hover:bg-blue-700">Explorar Rota</a>
        </div>
      `);
      layer.addLayer(marker);
    });

    if (studentsWithCoords.length > 0) {
      const bounds = L.latLngBounds(studentsWithCoords.map(s => [Number(s.boarding_lat), Number(s.boarding_lng)]));
      if (userLocation) bounds.extend(userLocation);
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [studentsWithCoords, route, userLocation]);

  const openInWaze = (lat: number, lng: number) => {
    window.open(`https://waze.com/ul?ll=${lat},${lng}&navigate=yes`, "_blank");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-2">
        <div className="flex flex-col">
          <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Auxiliar de Navegação</span>
          <h3 className="text-lg font-black uppercase text-slate-900">{route?.name || "Mapa da Rota"}</h3>
        </div>
        <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20 font-black uppercase text-[10px] py-1 gap-1">
          <Navigation className="h-3 w-3" /> GPS Ativo
        </Badge>
      </div>

      <Card className="rounded-[2.5rem] overflow-hidden border-none shadow-2xl shadow-slate-200 h-[60vh] relative">
        <CardContent className="p-0 h-full">
           <div ref={mapRef} className="w-full h-full z-0" />
           
           {/* Floating Re-center Action */}
           {userLocation && (
             <Button 
               onClick={() => mapInstanceRef.current?.setView(userLocation, 15)}
               className="absolute bottom-6 right-6 z-[400] w-14 h-14 rounded-2xl bg-white shadow-2xl border border-slate-100 text-slate-900 hover:bg-slate-50 transition-all flex items-center justify-center p-0"
             >
                <Compass className="h-6 w-6" />
             </Button>
           )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3">
        {studentsWithCoords.slice(0, 3).map((s, idx) => (
          <div key={idx} className="p-5 rounded-[2rem] bg-white border border-slate-100 flex items-center justify-between group hover:border-blue-200 transition-all shadow-sm">
            <div className="flex items-center gap-4">
               <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500 transition-colors">
                  <MapPin className="h-5 w-5" />
               </div>
               <div className="flex flex-col">
                  <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Próxima Parada</span>
                  <span className="text-sm font-black text-slate-900 uppercase truncate max-w-[150px]">{s.students?.full_name}</span>
               </div>
            </div>
            <div className="flex gap-2">
               <Button 
                 variant="ghost" 
                 size="icon" 
                 className="rounded-xl hover:bg-emerald-50 text-emerald-600"
                 onClick={() => openInWaze(Number(s.boarding_lat), Number(s.boarding_lng))}
               >
                  <Navigation className="h-5 w-5" />
               </Button>
               <Button 
                 variant="ghost" 
                 size="icon" 
                 className="rounded-xl hover:bg-blue-50 text-blue-600"
                 onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${s.boarding_lat},${s.boarding_lng}`, "_blank")}
               >
                  <ExternalLink className="h-5 w-5" />
               </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
