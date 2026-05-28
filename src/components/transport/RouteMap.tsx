import { useEffect, useRef, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const ROUTE_COLORS = [
  "#1B4F72", "#E74C3C", "#27AE60", "#F39C12", "#8E44AD",
  "#16A085", "#D35400", "#2980B9", "#C0392B", "#2ECC71",
];

interface RouteMapProps {
  routes: any[];
  transportStudents: any[];
  canManage: boolean;
}

export function RouteMap({ routes, transportStudents, canManage }: RouteMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  const studentsWithCoords = useMemo(() =>
    transportStudents.filter((ts: any) => ts.boarding_lat && ts.boarding_lng),
    [transportStudents]
  );

  const routeColorMap = useMemo(() => {
    const map: Record<string, string> = {};
    routes.forEach((r: any, i: number) => { map[r.id] = ROUTE_COLORS[i % ROUTE_COLORS.length]; });
    return map;
  }, [routes]);

  const center = useMemo(() => {
    if (studentsWithCoords.length > 0) {
      return {
        lat: studentsWithCoords.reduce((s: number, ts: any) => s + Number(ts.boarding_lat), 0) / studentsWithCoords.length,
        lng: studentsWithCoords.reduce((s: number, ts: any) => s + Number(ts.boarding_lng), 0) / studentsWithCoords.length,
      };
    }
    return { lat: -4.3317, lng: -40.1522 };
  }, [studentsWithCoords]);

  // Init map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;
    const map = L.map(mapRef.current).setView([center.lat, center.lng], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
    }).addTo(map);
    mapInstanceRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);
    return () => { map.remove(); mapInstanceRef.current = null; };
  }, []);

  // Update markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    // Group students by route for polylines
    const routePoints: Record<string, [number, number][]> = {};

    studentsWithCoords.forEach((ts: any) => {
      const color = routeColorMap[ts.route_id] || ROUTE_COLORS[0];
      const icon = new L.DivIcon({
        className: "",
        html: `<div style="background:${color};width:22px;height:22px;border-radius:50%;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;color:white;font-size:10px;">🎒</div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      const lat = Number(ts.boarding_lat);
      const lng = Number(ts.boarding_lng);
      const marker = L.marker([lat, lng], { icon });
      marker.bindPopup(`<div style="font-size:13px"><b>${ts.students?.full_name || "Aluno"}</b><br/>${ts.transport_routes?.name || "Rota"}<br/>${ts.boarding_point || ""}</div>`);
      layer.addLayer(marker);

      if (!routePoints[ts.route_id]) routePoints[ts.route_id] = [];
      routePoints[ts.route_id].push([lat, lng]);
    });

    // Draw route polylines connecting boarding points
    Object.entries(routePoints).forEach(([routeId, points]) => {
      if (points.length < 2) return;
      const color = routeColorMap[routeId] || ROUTE_COLORS[0];
      // Sort by latitude for a reasonable path
      const sorted = [...points].sort((a, b) => a[0] - b[0]);
      layer.addLayer(L.polyline(sorted, { color, weight: 3, opacity: 0.7, dashArray: "8,4" }));
    });

    // Fit bounds
    if (studentsWithCoords.length > 0) {
      const bounds = L.latLngBounds(studentsWithCoords.map((ts: any) => [Number(ts.boarding_lat), Number(ts.boarding_lng)]));
      map.fitBounds(bounds, { padding: [30, 30] });
    }
  }, [studentsWithCoords, routeColorMap]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {routes.filter((r: any) => r.is_active).map((r: any) => {
          const count = transportStudents.filter((ts: any) => ts.route_id === r.id && ts.boarding_lat && ts.boarding_lng).length;
          return (
            <Badge key={r.id} variant="outline" className="gap-1.5 text-xs">
              <span className="inline-block w-3 h-3 rounded-full" style={{ background: routeColorMap[r.id] }} />
              {r.name} ({count} pontos)
            </Badge>
          );
        })}
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div ref={mapRef} style={{ height: "500px", width: "100%" }} />
        </CardContent>
      </Card>

      {studentsWithCoords.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <p>Nenhum aluno possui coordenadas de embarque cadastradas.</p>
            {canManage && <p className="text-sm mt-2">Edite os alunos na aba "Alunos" para adicionar coordenadas de embarque.</p>}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
