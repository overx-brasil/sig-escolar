import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Search, Loader2, Wand2, MapPin } from "lucide-react";
import { haversineKm } from "@/lib/haversine";
import { logAudit } from "@/lib/auditLog";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const makeSchoolIcon = (color: string) => new L.DivIcon({
  className: "",
  html: `<div style="background:${color};width:28px;height:28px;border-radius:50%;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:12px;">E</div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

const studentIcon = new L.DivIcon({
  className: "",
  html: `<div style="background:#3498DB;width:32px;height:32px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;color:white;font-size:16px;">📍</div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

interface LotteryReassignmentMapProps {
  configId?: string;
}

export default function LotteryReassignmentMap({ configId }: LotteryReassignmentMapProps) {
  const queryClient = useQueryClient();
  const [selectedEntry, setSelectedEntry] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [filterGrade, setFilterGrade] = useState("all");
  const [filterSchool, setFilterSchool] = useState("all");
  const [autoAssigning, setAutoAssigning] = useState(false);
  const [autoProgress, setAutoProgress] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [confirmReassign, setConfirmReassign] = useState<{ entry: any; school: any; distance?: number } | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const { data: waitListEntries } = useQuery({
    queryKey: ["lottery-waitlist", configId],
    enabled: !!configId,
    queryFn: async () => {
      const { data } = await supabase.from("enrollment_lottery_entries")
        .select("*, school1:school_preference_1(id,name), school2:school_preference_2(id,name), school3:school_preference_3(id,name)")
        .eq("lottery_config_id", configId!)
        .in("result_status", ["lista_espera", "inscrito"])
        .order("result_position");
      return data || [];
    },
  });

  const { data: schools } = useQuery({
    queryKey: ["schools-with-vacancy"],
    queryFn: async () => {
      const { data: schoolsData } = await supabase.from("schools").select("id, name, latitude, longitude").order("name");
      const { data: classes } = await supabase.from("classes").select("id, school_id, grade, max_students").eq("is_active", true);
      const { data: enrollments } = await supabase.from("enrollments").select("class_id").eq("status", "Matriculado");
      const countMap: Record<string, number> = {};
      enrollments?.forEach(e => { countMap[e.class_id] = (countMap[e.class_id] || 0) + 1; });

      return (schoolsData || []).map(s => {
        const sClasses = (classes || []).filter(c => c.school_id === s.id);
        const totalVac = sClasses.reduce((sum, c) => sum + Math.max(0, (c.max_students || 30) - (countMap[c.id] || 0)), 0);
        const gradeVac: Record<string, number> = {};
        sClasses.forEach(c => {
          const avail = Math.max(0, (c.max_students || 30) - (countMap[c.id] || 0));
          gradeVac[c.grade] = (gradeVac[c.grade] || 0) + avail;
        });
        return { ...s, totalVac, gradeVac };
      }).filter(s => s.latitude && s.longitude);
    },
  });

  const filtered = (waitListEntries || []).filter((e: any) => {
    if (search && !e.student_name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterGrade !== "all" && e.desired_grade !== filterGrade) return false;
    if (filterSchool !== "all" && e.school_preference_1 !== filterSchool && e.school_preference_2 !== filterSchool && e.school_preference_3 !== filterSchool) return false;
    return true;
  });

  const dropdownResults = useMemo(() => {
    if (!search.trim() || !waitListEntries?.length) return [];
    return waitListEntries
      .filter((e: any) => {
        if (!e.student_name.toLowerCase().includes(search.toLowerCase())) return false;
        if (filterSchool !== "all" && e.school_preference_1 !== filterSchool && e.school_preference_2 !== filterSchool && e.school_preference_3 !== filterSchool) return false;
        return true;
      })
      .slice(0, 8);
  }, [search, waitListEntries, filterSchool]);

  const grades = [...new Set((waitListEntries || []).map((e: any) => e.desired_grade))].sort();

  const suggestions = useMemo(() => {
    if (!selectedEntry || !schools?.length) return [];
    if (!selectedEntry.address_latitude) return schools.filter(s => (s.gradeVac[selectedEntry.desired_grade] || 0) > 0);
    return schools
      .filter(s => (s.gradeVac[selectedEntry.desired_grade] || 0) > 0)
      .map(s => ({
        ...s,
        distance: haversineKm(Number(selectedEntry.address_latitude), Number(selectedEntry.address_longitude), Number(s.latitude), Number(s.longitude)),
      }))
      .sort((a, b) => a.distance - b.distance);
  }, [selectedEntry, schools]);

  const getSchoolColor = useCallback((s: any) => {
    if (selectedEntry && (s.gradeVac[selectedEntry.desired_grade] || 0) <= 0) return "#E74C3C";
    if (s.totalVac <= 0) return "#E74C3C";
    if (s.totalVac < 5) return "#F39C12";
    return "#27AE60";
  }, [selectedEntry]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;
    const map = L.map(mapContainerRef.current).setView([-4.3317, -40.1522], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
    }).addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = L.layerGroup().addTo(map);
    return () => { map.remove(); mapInstanceRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    schools?.forEach(s => {
      const color = getSchoolColor(s);
      const marker = L.marker([Number(s.latitude), Number(s.longitude)], { icon: makeSchoolIcon(color) });
      let popupHtml = `<div style="font-size:13px"><b>${s.name}</b><br/>Vagas totais: ${s.totalVac}`;
      if (selectedEntry) {
        popupHtml += `<br/>Vagas (${selectedEntry.desired_grade}): ${s.gradeVac[selectedEntry.desired_grade] || 0}`;
        if (selectedEntry.address_latitude) {
          const dist = haversineKm(Number(selectedEntry.address_latitude), Number(selectedEntry.address_longitude), Number(s.latitude), Number(s.longitude));
          popupHtml += `<br/>Distância: ${dist.toFixed(1)} km`;
        }
      }
      popupHtml += `</div>`;
      marker.bindPopup(popupHtml);
      layer.addLayer(marker);
    });

    if (selectedEntry?.address_latitude) {
      const lat = Number(selectedEntry.address_latitude);
      const lng = Number(selectedEntry.address_longitude);
      map.setView([lat, lng], 13);
      const sm = L.marker([lat, lng], { icon: studentIcon });
      sm.bindPopup(`<b>${selectedEntry.student_name}</b><br/>${selectedEntry.desired_grade}`);
      layer.addLayer(sm);
      [1, 2, 3, 5].forEach(r => {
        layer.addLayer(L.circle([lat, lng], { radius: r * 1000, color: "#3498DB", fillOpacity: 0.03, weight: 1, dashArray: "5,5" }));
      });
      [selectedEntry.school_preference_1, selectedEntry.school_preference_2, selectedEntry.school_preference_3]
        .filter(Boolean).forEach(sid => {
          const s = schools?.find(sc => sc.id === sid);
          if (!s) return;
          layer.addLayer(L.polyline([[lat, lng], [Number(s.latitude), Number(s.longitude)]], { color: "#E74C3C", weight: 2, dashArray: "8,4" }));
        });
    }
  }, [schools, selectedEntry, getSchoolColor]);

  const handleReassign = async (entry: any, school: any, distance?: number) => {
    const { error } = await supabase.from("enrollment_lottery_entries").update({
      result_status: "remanejado",
      reassignment_school_id: school.id,
      reassignment_distance_km: distance || null,
    } as any).eq("id", entry.id);

    if (error) { toast.error(error.message); return; }

    await supabase.from("enrollment_lottery_log").insert({
      lottery_config_id: configId,
      action: "remanejamento_manual",
      entry_id: entry.id,
      details: { school_id: school.id, school_name: school.name, distance_km: distance?.toFixed(2) },
    } as any);

    logAudit({ action: "UPDATE", table_name: "enrollment_lottery_entries", record_id: entry.id, module: "Sorteio", new_values: { reassignment_school_id: school.id } });
    toast.success(`${entry.student_name} remanejado para ${school.name}`);
    setSelectedEntry(null);
    queryClient.invalidateQueries({ queryKey: ["lottery-waitlist"] });
  };

  const handleAutoReassign = async () => {
    if (!waitListEntries?.length || !schools?.length) return;
    setAutoAssigning(true);
    setAutoProgress(0);
    let reassigned = 0;
    let noCoords = 0;
    let noVacancy = 0;
    const total = waitListEntries.length;

    for (let i = 0; i < total; i++) {
      const entry = waitListEntries[i];
      setAutoProgress(Math.round(((i + 1) / total) * 100));

      if (!entry.address_latitude) { noCoords++; continue; }
      const candidates = schools
        .filter(s => (s.gradeVac[entry.desired_grade] || 0) > 0)
        .map(s => ({ ...s, dist: haversineKm(Number(entry.address_latitude), Number(entry.address_longitude), Number(s.latitude), Number(s.longitude)) }))
        .sort((a, b) => a.dist - b.dist);

      if (candidates.length > 0) {
        const best = candidates[0];
        await supabase.from("enrollment_lottery_entries").update({
          result_status: "remanejado",
          reassignment_school_id: best.id,
          reassignment_distance_km: best.dist,
        } as any).eq("id", entry.id);
        await supabase.from("enrollment_lottery_log").insert({
          lottery_config_id: configId,
          action: "remanejamento_automatico",
          entry_id: entry.id,
          details: { school_id: best.id, school_name: best.name, distance_km: best.dist.toFixed(2) },
        } as any);
        best.gradeVac[entry.desired_grade]--;
        reassigned++;
      } else {
        noVacancy++;
      }
    }

    setAutoAssigning(false);
    setAutoProgress(0);
    const parts = [`${reassigned} aluno(s) remanejado(s)`];
    if (noCoords > 0) parts.push(`${noCoords} sem endereço`);
    if (noVacancy > 0) parts.push(`${noVacancy} sem vagas`);
    toast.success(parts.join(" · "));
    queryClient.invalidateQueries({ queryKey: ["lottery-waitlist"] });
  };

  const selectStudent = (entry: any) => {
    setSelectedEntry(entry);
    setShowDropdown(false);
    setSearch("");
  };

  const totalEntries = waitListEntries?.length || 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left panel */}
      <div className="lg:col-span-3 space-y-3">
        {/* Dynamic search */}
        <div ref={searchRef} className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
          <Input
            placeholder="Digite o nome do aluno..."
            value={search}
            onChange={e => { setSearch(e.target.value); setShowDropdown(true); }}
            onFocus={() => { if (search.trim()) setShowDropdown(true); }}
            className="pl-8 h-9 text-sm"
          />
          {showDropdown && dropdownResults.length > 0 && (
            <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-background border rounded-md shadow-lg max-h-[320px] overflow-y-auto">
              {dropdownResults.map((e: any) => (
                <button
                  key={e.id}
                  className="w-full text-left px-3 py-2.5 hover:bg-accent transition-colors border-b last:border-b-0 flex items-start gap-2"
                  onClick={() => selectStudent(e)}
                >
                  <MapPin className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-medium text-sm truncate">{e.student_name}</p>
                      <Badge variant={e.result_status === "inscrito" ? "secondary" : "outline"} className="text-[10px] h-4 px-1 flex-shrink-0">
                        {e.result_status === "inscrito" ? "Inscrito" : "Espera"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{e.desired_grade}{e.result_position ? ` • Pos. #${e.result_position}` : ""}</p>
                    <div className="flex gap-1 mt-0.5">
                      {e.is_pcd && <Badge className="bg-[hsl(var(--inclusion))] text-white text-[10px] h-4 px-1">PcD</Badge>}
                      {e.is_tea && <Badge className="bg-[hsl(var(--inclusion))] text-white text-[10px] h-4 px-1">TEA</Badge>}
                      {e.is_bolsa_familia && <Badge className="bg-success text-white text-[10px] h-4 px-1">BF</Badge>}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <Select value={filterSchool} onValueChange={setFilterSchool}>
          <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Escola" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as escolas</SelectItem>
            {schools?.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filterGrade} onValueChange={setFilterGrade}>
          <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Série" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            {grades.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
          </SelectContent>
        </Select>

        <Button onClick={handleAutoReassign} disabled={autoAssigning} variant="outline" size="sm" className="w-full gap-2">
          {autoAssigning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
          Distribuir Vagas Automaticamente
        </Button>
        {autoAssigning && <Progress value={autoProgress} className="h-2" />}

        {/* Counter */}
        <p className="text-xs text-muted-foreground">
          {filtered.length === totalEntries
            ? `${totalEntries} criança(s) aguardando vaga`
            : `${filtered.length} de ${totalEntries} criança(s)`}
        </p>

        <div className="space-y-2 max-h-[500px] overflow-y-auto">
          {filtered.map((e: any) => (
            <Card
              key={e.id}
              className={`cursor-pointer transition-all ${selectedEntry?.id === e.id ? "border-primary ring-2 ring-primary/30 shadow-md" : "hover:border-primary/50"}`}
              onClick={() => selectStudent(e)}
            >
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-sm">{e.student_name}</p>
                  <Badge variant={e.result_status === "inscrito" ? "secondary" : "outline"} className="text-[10px] h-4 px-1.5">
                    {e.result_status === "inscrito" ? "Inscrito" : "Lista de Espera"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{e.desired_grade}{e.result_position ? ` • Pos. #${e.result_position}` : ""}</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {e.is_pcd && <Badge className="bg-[hsl(var(--inclusion))] text-white text-xs">PcD</Badge>}
                  {e.is_tea && <Badge className="bg-[hsl(var(--inclusion))] text-white text-xs">TEA</Badge>}
                  {e.is_bolsa_familia && <Badge className="bg-success text-white text-xs">BF</Badge>}
                </div>
                {e.school1?.name && <p className="text-xs text-muted-foreground mt-1">1ª: {e.school1.name}</p>}
              </CardContent>
            </Card>
          ))}
          {!filtered.length && <p className="text-sm text-muted-foreground text-center py-4">Fila de espera vazia.</p>}
        </div>
      </div>

      {/* Center: Map */}
      <div className="lg:col-span-6">
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <div ref={mapContainerRef} style={{ height: "600px", width: "100%" }} />
          </CardContent>
        </Card>
      </div>

      {/* Right panel: suggestions */}
      <div className="lg:col-span-3 space-y-3">
        <h3 className="font-semibold text-sm">Escolas Mais Próximas</h3>
        {selectedEntry ? (
          suggestions.length > 0 ? (
            <div className="space-y-2 max-h-[560px] overflow-y-auto">
              {suggestions.map((s: any) => (
                <Card key={s.id}>
                  <CardContent className="p-3">
                    <div className="flex items-start gap-2">
                      <div className="w-3 h-3 rounded-full mt-1 flex-shrink-0" style={{ background: getSchoolColor(s) }} />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{s.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {s.distance !== undefined ? `${s.distance.toFixed(1)} km` : "—"} • {s.gradeVac[selectedEntry.desired_grade] || 0} vagas
                        </p>
                        <Button
                          size="sm"
                          className="mt-2 h-7 text-xs w-full"
                          onClick={() => setConfirmReassign({ entry: selectedEntry, school: s, distance: s.distance })}
                        >
                          Confirmar Matrícula
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhuma escola com vagas para {selectedEntry.desired_grade}</p>
          )
        ) : (
          <p className="text-sm text-muted-foreground">Selecione uma criança na lista para ver escolas próximas com vagas.</p>
        )}
      </div>

      {/* Confirmation dialog */}
      <AlertDialog open={!!confirmReassign} onOpenChange={open => { if (!open) setConfirmReassign(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Matrícula na Fila de Espera</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                <p><strong>Criança:</strong> {confirmReassign?.entry?.student_name}</p>
                <p><strong>Ano pretendido:</strong> {confirmReassign?.entry?.desired_grade}</p>
                <p><strong>Nova Escola:</strong> {confirmReassign?.school?.name}</p>
                {confirmReassign?.distance !== undefined && (
                  <p><strong>Distância da casa até a escola:</strong> {confirmReassign.distance.toFixed(1)} km</p>
                )}
                <p className="text-muted-foreground mt-2">Você tem certeza que deseja matricular esta criança nesta escola?</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              if (confirmReassign) {
                handleReassign(confirmReassign.entry, confirmReassign.school, confirmReassign.distance);
                setConfirmReassign(null);
              }
            }}>
              Confirmar Matrícula
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
