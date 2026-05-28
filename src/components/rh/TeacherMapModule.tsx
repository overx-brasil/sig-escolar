import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

interface TeacherLocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  status: string;
  time: string;
}

interface TeacherMapModuleProps {
  teachers: TeacherLocation[];
}

export function TeacherMapModule({ teachers }: TeacherMapModuleProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    // Default center to Ceará coords if no teachers
    const center: [number, number] = teachers.length > 0 ? [teachers[0].lat, teachers[0].lng] : [-4.3317, -40.1522];
    
    const map = L.map(mapRef.current).setView(center, 12);
    
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OSM",
      className: "map-tiles"
    }).addTo(map);

    mapInstanceRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (teachers.length > 0) {
      const bounds = L.latLngBounds([]);
      teachers.forEach(t => {
        if (t.lat && t.lng) {
          const isAtestado = t.status === "atestado";
          const colorClass = isAtestado ? "bg-rose-500" : "bg-emerald-500";
          const borderClass = isAtestado ? "border-rose-200" : "border-emerald-200";

          const markerIcon = new L.DivIcon({
            className: "",
            html: `
              <div class="relative group">
                <div class="w-6 h-6 ${colorClass} border-4 ${borderClass} rounded-full shadow-lg z-20 relative flex items-center justify-center text-white text-[10px] font-bold">
                  P
                </div>
                <!-- Tooltip -->
                <div class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-max bg-white text-indigo-950 text-xs px-3 py-1.5 rounded-lg shadow-xl border border-primary/10 z-50">
                   <p class="font-black">${t.name}</p>
                   <p class="opacity-70">${t.status.toUpperCase()} - ${t.time}</p>
                </div>
              </div>
            `,
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          });

          const m = L.marker([t.lat, t.lng], { icon: markerIcon }).addTo(layer);
          bounds.extend(m.getLatLng());
        }
      });
      if (bounds.isValid()) {
         map.fitBounds(bounds, { padding: [50, 50] });
      }
    }
  }, [teachers]);

  return (
    <div className="w-full h-full min-h-[400px] rounded-3xl overflow-hidden relative border border-primary/5 shadow-inner">
      <div ref={mapRef} className="absolute inset-0" style={{ filter: "contrast(1.05) saturate(1.1) brightness(0.98)" }} />
    </div>
  );
}
