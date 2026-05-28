import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AddressSearch } from "@/components/transport/AddressSearch";
import { Plus, Trash2, ToggleLeft, ToggleRight } from "lucide-react";

interface RoutesTabProps {
  routes: any[];
  vehicles: any[];
  canManage: boolean;
  onAddRoute: (form: any) => void;
  onUpdateRoute: (id: string, updates: Record<string, any>) => void;
  onDeleteRoute: (id: string) => void;
}

export function RoutesTab({ routes, vehicles, canManage, onAddRoute, onUpdateRoute, onDeleteRoute }: RoutesTabProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ name: "", vehicle_id: "", shift: "", description: "", latitude: "", longitude: "" });

  const handleAdd = () => {
    onAddRoute(form);
    setDialogOpen(false);
    setForm({ name: "", vehicle_id: "", shift: "", description: "", latitude: "", longitude: "" });
  };

  return (
    <div className="space-y-4">
      {canManage && (
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />Nova Rota</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Cadastrar Rota</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Nome da Rota *" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
              <select className="w-full border rounded-md p-2 text-sm" value={form.vehicle_id} onChange={e => setForm(p => ({ ...p, vehicle_id: e.target.value }))}>
                <option value="">Selecione um veículo</option>
                {vehicles.map((v: any) => <option key={v.id} value={v.id}>{v.plate} - {v.model}</option>)}
              </select>
              <Input placeholder="Turno" value={form.shift} onChange={e => setForm(p => ({ ...p, shift: e.target.value }))} />
              <Input placeholder="Descrição" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
              <AddressSearch initialLat={form.latitude} initialLng={form.longitude} onSelect={(lat, lng) => setForm(p => ({ ...p, latitude: lat, longitude: lng }))} placeholder="Buscar endereço da rota..." />
              <Button onClick={handleAdd} disabled={!form.name} className="w-full">Cadastrar Rota</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rota</TableHead>
              <TableHead>Veículo</TableHead>
              <TableHead>Turno</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead>Status</TableHead>
              {canManage && <TableHead />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {routes.map((r: any) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell>
                  {canManage ? (
                    <select className="border rounded-md p-1 text-sm bg-background" value={r.vehicle_id || ""} onChange={e => onUpdateRoute(r.id, { vehicle_id: e.target.value || null })}>
                      <option value="">Sem veículo</option>
                      {vehicles.map((v: any) => <option key={v.id} value={v.id}>{v.plate} - {v.model}</option>)}
                    </select>
                  ) : (r.transport_vehicles?.plate || "—")}
                </TableCell>
                <TableCell>{r.shift || "—"}</TableCell>
                <TableCell>{r.description || "—"}</TableCell>
                <TableCell>
                  {canManage ? (
                    <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => onUpdateRoute(r.id, { is_active: !r.is_active })}>
                      {r.is_active ? <><ToggleRight className="h-4 w-4 text-primary" /><span className="text-primary">Ativa</span></> : <><ToggleLeft className="h-4 w-4 text-muted-foreground" /><span className="text-muted-foreground">Inativa</span></>}
                    </Button>
                  ) : (
                    <Badge variant={r.is_active ? "default" : "secondary"}>{r.is_active ? "Ativa" : "Inativa"}</Badge>
                  )}
                </TableCell>
                {canManage && (
                  <TableCell>
                    <Button variant="ghost" size="icon" onClick={() => onDeleteRoute(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {routes.length === 0 && (
              <TableRow><TableCell colSpan={canManage ? 6 : 5} className="text-center text-muted-foreground py-8">Nenhuma rota cadastrada</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
