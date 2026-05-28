import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus } from "lucide-react";

const INDICATORS = [
  { value: "frequencia", label: "Frequência (%)", unit: "%" },
  { value: "aprovacao", label: "Taxa de Aprovação (%)", unit: "%" },
  { value: "evasao", label: "Taxa de Evasão (%) — meta inferior", unit: "%" },
  { value: "ideb", label: "Nota IDEB", unit: "pts" },
  { value: "matriculas", label: "Total de Matrículas", unit: "alunos" },
  { value: "professores_capacitados", label: "Professores Capacitados (%)", unit: "%" },
];

interface MetaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    schoolId: string;
    indicator: string;
    targetValue: number;
    currentValue: number;
    notes: string;
    unit: string;
  }) => void;
  isPending: boolean;
  isSecretaria: boolean;
  schools: { id: string; name: string }[];
}

export default function MetaFormDialog({
  open, onOpenChange, onSubmit, isPending, isSecretaria, schools,
}: MetaFormDialogProps) {
  const [selectedSchool, setSelectedSchool] = useState("");
  const [selectedIndicator, setSelectedIndicator] = useState("");
  const [targetValue, setTargetValue] = useState("");
  const [currentValue, setCurrentValue] = useState("");
  const [notes, setNotes] = useState("");

  const handleSubmit = () => {
    const unit = INDICATORS.find((i) => i.value === selectedIndicator)?.unit || "%";
    onSubmit({
      schoolId: selectedSchool,
      indicator: selectedIndicator,
      targetValue: parseFloat(targetValue),
      currentValue: currentValue ? parseFloat(currentValue) : 0,
      notes,
      unit,
    });
  };

  const resetOnClose = (v: boolean) => {
    if (!v) {
      setSelectedSchool("");
      setSelectedIndicator("");
      setTargetValue("");
      setCurrentValue("");
      setNotes("");
    }
    onOpenChange(v);
  };

  return (
    <Dialog open={open} onOpenChange={resetOnClose}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" /> Nova Meta
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Definir Nova Meta</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {isSecretaria && (
            <div>
              <Label>Escola</Label>
              <Select value={selectedSchool} onValueChange={setSelectedSchool}>
                <SelectTrigger><SelectValue placeholder="Selecione a escola" /></SelectTrigger>
                <SelectContent>
                  {schools.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div>
            <Label>Indicador</Label>
            <Select value={selectedIndicator} onValueChange={setSelectedIndicator}>
              <SelectTrigger><SelectValue placeholder="Selecione o indicador" /></SelectTrigger>
              <SelectContent>
                {INDICATORS.map((ind) => (
                  <SelectItem key={ind.value} value={ind.value}>{ind.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Meta</Label>
              <Input type="number" value={targetValue} onChange={(e) => setTargetValue(e.target.value)} placeholder="95" />
            </div>
            <div>
              <Label>Valor Atual</Label>
              <Input type="number" value={currentValue} onChange={(e) => setCurrentValue(e.target.value)} placeholder="0" />
            </div>
          </div>
          <div>
            <Label>Observações</Label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opcional" />
          </div>
          <Button
            onClick={handleSubmit}
            disabled={isPending || !selectedIndicator || !targetValue}
            className="w-full"
          >
            {isPending ? "Salvando..." : "Salvar Meta"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
