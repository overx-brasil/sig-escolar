import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Plus, Fuel, DollarSign, Route, Users, FileText, MapPin, ClipboardList } from "lucide-react";
import { format } from "date-fns";

interface TripsTabProps {
  routes: any[];
  vehicles: any[];
  trips: any[];
  transportStudents: any[];
  tripAttendance: any[];
  canManage: boolean;
  selectedTripRoute: string;
  tripDate: string;
  onSelectTripRoute: (v: string) => void;
  onSetTripDate: (v: string) => void;
  onAddTrip: (form: any) => void;
  onToggleBoarding: (data: { tripId: string; studentId: string; boarded: boolean }) => void;
  onExportPnatePDF: () => void;
}

export function TripsTab({
  routes, vehicles, trips, transportStudents, tripAttendance, canManage,
  selectedTripRoute, tripDate, onSelectTripRoute, onSetTripDate,
  onAddTrip, onToggleBoarding, onExportPnatePDF,
}: TripsTabProps) {
  const [tripDialog, setTripDialog] = useState(false);
  const [form, setForm] = useState({ route_id: "", vehicle_id: "", trip_date: format(new Date(), "yyyy-MM-dd"), shift: "Manhã", km_start: "", km_end: "", fuel_liters: "", fuel_cost: "", maintenance_cost: "", observations: "" });

  const totalKm = trips.reduce((s: number, t: any) => s + (Number(t.km_total) || 0), 0);
  const totalFuelCost = trips.reduce((s: number, t: any) => s + (Number(t.fuel_cost) || 0), 0);
  const totalMaintCost = trips.reduce((s: number, t: any) => s + (Number(t.maintenance_cost) || 0), 0);
  const totalCost = totalFuelCost + totalMaintCost;
  const costPerStudent = transportStudents.length > 0 ? totalCost / transportStudents.length : 0;
  const fmt = (v: number) => `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

  const handleAdd = () => {
    onAddTrip(form);
    setTripDialog(false);
    setForm({ route_id: "", vehicle_id: "", trip_date: format(new Date(), "yyyy-MM-dd"), shift: "Manhã", km_start: "", km_end: "", fuel_liters: "", fuel_cost: "", maintenance_cost: "", observations: "" });
  };

  // Boarding logic
  const routeStudents = transportStudents.filter((ts: any) => ts.route_id === selectedTripRoute);
  const currentTrip = trips.find((t: any) => t.route_id === selectedTripRoute && t.trip_date === tripDate);
  const boardedIds = new Set(tripAttendance.filter((a: any) => a.boarded).map((a: any) => a.student_id));

  return (
    <Tabs defaultValue="trips" className="space-y-4">
      <TabsList>
        <TabsTrigger value="trips" className="gap-1"><Fuel className="h-3.5 w-3.5" />Km / Custos</TabsTrigger>
        <TabsTrigger value="boarding" className="gap-1"><ClipboardList className="h-3.5 w-3.5" />Presença no Embarque</TabsTrigger>
      </TabsList>

      <TabsContent value="trips" className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          {canManage && (
            <Dialog open={tripDialog} onOpenChange={setTripDialog}>
              <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" />Registrar Viagem</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Registrar Viagem</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium mb-1 block">Rota *</label>
                    <Select value={form.route_id} onValueChange={v => { const route = routes.find((r: any) => r.id === v); setForm(p => ({ ...p, route_id: v, vehicle_id: route?.vehicle_id || "" })); }}>
                      <SelectTrigger><SelectValue placeholder="Selecione a rota" /></SelectTrigger>
                      <SelectContent>{routes.filter((r: any) => r.is_active).map((r: any) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="text-sm font-medium mb-1 block">Data</label><Input type="date" value={form.trip_date} onChange={e => setForm(p => ({ ...p, trip_date: e.target.value }))} /></div>
                    <div><label className="text-sm font-medium mb-1 block">Turno</label>
                      <Select value={form.shift} onValueChange={v => setForm(p => ({ ...p, shift: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="Manhã">Manhã</SelectItem><SelectItem value="Tarde">Tarde</SelectItem><SelectItem value="Noite">Noite</SelectItem></SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input placeholder="Km Início" type="number" value={form.km_start} onChange={e => setForm(p => ({ ...p, km_start: e.target.value }))} />
                    <Input placeholder="Km Final" type="number" value={form.km_end} onChange={e => setForm(p => ({ ...p, km_end: e.target.value }))} />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <Input placeholder="Litros" type="number" value={form.fuel_liters} onChange={e => setForm(p => ({ ...p, fuel_liters: e.target.value }))} />
                    <Input placeholder="Custo Comb. (R$)" type="number" value={form.fuel_cost} onChange={e => setForm(p => ({ ...p, fuel_cost: e.target.value }))} />
                    <Input placeholder="Manutenção (R$)" type="number" value={form.maintenance_cost} onChange={e => setForm(p => ({ ...p, maintenance_cost: e.target.value }))} />
                  </div>
                  <Input placeholder="Observações" value={form.observations} onChange={e => setForm(p => ({ ...p, observations: e.target.value }))} />
                  <Button onClick={handleAdd} disabled={!form.route_id} className="w-full">Registrar Viagem</Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
          <Button variant="outline" size="sm" onClick={onExportPnatePDF}><FileText className="h-4 w-4 mr-2" />Relatório PNATE (PDF)</Button>
        </div>

        <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
          <MetricCard title="Km Total" value={`${totalKm.toFixed(0)} km`} icon={<Route className="h-6 w-6" />} />
          <MetricCard title="Combustível" value={fmt(totalFuelCost)} icon={<Fuel className="h-6 w-6" />} borderColor="border-l-amber-500" />
          <MetricCard title="Custo Total" value={fmt(totalCost)} icon={<DollarSign className="h-6 w-6" />} borderColor="border-l-destructive" />
          <MetricCard title="Custo/Aluno" value={fmt(costPerStudent)} icon={<Users className="h-6 w-6" />} />
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base">Viagens Registradas</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead><TableHead>Rota</TableHead><TableHead>Veículo</TableHead><TableHead>Turno</TableHead>
                  <TableHead className="text-right">Km</TableHead><TableHead className="text-right">Litros</TableHead>
                  <TableHead className="text-right">Custo Comb.</TableHead><TableHead className="text-right">Manutenção</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trips.slice(0, 30).map((t: any) => (
                  <TableRow key={t.id}>
                    <TableCell>{format(new Date(t.trip_date), "dd/MM/yyyy")}</TableCell>
                    <TableCell className="font-medium">{t.transport_routes?.name || "—"}</TableCell>
                    <TableCell>{t.transport_vehicles?.plate || "—"}</TableCell>
                    <TableCell>{t.shift || "—"}</TableCell>
                    <TableCell className="text-right">{Number(t.km_total || 0).toFixed(1)}</TableCell>
                    <TableCell className="text-right">{Number(t.fuel_liters || 0).toFixed(1)}</TableCell>
                    <TableCell className="text-right">R$ {Number(t.fuel_cost || 0).toFixed(2)}</TableCell>
                    <TableCell className="text-right">R$ {Number(t.maintenance_cost || 0).toFixed(2)}</TableCell>
                  </TableRow>
                ))}
                {trips.length === 0 && <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Nenhuma viagem registrada</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="boarding" className="space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div>
            <label className="text-sm font-medium mb-1 block">Rota</label>
            <Select value={selectedTripRoute} onValueChange={onSelectTripRoute}>
              <SelectTrigger className="w-[220px]"><SelectValue placeholder="Selecione a rota" /></SelectTrigger>
              <SelectContent>{routes.filter((r: any) => r.is_active).map((r: any) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Data</label>
            <Input type="date" value={tripDate} onChange={e => onSetTripDate(e.target.value)} className="w-[180px]" />
          </div>
        </div>

        {selectedTripRoute ? (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Presença — {routes.find((r: any) => r.id === selectedTripRoute)?.name || ""}</CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="default">{boardedIds.size} embarcados</Badge>
                  <Badge variant="secondary">{routeStudents.length - boardedIds.size} ausentes</Badge>
                </div>
              </div>
              {!currentTrip && <p className="text-sm text-muted-foreground">Nenhuma viagem registrada para esta data. Registre na aba "Km/Custos" primeiro.</p>}
            </CardHeader>
            {currentTrip && (
              <CardContent>
                <div className="space-y-2">
                  {routeStudents.map((ts: any) => {
                    const isBoarded = boardedIds.has(ts.student_id);
                    return (
                      <div key={ts.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50">
                        <Checkbox checked={isBoarded} onCheckedChange={(checked) => onToggleBoarding({ tripId: currentTrip.id, studentId: ts.student_id, boarded: !!checked })} />
                        <span className={`text-sm flex-1 ${isBoarded ? "font-medium" : "text-muted-foreground"}`}>{ts.students?.full_name}</span>
                        {ts.boarding_point && <span className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />{ts.boarding_point}</span>}
                        {isBoarded && <Badge variant="outline" className="text-[10px]">Embarcou</Badge>}
                      </div>
                    );
                  })}
                  {routeStudents.length === 0 && <p className="text-center text-muted-foreground py-4">Nenhum aluno vinculado a esta rota</p>}
                </div>
              </CardContent>
            )}
          </Card>
        ) : (
          <Card><CardContent className="py-8 text-center text-muted-foreground">Selecione uma rota para registrar presença no embarque</CardContent></Card>
        )}
      </TabsContent>
    </Tabs>
  );
}
