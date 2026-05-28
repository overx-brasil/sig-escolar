import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Users, Shuffle, Trash2, X, UserCheck, Shield, Heart, Plus } from "lucide-react";

export interface SeatReservation {
  id: string;
  route_id: string;
  seat_number: number;
  reservation_type: "monitora" | "acompanhante_pcd";
  occupant_name: string;
  notes?: string | null;
}

interface SeatMapProps {
  routes: any[];
  vehicles: any[];
  transportStudents: any[];
  canManage: boolean;
  seatReservations?: SeatReservation[];
  onAssignSeat: (studentTransportId: string, seatNumber: number | null) => void;
  onBatchAssignSeats?: (assignments: { studentTransportId: string; seatNumber: number }[]) => void;
  onAddReservation?: (data: { route_id: string; seat_number: number; reservation_type: string; occupant_name: string; notes: string }) => void;
  onRemoveReservation?: (id: string) => void;
}

export function SeatMap({ routes, vehicles, transportStudents, canManage, seatReservations = [], onAssignSeat, onBatchAssignSeats, onAddReservation, onRemoveReservation }: SeatMapProps) {
  const [selectedRouteId, setSelectedRouteId] = useState<string>("");
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [selectedSeatInfo, setSelectedSeatInfo] = useState<number | null>(null);
  const [reserveDialog, setReserveDialog] = useState(false);
  const [reserveSeatNum, setReserveSeatNum] = useState<number | null>(null);
  const [reserveForm, setReserveForm] = useState({ reservation_type: "monitora", occupant_name: "", notes: "" });

  const selectedRoute = routes.find((r: any) => r.id === selectedRouteId);
  const vehicle = vehicles.find((v: any) => v.id === selectedRoute?.vehicle_id);
  const routeStudents = useMemo(
    () => transportStudents.filter((ts: any) => ts.route_id === selectedRouteId),
    [transportStudents, selectedRouteId]
  );

  const routeReservations = useMemo(
    () => seatReservations.filter((sr) => sr.route_id === selectedRouteId),
    [seatReservations, selectedRouteId]
  );

  const capacity = vehicle?.capacity || 0;
  const layout = vehicle?.seat_layout || "onibus";
  const seatsPerRow = layout === "van" ? 3 : 4;
  const totalRows = capacity > 0 ? Math.ceil(capacity / seatsPerRow) : 0;
  const lastRowExtra = layout === "onibus" ? 1 : 0;

  const reservationMap = useMemo(() => {
    const map: Record<number, SeatReservation> = {};
    routeReservations.forEach((sr) => { map[sr.seat_number] = sr; });
    return map;
  }, [routeReservations]);

  const seatOccupants = useMemo(() => {
    const map: Record<number, any> = {};
    routeStudents.forEach((ts: any) => {
      if (ts.seat_number) map[ts.seat_number] = ts;
    });
    return map;
  }, [routeStudents]);

  const unassignedStudents = useMemo(
    () => routeStudents.filter((ts: any) => !ts.seat_number).sort((a: any, b: any) =>
      (a.students?.full_name || "").localeCompare(b.students?.full_name || "")
    ),
    [routeStudents]
  );

  const assignedStudents = useMemo(
    () => routeStudents.filter((ts: any) => ts.seat_number).sort((a: any, b: any) =>
      (a.seat_number || 0) - (b.seat_number || 0)
    ),
    [routeStudents]
  );

  const freeSeats = useMemo(() => {
    const free: number[] = [];
    for (let i = 1; i <= capacity; i++) {
      if (!seatOccupants[i] && !reservationMap[i]) free.push(i);
    }
    return free;
  }, [capacity, seatOccupants, reservationMap]);

  const handleBatchAssign = () => {
    if (!onBatchAssignSeats || unassignedStudents.length === 0 || freeSeats.length === 0) return;
    const count = Math.min(unassignedStudents.length, freeSeats.length);
    const assignments = unassignedStudents.slice(0, count).map((ts: any, i: number) => ({
      studentTransportId: ts.id,
      seatNumber: freeSeats[i],
    }));
    onBatchAssignSeats(assignments);
  };

  const handleClearAll = () => {
    if (!onBatchAssignSeats) return;
    const occupied = routeStudents.filter((ts: any) => ts.seat_number);
    if (occupied.length === 0) return;
    if (!window.confirm(`Remover todos os ${occupied.length} alunos dos assentos desta rota?`)) return;
    occupied.forEach((ts: any) => onAssignSeat(ts.id, null));
    setSelectedSeatInfo(null);
    setSelectedStudentId(null);
  };

  const handleSeatClick = (seatNum: number) => {
    if (!canManage) return;

    const reservation = reservationMap[seatNum];
    if (reservation) {
      setSelectedSeatInfo(prev => prev === seatNum ? null : seatNum);
      setSelectedStudentId(null);
      return;
    }

    const occupant = seatOccupants[seatNum];
    if (occupant) {
      setSelectedSeatInfo(prev => prev === seatNum ? null : seatNum);
      setSelectedStudentId(null);
    } else if (selectedStudentId) {
      onAssignSeat(selectedStudentId, seatNum);
      setSelectedStudentId(null);
      setSelectedSeatInfo(null);
      toast.success("Aluno atribuído ao assento " + seatNum);
    }
  };

  const handleOpenReserveDialog = (seatNum: number) => {
    setReserveSeatNum(seatNum);
    setReserveForm({ reservation_type: "monitora", occupant_name: "", notes: "" });
    setReserveDialog(true);
  };

  const handleSubmitReservation = () => {
    if (!onAddReservation || !reserveSeatNum || !reserveForm.occupant_name.trim()) return;
    onAddReservation({
      route_id: selectedRouteId,
      seat_number: reserveSeatNum,
      reservation_type: reserveForm.reservation_type,
      occupant_name: reserveForm.occupant_name.trim(),
      notes: reserveForm.notes.trim(),
    });
    setReserveDialog(false);
    setReserveSeatNum(null);
  };

  const renderSeat = (seatNum: number) => {
    const occupant = seatOccupants[seatNum];
    const reservation = reservationMap[seatNum];
    const isOccupied = !!occupant;
    const isReserved = !!reservation;
    const isSelectedSeat = selectedSeatInfo === seatNum;
    const hasStudentSelected = !!selectedStudentId;

    let seatClass = "";
    let title = `Assento ${seatNum}`;

    if (isReserved) {
      const isPcd = reservation.reservation_type === "acompanhante_pcd";
      seatClass = isSelectedSeat
        ? isPcd ? "bg-purple-200 border-purple-500 ring-2 ring-purple-400/40 text-purple-800 dark:bg-purple-900 dark:border-purple-400 dark:text-purple-200" : "bg-blue-200 border-blue-500 ring-2 ring-blue-400/40 text-blue-800 dark:bg-blue-900 dark:border-blue-400 dark:text-blue-200"
        : isPcd ? "bg-purple-100 border-purple-400 text-purple-700 dark:bg-purple-950 dark:border-purple-600 dark:text-purple-300" : "bg-blue-100 border-blue-400 text-blue-700 dark:bg-blue-950 dark:border-blue-600 dark:text-blue-300";
      title = `${isPcd ? "Acompanhante PcD" : "Monitora"}: ${reservation.occupant_name}`;
    } else if (isOccupied) {
      seatClass = isSelectedSeat
        ? "bg-primary/25 border-primary ring-2 ring-primary/40 text-primary"
        : "bg-primary/15 border-primary text-primary";
      title = occupant.students?.full_name;
    } else if (hasStudentSelected) {
      seatClass = "bg-emerald-100 border-emerald-400 text-emerald-700 animate-pulse dark:bg-emerald-900 dark:border-emerald-500 dark:text-emerald-300";
      title = "Clique para atribuir";
    } else {
      seatClass = "bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-950 dark:border-emerald-700 dark:text-emerald-300";
    }

    return (
      <button
        key={seatNum}
        onClick={() => handleSeatClick(seatNum)}
        onContextMenu={(e) => {
          if (!canManage || isOccupied || isReserved) return;
          e.preventDefault();
          handleOpenReserveDialog(seatNum);
        }}
        disabled={!canManage}
        className={`w-12 h-12 rounded-lg text-xs font-medium flex items-center justify-center transition-all border-2
          ${!canManage ? "cursor-default" : "cursor-pointer hover:scale-105 active:scale-95"}
          ${seatClass}`}
        title={title}
      >
        {isReserved ? (
          reservation.reservation_type === "acompanhante_pcd"
            ? <Heart className="h-4 w-4" />
            : <Shield className="h-4 w-4" />
        ) : isOccupied ? (
          <span className="truncate px-0.5 leading-tight text-[10px]">
            {occupant.students?.full_name?.split(" ")[0]}
          </span>
        ) : (
          <span>{String(seatNum).padStart(2, "0")}</span>
        )}
      </button>
    );
  };

  const renderVehicleLayout = () => {
    if (!vehicle || capacity === 0) return null;

    const seats: JSX.Element[] = [];
    let seatNum = 1;

    seats.push(
      <div key="driver-row" className="flex items-center justify-center gap-2 mb-4">
        <div className="w-12 h-12 rounded-lg bg-muted border-2 border-muted-foreground/30 flex items-center justify-center text-xs text-muted-foreground">
          🚌
        </div>
        <span className="text-sm text-muted-foreground font-medium">Motorista</span>
      </div>
    );

    seats.push(
      <div key="separator" className="border-t border-dashed border-muted-foreground/30 mb-4" />
    );

    for (let row = 0; row < totalRows && seatNum <= capacity; row++) {
      const isLastRow = row === totalRows - 1;
      const rowSeats = isLastRow && lastRowExtra ? seatsPerRow + lastRowExtra : seatsPerRow;
      const rowElements: JSX.Element[] = [];

      for (let col = 0; col < rowSeats && seatNum <= capacity; col++) {
        rowElements.push(renderSeat(seatNum));
        if (layout === "onibus" && col === 1 && !isLastRow) {
          rowElements.push(<div key={`aisle-${row}`} className="w-6" />);
        }
        if (layout === "van" && col === 1) {
          rowElements.push(<div key={`aisle-${row}`} className="w-6" />);
        }
        seatNum++;
      }

      seats.push(
        <div key={`row-${row}`} className="flex items-center justify-center gap-1.5 mb-1.5">
          {rowElements}
        </div>
      );
    }

    return seats;
  };

  const selectedSeatOccupant = selectedSeatInfo ? seatOccupants[selectedSeatInfo] : null;
  const selectedSeatReservation = selectedSeatInfo ? reservationMap[selectedSeatInfo] : null;

  const availableForStudents = capacity - routeReservations.length;

  return (
    <div className="space-y-4">
      <Select value={selectedRouteId} onValueChange={(v) => { setSelectedRouteId(v); setSelectedStudentId(null); setSelectedSeatInfo(null); }}>
        <SelectTrigger className="w-full max-w-sm">
          <SelectValue placeholder="Selecione uma rota" />
        </SelectTrigger>
        <SelectContent>
          {routes.filter((r: any) => r.is_active).map((r: any) => (
            <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {!selectedRouteId && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Selecione uma rota para visualizar o mapa de assentos.
          </CardContent>
        </Card>
      )}

      {selectedRouteId && !vehicle && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Esta rota não possui veículo atribuído.
          </CardContent>
        </Card>
      )}

      {selectedRouteId && vehicle && (
        <div className="grid gap-4 md:grid-cols-2">
          {/* Mapa de assentos */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                {vehicle.plate} — {vehicle.model || "Veículo"}
              </CardTitle>
              <CardDescription>
                {assignedStudents.length}/{availableForStudents} assentos de alunos ocupados
                {routeReservations.length > 0 && (
                  <span className="text-blue-600 dark:text-blue-400 ml-2">
                    • {routeReservations.length} reservado(s)
                  </span>
                )}
                {unassignedStudents.length > 0 && (
                  <span className="text-amber-600 dark:text-amber-400 ml-2">
                    • {unassignedStudents.length} sem assento
                  </span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {canManage && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {unassignedStudents.length > 0 && freeSeats.length > 0 && (
                    <Button size="sm" variant="default" onClick={handleBatchAssign}>
                      <Shuffle className="h-4 w-4 mr-1" />
                      Atribuir em Lote ({Math.min(unassignedStudents.length, freeSeats.length)})
                    </Button>
                  )}
                  {assignedStudents.length > 0 && (
                    <Button size="sm" variant="outline" className="text-destructive" onClick={handleClearAll}>
                      <Trash2 className="h-4 w-4 mr-1" />
                      Limpar Todos
                    </Button>
                  )}
                </div>
              )}

              {/* Instrução contextual */}
              {canManage && selectedStudentId && (
                <div className="mb-3 p-2 rounded-md bg-emerald-50 border border-emerald-200 dark:bg-emerald-950 dark:border-emerald-800">
                  <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-1">
                    <UserCheck className="h-3.5 w-3.5" />
                    Clique em um assento livre para atribuir o aluno selecionado
                  </p>
                </div>
              )}

              {canManage && !selectedStudentId && !selectedSeatInfo && (
                <div className="mb-3 p-2 rounded-md bg-muted/50 border border-muted">
                  <p className="text-xs text-muted-foreground">
                    💡 Clique com botão direito em um assento livre para reservar para monitora ou acompanhante
                  </p>
                </div>
              )}

              <div className="bg-muted/30 rounded-xl p-4 border-2 border-muted max-w-xs mx-auto">
                {renderVehicleLayout()}
              </div>

              {/* Info do assento selecionado — aluno */}
              {selectedSeatOccupant && canManage && !selectedSeatReservation && (
                <div className="mt-3 p-3 rounded-md border bg-card flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{selectedSeatOccupant.students?.full_name}</p>
                    <p className="text-xs text-muted-foreground">Assento {selectedSeatInfo}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive"
                    onClick={() => {
                      onAssignSeat(selectedSeatOccupant.id, null);
                      setSelectedSeatInfo(null);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                    Remover
                  </Button>
                </div>
              )}

              {/* Info do assento selecionado — reserva */}
              {selectedSeatReservation && canManage && (
                <div className={`mt-3 p-3 rounded-md border flex items-center justify-between ${
                  selectedSeatReservation.reservation_type === "acompanhante_pcd"
                    ? "bg-purple-50 border-purple-200 dark:bg-purple-950 dark:border-purple-800"
                    : "bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800"
                }`}>
                  <div>
                    <div className="flex items-center gap-1.5">
                      {selectedSeatReservation.reservation_type === "acompanhante_pcd"
                        ? <Heart className="h-3.5 w-3.5 text-purple-600" />
                        : <Shield className="h-3.5 w-3.5 text-blue-600" />
                      }
                      <p className="text-sm font-medium">{selectedSeatReservation.occupant_name}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {selectedSeatReservation.reservation_type === "acompanhante_pcd" ? "Acompanhante PcD/TEA" : "Monitora"} — Assento {selectedSeatInfo}
                    </p>
                    {selectedSeatReservation.notes && (
                      <p className="text-xs text-muted-foreground mt-1">{selectedSeatReservation.notes}</p>
                    )}
                  </div>
                  {onRemoveReservation && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive"
                      onClick={() => {
                        onRemoveReservation(selectedSeatReservation.id);
                        setSelectedSeatInfo(null);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      Remover
                    </Button>
                  )}
                </div>
              )}

              {/* Legenda */}
              <div className="flex flex-wrap gap-3 mt-4">
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded bg-emerald-50 border-2 border-emerald-300 dark:bg-emerald-950 dark:border-emerald-700" />
                  <span className="text-xs text-muted-foreground">Livre</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded bg-primary/15 border-2 border-primary" />
                  <span className="text-xs text-muted-foreground">Aluno</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded bg-blue-100 border-2 border-blue-400 dark:bg-blue-950 dark:border-blue-600" />
                  <span className="text-xs text-muted-foreground">Monitora</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded bg-purple-100 border-2 border-purple-400 dark:bg-purple-950 dark:border-purple-600" />
                  <span className="text-xs text-muted-foreground">Acomp. PcD</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded bg-muted border-2 border-muted-foreground/30" />
                  <span className="text-xs text-muted-foreground">Motorista</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Painel lateral — alunos e reservas */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4" />
                Alunos e Reservas
              </CardTitle>
              <CardDescription>
                {layout === "van" ? "Van (2+1)" : "Ônibus (2+2)"} • {capacity} assentos • {vehicle.driver_name || "Motorista não informado"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Reservas de monitora/acompanhante */}
              {(routeReservations.length > 0 || (canManage && freeSeats.length > 0)) && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                      Assentos Reservados ({routeReservations.length})
                    </p>
                    {canManage && freeSeats.length > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => handleOpenReserveDialog(freeSeats[0])}
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Reservar
                      </Button>
                    )}
                  </div>
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {routeReservations.sort((a, b) => a.seat_number - b.seat_number).map((sr) => (
                      <div
                        key={sr.id}
                        className={`flex items-center justify-between px-3 py-2 rounded-md text-sm ${
                          sr.reservation_type === "acompanhante_pcd"
                            ? "bg-purple-50 dark:bg-purple-950/50"
                            : "bg-blue-50 dark:bg-blue-950/50"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Badge variant="secondary" className="text-xs shrink-0">
                            {String(sr.seat_number).padStart(2, "0")}
                          </Badge>
                          {sr.reservation_type === "acompanhante_pcd"
                            ? <Heart className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                            : <Shield className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                          }
                          <span className="truncate">{sr.occupant_name}</span>
                        </div>
                        {canManage && onRemoveReservation && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-destructive shrink-0"
                            onClick={() => onRemoveReservation(sr.id)}
                            title="Remover reserva"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Alunos sem assento */}
              {unassignedStudents.length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2 text-amber-600 dark:text-amber-400">
                    Sem assento ({unassignedStudents.length})
                  </p>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {unassignedStudents.map((ts: any) => {
                      const isSelected = selectedStudentId === ts.id;
                      return (
                        <button
                          key={ts.id}
                          disabled={!canManage}
                          onClick={() => {
                            setSelectedStudentId(isSelected ? null : ts.id);
                            setSelectedSeatInfo(null);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-md text-sm transition-all flex items-center gap-2
                            ${!canManage ? "cursor-default" : "cursor-pointer"}
                            ${isSelected
                              ? "bg-primary text-primary-foreground ring-2 ring-primary/40"
                              : "bg-muted/50 hover:bg-muted"
                            }`}
                        >
                          <div className={`w-2 h-2 rounded-full ${isSelected ? "bg-primary-foreground" : "bg-amber-400"}`} />
                          <span className="truncate">{ts.students?.full_name}</span>
                        </button>
                      );
                    })}
                  </div>
                  {canManage && !selectedStudentId && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Clique em um aluno e depois no assento desejado
                    </p>
                  )}
                  {canManage && selectedStudentId && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-2 text-xs"
                      onClick={() => setSelectedStudentId(null)}
                    >
                      <X className="h-3 w-3 mr-1" />
                      Cancelar seleção
                    </Button>
                  )}
                </div>
              )}

              {/* Alunos com assento */}
              {assignedStudents.length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2">
                    Com assento ({assignedStudents.length})
                  </p>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {assignedStudents.map((ts: any) => (
                      <div
                        key={ts.id}
                        className="flex items-center justify-between px-3 py-2 rounded-md bg-muted/30 text-sm"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Badge variant="secondary" className="text-xs shrink-0">
                            {String(ts.seat_number).padStart(2, "0")}
                          </Badge>
                          <span className="truncate">{ts.students?.full_name}</span>
                        </div>
                        {canManage && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-destructive shrink-0"
                            onClick={() => onAssignSeat(ts.id, null)}
                            title="Remover do assento"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {routeStudents.length === 0 && routeReservations.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Nenhum aluno ou reserva vinculada a esta rota.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Dialog de reserva de assento */}
      <Dialog open={reserveDialog} onOpenChange={setReserveDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Reservar Assento {reserveSeatNum ? String(reserveSeatNum).padStart(2, "0") : ""}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Tipo de Reserva</label>
              <Select value={reserveForm.reservation_type} onValueChange={(v) => setReserveForm(prev => ({ ...prev, reservation_type: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monitora">
                    <div className="flex items-center gap-2">
                      <Shield className="h-3.5 w-3.5 text-blue-600" />
                      Monitora
                    </div>
                  </SelectItem>
                  <SelectItem value="acompanhante_pcd">
                    <div className="flex items-center gap-2">
                      <Heart className="h-3.5 w-3.5 text-purple-600" />
                      Acompanhante PcD/TEA
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Nome do Ocupante</label>
              <Input
                placeholder="Nome completo"
                value={reserveForm.occupant_name}
                onChange={(e) => setReserveForm(prev => ({ ...prev, occupant_name: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Observações</label>
              <Textarea
                placeholder="Ex: Acompanha o aluno João da Silva (TEA nível 2)"
                value={reserveForm.notes}
                onChange={(e) => setReserveForm(prev => ({ ...prev, notes: e.target.value }))}
                rows={3}
              />
            </div>
            <Button
              className="w-full"
              disabled={!reserveForm.occupant_name.trim()}
              onClick={handleSubmitReservation}
            >
              Reservar Assento
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
