import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Calculator, Save, Loader2, Pencil } from "lucide-react";

const educationLevels = ["Creche", "Pré-escola", "Fund. 1", "Fund. 2", "EJA"];
const evalTypes = [
  { value: "numerica", label: "Numérica (0-10)" },
  { value: "conceitual", label: "Conceitual (A-E)" },
  { value: "descritiva", label: "Descritiva (parecer)" },
];
const formulaTypes = [
  { value: "media_aritmetica", label: "Média Aritmética" },
  { value: "media_ponderada", label: "Média Ponderada" },
];

export default function EvaluationConfigTab() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    education_level: "",
    evaluation_type: "numerica",
    num_periods: 4,
    formula_type: "media_aritmetica",
    passing_grade: 7,
    min_frequency_pct: 75,
    has_recovery: true,
    recovery_replaces: true,
    max_dependencies: 3,
  });
  const [saving, setSaving] = useState(false);

  const { data: configs = [] } = useQuery({
    queryKey: ["evaluation-configs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("evaluation_configs")
        .select("*")
        .eq("is_active", true)
        .order("education_level");
      if (error) throw error;
      return data;
    },
  });

  const handleSave = async () => {
    if (!form.education_level) { toast.error("Selecione o nível de ensino"); return; }
    setSaving(true);
    const payload = { ...form, is_active: true };

    let error;
    if (editId) {
      ({ error } = await supabase.from("evaluation_configs").update(payload).eq("id", editId));
    } else {
      ({ error } = await supabase.from("evaluation_configs").insert(payload));
    }
    setSaving(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Configuração salva!");
      queryClient.invalidateQueries({ queryKey: ["evaluation-configs"] });
      setDialogOpen(false);
    }
  };

  const openEdit = (c: any) => {
    setEditId(c.id);
    setForm({
      education_level: c.education_level,
      evaluation_type: c.evaluation_type,
      num_periods: c.num_periods,
      formula_type: c.formula_type,
      passing_grade: c.passing_grade,
      min_frequency_pct: c.min_frequency_pct,
      has_recovery: c.has_recovery,
      recovery_replaces: c.recovery_replaces,
      max_dependencies: c.max_dependencies,
    });
    setDialogOpen(true);
  };

  const openNew = () => {
    setEditId(null);
    setForm({
      education_level: "", evaluation_type: "numerica", num_periods: 4,
      formula_type: "media_aritmetica", passing_grade: 7, min_frequency_pct: 75,
      has_recovery: true, recovery_replaces: true, max_dependencies: 3,
    });
    setDialogOpen(true);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2"><Calculator className="h-5 w-5" />Fórmulas de Avaliação</CardTitle>
          <CardDescription>Configure regras de avaliação por nível de ensino</CardDescription>
        </div>
        <Button onClick={openNew} size="sm">Nova Configuração</Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nível</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Fórmula</TableHead>
              <TableHead>Aprovação</TableHead>
              <TableHead>Freq. Mín.</TableHead>
              <TableHead>Recuperação</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {configs.map((c: any) => (
              <TableRow key={c.id}>
                <TableCell className="font-medium">{c.education_level}</TableCell>
                <TableCell><Badge variant="outline">{evalTypes.find(e => e.value === c.evaluation_type)?.label || c.evaluation_type}</Badge></TableCell>
                <TableCell>{formulaTypes.find(f => f.value === c.formula_type)?.label || c.formula_type}</TableCell>
                <TableCell>{c.evaluation_type === "numerica" ? `≥ ${c.passing_grade}` : "—"}</TableCell>
                <TableCell>{c.min_frequency_pct}%</TableCell>
                <TableCell>{c.has_recovery ? "Sim" : "Não"}</TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(c)}>
                    <Pencil className="h-3 w-3" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {!configs.length && (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-6">Nenhuma configuração</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editId ? "Editar" : "Nova"} Configuração de Avaliação</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Nível de Ensino *</Label>
              <Select value={form.education_level} onValueChange={v => setForm({ ...form, education_level: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{educationLevels.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Tipo de Avaliação</Label>
                <Select value={form.evaluation_type} onValueChange={v => setForm({ ...form, evaluation_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{evalTypes.map(e => <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Fórmula</Label>
                <Select value={form.formula_type} onValueChange={v => setForm({ ...form, formula_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{formulaTypes.map(f => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Nota Aprovação</Label><Input type="number" step={0.5} value={form.passing_grade} onChange={e => setForm({ ...form, passing_grade: Number(e.target.value) })} /></div>
              <div><Label>Freq. Mín. (%)</Label><Input type="number" value={form.min_frequency_pct} onChange={e => setForm({ ...form, min_frequency_pct: Number(e.target.value) })} /></div>
              <div><Label>Máx. Dependências</Label><Input type="number" value={form.max_dependencies} onChange={e => setForm({ ...form, max_dependencies: Number(e.target.value) })} /></div>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Switch checked={form.has_recovery} onCheckedChange={v => setForm({ ...form, has_recovery: v })} />
                <Label>Recuperação</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={form.recovery_replaces} onCheckedChange={v => setForm({ ...form, recovery_replaces: v })} />
                <Label>Substitui nota</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving} className="gap-2">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <Save className="h-4 w-4" /> Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
