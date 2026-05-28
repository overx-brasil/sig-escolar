import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AddressSearch } from "@/components/transport/AddressSearch";
import { SeatMap } from "@/components/transport/SeatMap";
import { UserPlus, Trash2, AlertTriangle } from "lucide-react";

interface StudentsTabProps {
  routes: any[];
  vehicles: any[];
  transportStudents: any[];
  availableStudents: any[];
  seatReservations: any[];
  canManage: boolean;
  studentDialogOpen: boolean;
  onOpenStudentDialog: (open: boolean) => void;
  onAddStudent: (form: any) => void;
  onRemoveStudent: (id: string) => void;
  onAssignSeat: (studentTransportId: string, seatNumber: number | null) => Promise<void>;
  onBatchAssignSeats: (assignments: { studentTransportId: string; seatNumber: number }[]) => Promise<void>;
  onAddReservation: (data: any) => Promise<void>;
  onRemoveReservation: (id: string) => Promise<void>;
}

export function StudentsTab({
  routes, vehicles, transportStudents, availableStudents, seatReservations, canManage,
  studentDialogOpen, onOpenStudentDialog, onAddStudent, onRemoveStudent,
  onAssignSeat, onBatchAssignSeats, onAddReservation, onRemoveReservation,
}: StudentsTabProps) {
  const [form, setForm] = useState({ student_id: "", route_id: "", boarding_point: "", boarding_lat: "", boarding_lng: "" });
  const [search, setSearch] = useState("");

  const filteredStudents = availableStudents.filter((s: any) =>
    s.full_name.toLowerCase().includes(search.toLowerCase()) || (s.enrollment_number || "").includes(search)
  );

  const handleAdd = () => {
    onAddStudent(form);
    setForm({ student_id: "", route_id: "", boarding_point: "", boarding_lat: "", boarding_lng: "" });
    setSearch("");
  };

  // Occupancy stats
  const activeRoutes = routes.filter((r: any) => r.is_active);
  const routeStats = activeRoutes.map((r: any) => {
    const occupied = transportStudents.filter((ts: any) => ts.route_id === r.id).length;
    const capacity = vehicles.find((v: any) => v.id === r.vehicle_id)?.capacity || 0;
    const pct = capacity > 0 ? Math.round((occupied / capacity) * 100) : 0;
    return { ...r, occupied, capacity, pct, isAlert: capacity > 0 && pct >= 90, vehicle: vehicles.find((v: any) => v.id === r.vehicle_id) };
  });

  return (
    <Tabs defaultValue="list" className="space-y-4">
      <TabsList>
        <TabsTrigger value="list">Alunos Vinculados</TabsTrigger>
        <TabsTrigger value="occupancy">Ocupação por Rota</TabsTrigger>
        <TabsTrigger value="seats">Mapa de Assentos</TabsTrigger>
      </TabsList>

      <TabsContent value="list" className="space-y-4">
        {canManage && (
          <Dialog open={studentDialogOpen} onOpenChange={onOpenStudentDialog}>
            <DialogTrigger asChild>
              <Button><UserPlus className="h-4 w-4 mr-2" />Vincular Aluno</Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader><DialogTitle>Vincular Aluno a uma Rota</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">Aluno</label>
                  <Input placeholder="Buscar aluno..." value={search} onChange={e => setSearch(e.target.value)} className="mb-2" />
                  <Select value={form.student_id} onValueChange={v => setForm(p => ({ ...p, student_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Selecione o aluno" /></SelectTrigger>
                    <SelectContent>{filteredStudents.slice(0, 20).map((s: any) => <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Rota</label>
                  <Select value={form.route_id} onValueChange={v => setForm(p => ({ ...p, route_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Selecione a rota" /></SelectTrigger>
                    <SelectContent>{routes.filter((r: any) => r.is_active).map((r: any) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Ponto de Embarque</label>
                  <Input placeholder="Ex: Rua Principal, nº 100" value={form.boarding_point} onChange={e => setForm(p => ({ ...p, boarding_point: e.target.value }))} />
                </div>
                <AddressSearch initialLat={form.boarding_lat} initialLng={form.boarding_lng} onSelect={(lat, lng) => setForm(p => ({ ...p, boarding_lat: lat, boarding_lng: lng }))} placeholder="Buscar endereço de embarque..." />
                <Button onClick={handleAdd} disabled={!form.student_id || !form.route_id} className="w-full">Vincular Aluno</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
        <Card>
          <CardHeader><CardTitle>Alunos Vinculados às Rotas</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Aluno</TableHead>
                  <TableHead>Rota</TableHead>
                  <TableHead>Ponto de Embarque</TableHead>
                  <TableHead>Assento</TableHead>
                  <TableHead>Coordenadas</TableHead>
                  {canManage && <TableHead />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {transportStudents.map((ts: any) => (
                  <TableRow key={ts.id}>
                    <TableCell>{ts.students?.full_name}</TableCell>
                    <TableCell>{ts.transport_routes?.name}</TableCell>
                    <TableCell>{ts.boarding_point || "—"}</TableCell>
                    <TableCell>{ts.seat_number ? <Badge variant="outline">#{ts.seat_number}</Badge> : "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {ts.boarding_lat && ts.boarding_lng ? `${Number(ts.boarding_lat).toFixed(4)}, ${Number(ts.boarding_lng).toFixed(4)}` : "—"}
                    </TableCell>
                    {canManage && (
                      <TableCell><Button variant="ghost" size="icon" onClick={() => onRemoveStudent(ts.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
                    )}
                  </TableRow>
                ))}
                {transportStudents.length === 0 && (
                  <TableRow><TableCell colSpan={canManage ? 6 : 5} className="text-center text-muted-foreground py-8">Nenhum aluno vinculado</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="occupancy" className="space-y-4">
        <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
          <Card><CardContent className="pt-4 pb-4 text-center"><p className="text-sm text-muted-foreground">Rotas Ativas</p><p className="text-3xl font-bold">{activeRoutes.length}</p></CardContent></Card>
          <Card><CardContent className="pt-4 pb-4 text-center"><p className="text-sm text-muted-foreground">Ocupação Média</p><p className="text-3xl font-bold">{routeStats.filter(s => s.capacity > 0).length > 0 ? Math.round(routeStats.filter(s => s.capacity > 0).reduce((s, r) => s + r.pct, 0) / routeStats.filter(s => s.capacity > 0).length) : 0}%</p></CardContent></Card>
          <Card className={routeStats.filter(s => s.isAlert).length > 0 ? "border-amber-500" : ""}><CardContent className="pt-4 pb-4 text-center"><p className="text-sm text-muted-foreground flex items-center justify-center gap-1">{routeStats.filter(s => s.isAlert).length > 0 && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}Rotas em Alerta</p><p className="text-3xl font-bold">{routeStats.filter(s => s.isAlert).length}</p></CardContent></Card>
          <Card><CardContent className="pt-4 pb-4 text-center"><p className="text-sm text-muted-foreground">Alunos / Vagas</p><p className="text-3xl font-bold">{routeStats.reduce((s, r) => s + r.occupied, 0)}<span className="text-lg text-muted-foreground font-normal">/{routeStats.reduce((s, r) => s + r.capacity, 0)}</span></p></CardContent></Card>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {routeStats.map((r) => {
            const isOver = r.capacity > 0 && r.occupied > r.capacity;
            const isFull = r.capacity > 0 && r.occupied >= r.capacity && !isOver;
            const isNearFull = r.isAlert && !isFull && !isOver;
            const studentsInRoute = transportStudents.filter((ts: any) => ts.route_id === r.id);
            return (
              <Card key={r.id} className={isOver ? "border-destructive" : isNearFull || isFull ? "border-amber-500" : ""}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{r.name}</CardTitle>
                    {(isNearFull || isFull || isOver) && (
                      <Badge variant={isOver ? "destructive" : "secondary"} className={`gap-1 ${isFull ? "bg-amber-500 text-white" : isNearFull ? "bg-amber-100 text-amber-800" : ""}`}>
                        <AlertTriangle className="h-3 w-3" />{isOver ? "Superlotado" : isFull ? "Lotado" : "Quase lotado"}
                      </Badge>
                    )}
                  </div>
                  <CardDescription>{r.vehicle ? `${r.vehicle.plate} — ${r.vehicle.model || ""}` : "Sem veículo"}{r.shift && ` • ${r.shift}`}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-end justify-between">
                    <span className="text-3xl font-bold">{r.occupied}<span className="text-lg text-muted-foreground font-normal">/{r.capacity || "—"}</span></span>
                    <span className={`text-sm font-medium ${isOver ? "text-destructive" : isFull ? "text-amber-500" : "text-primary"}`}>{r.capacity === 0 ? "Sem capacidade" : `${r.pct}%`}</span>
                  </div>
                  {r.capacity > 0 && <Progress value={r.pct} className={`h-2 ${isOver ? "[&>div]:bg-destructive" : isFull ? "[&>div]:bg-amber-500" : ""}`} />}
                  {studentsInRoute.length > 0 && (
                    <details className="text-sm">
                      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Ver alunos ({r.occupied})</summary>
                      <ul className="mt-2 space-y-1 pl-4 list-disc text-muted-foreground">
                        {studentsInRoute.map((ts: any) => <li key={ts.id}>{ts.students?.full_name}{ts.boarding_point && ` — ${ts.boarding_point}`}</li>)}
                      </ul>
                    </details>
                  )}
                </CardContent>
              </Card>
            );
          })}
          {activeRoutes.length === 0 && <Card className="md:col-span-2"><CardContent className="py-8 text-center text-muted-foreground">Nenhuma rota ativa</CardContent></Card>}
        </div>
      </TabsContent>

      <TabsContent value="seats" className="space-y-4">
        <SeatMap
          routes={routes} vehicles={vehicles} transportStudents={transportStudents} canManage={canManage}
          seatReservations={seatReservations} onAssignSeat={onAssignSeat} onBatchAssignSeats={onBatchAssignSeats}
          onAddReservation={onAddReservation} onRemoveReservation={onRemoveReservation}
        />
      </TabsContent>
    </Tabs>
  );
}
