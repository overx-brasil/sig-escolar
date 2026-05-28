import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Plus, Trash2, Pencil, Fuel, ChevronDown } from "lucide-react";

const FUEL_LABELS: Record<string, string> = {
  diesel: "Diesel", gasolina: "Gasolina", etanol: "Etanol", gnv: "GNV", eletrico: "Elétrico",
};

interface VehiclesTabProps {
  vehicles: any[];
  canManage: boolean;
  fuelConfigs: any[];
  onAddVehicle: (form: any) => void;
  onUpdateVehicle: (id: string, form: any) => void;
  onDeleteVehicle: (id: string) => void;
  onSaveFuelConfig: (data: { fuel_type: string; price_per_liter: number }) => void;
  isAdding?: boolean;
  isUpdating?: boolean;
}

const emptyForm = { plate: "", model: "", capacity: "40", driver_name: "", driver_phone: "", seat_layout: "onibus", fuel_type: "diesel", km_per_liter: "", year: "" };

export function VehiclesTab({ vehicles, canManage, fuelConfigs, onAddVehicle, onUpdateVehicle, onDeleteVehicle, onSaveFuelConfig, isAdding, isUpdating }: VehiclesTabProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [editId, setEditId] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [fuelForm, setFuelForm] = useState({ fuel_type: "diesel", price_per_liter: "" });

  const openCreate = () => { setMode("create"); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (v: any) => {
    setMode("edit");
    setEditId(v.id);
    setForm({ plate: v.plate, model: v.model || "", capacity: String(v.capacity), driver_name: v.driver_name || "", driver_phone: v.driver_phone || "", seat_layout: v.seat_layout || "onibus", fuel_type: v.fuel_type || "diesel", km_per_liter: v.km_per_liter ? String(v.km_per_liter) : "", year: v.year ? String(v.year) : "" });
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (mode === "create") { onAddVehicle(form); }
    else { onUpdateVehicle(editId, form); }
    setDialogOpen(false);
    setForm(emptyForm);
    setEditId("");
  };

  return (
    <div className="space-y-4">
      {canManage && (
        <div className="flex gap-2">
          <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Novo Veículo</Button>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={v => { setDialogOpen(v); if (!v) { setForm(emptyForm); setEditId(""); } }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{mode === "create" ? "Cadastrar Veículo" : "Editar Veículo"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Placa *" value={form.plate} onChange={e => setForm(p => ({ ...p, plate: e.target.value }))} />
            <Input placeholder="Modelo" value={form.model} onChange={e => setForm(p => ({ ...p, model: e.target.value }))} />
            <Input placeholder="Capacidade" type="number" value={form.capacity} onChange={e => setForm(p => ({ ...p, capacity: e.target.value }))} />
            <Input placeholder="Nome do Motorista" value={form.driver_name} onChange={e => setForm(p => ({ ...p, driver_name: e.target.value }))} />
            <Input placeholder="Telefone do Motorista" value={form.driver_phone} onChange={e => setForm(p => ({ ...p, driver_phone: e.target.value }))} />
            <div>
              <label className="text-sm font-medium mb-1 block">Layout de Assentos</label>
              <Select value={form.seat_layout} onValueChange={v => setForm(p => ({ ...p, seat_layout: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="onibus">Ônibus (2+2)</SelectItem>
                  <SelectItem value="van">Van (2+1)</SelectItem>
                  <SelectItem value="micro">Micro-ônibus</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Tipo de Combustível</label>
              <Select value={form.fuel_type} onValueChange={v => setForm(p => ({ ...p, fuel_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(FUEL_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="Consumo (km/L)" type="number" step="0.1" value={form.km_per_liter} onChange={e => setForm(p => ({ ...p, km_per_liter: e.target.value }))} />
              <Input placeholder="Ano do Veículo" type="number" value={form.year} onChange={e => setForm(p => ({ ...p, year: e.target.value }))} />
            </div>
            <Button onClick={handleSubmit} disabled={!form.plate || isAdding || isUpdating} className="w-full">
              {mode === "create" ? "Cadastrar Veículo" : "Salvar Alterações"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Placa</TableHead>
              <TableHead>Modelo</TableHead>
              <TableHead>Layout</TableHead>
              <TableHead>Capacidade</TableHead>
              <TableHead>Combustível</TableHead>
              <TableHead>km/L</TableHead>
              <TableHead>Motorista</TableHead>
              {canManage && <TableHead />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {vehicles.map((v: any) => (
              <TableRow key={v.id}>
                <TableCell className="font-medium">{v.plate}</TableCell>
                <TableCell>{v.model || "—"}</TableCell>
                <TableCell><Badge variant="outline">{v.seat_layout || "onibus"}</Badge></TableCell>
                <TableCell>{v.capacity}</TableCell>
                <TableCell><Badge variant="secondary">{FUEL_LABELS[v.fuel_type] || v.fuel_type || "Diesel"}</Badge></TableCell>
                <TableCell>{v.km_per_liter ? `${Number(v.km_per_liter).toFixed(1)}` : "—"}</TableCell>
                <TableCell>{v.driver_name}</TableCell>
                {canManage && (
                  <TableCell className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(v)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => onDeleteVehicle(v.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {vehicles.length === 0 && (
              <TableRow><TableCell colSpan={canManage ? 8 : 7} className="text-center text-muted-foreground py-8">Nenhum veículo cadastrado. Clique em "Novo Veículo" para começar.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Fuel config collapsible */}
      <Collapsible>
        <CollapsibleTrigger asChild>
          <Button variant="outline" className="w-full justify-between gap-2">
            <span className="flex items-center gap-2"><Fuel className="h-4 w-4" />Configuração de Preços de Combustível</span>
            <ChevronDown className="h-4 w-4" />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-3">
          <Card>
            <CardContent className="pt-4 space-y-3">
              <div className="flex flex-wrap gap-3 items-end">
                <div className="flex-1 min-w-[150px]">
                  <label className="text-sm font-medium mb-1 block">Tipo</label>
                  <Select value={fuelForm.fuel_type} onValueChange={v => setFuelForm(p => ({ ...p, fuel_type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(FUEL_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1 min-w-[150px]">
                  <label className="text-sm font-medium mb-1 block">Preço/Litro (R$)</label>
                  <Input type="number" step="0.01" placeholder="Ex: 6.50" value={fuelForm.price_per_liter} onChange={e => setFuelForm(p => ({ ...p, price_per_liter: e.target.value }))} />
                </div>
                <Button onClick={() => { if (!fuelForm.price_per_liter) return; onSaveFuelConfig({ fuel_type: fuelForm.fuel_type, price_per_liter: parseFloat(fuelForm.price_per_liter) }); setFuelForm(p => ({ ...p, price_per_liter: "" })); }} disabled={!fuelForm.price_per_liter}>
                  Salvar Preço
                </Button>
              </div>
              {fuelConfigs.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {fuelConfigs.map((c: any) => (
                    <Badge key={c.id} variant="outline" className="gap-1">
                      <Fuel className="h-3 w-3" />{FUEL_LABELS[c.fuel_type] || c.fuel_type}: R$ {Number(c.price_per_liter).toFixed(2)}/L
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
