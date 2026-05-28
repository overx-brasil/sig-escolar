import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Rocket, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export default function SpotProvisionSection() {
  const queryClient = useQueryClient();
  const [selectedSchool, setSelectedSchool] = useState("");
  const [provisioning, setProvisioning] = useState(false);
  const [result, setResult] = useState<{
    worldId: string;
    classesProvisioned: number;
    totalClasses: number;
    errors: number;
  } | null>(null);

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-for-spot-provision"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const handleProvision = async () => {
    if (!selectedSchool) return;
    setProvisioning(true);
    setResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("spot-provision-school", {
        body: { schoolId: selectedSchool },
      });
      if (error) throw error;
      if (data.error) throw new Error(data.error);

      setResult({
        worldId: data.worldId,
        classesProvisioned: data.classesProvisioned,
        totalClasses: data.totalClasses,
        errors: data.errors,
      });
      queryClient.invalidateQueries({ queryKey: ["spot-entities"] });

      if (data.errors > 0) {
        toast.warning(
          `World criado! ${data.classesProvisioned}/${data.totalClasses} turmas provisionadas (${data.errors} erro(s))`
        );
      } else {
        toast.success(
          `Escola provisionada! World: ${data.worldId} — ${data.classesProvisioned} turma(s) criada(s)`
        );
      }
      setSelectedSchool("");
    } catch (err: any) {
      toast.error(`Erro no provisionamento: ${err.message}`);
    } finally {
      setProvisioning(false);
    }
  };

  return (
    <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
      <h4 className="text-sm font-medium flex items-center gap-2">
        <Rocket className="h-4 w-4 text-primary" />
        Provisionar Escola Virtual
      </h4>
      <p className="text-xs text-muted-foreground">
        Cria automaticamente um World no Spot para a escola selecionada + uma entidade (sala) para cada turma ativa. 
        Cores por turno: Matutino (azul), Vespertino (dourado), Noturno (lilás), Integral (verde).
      </p>
      <div className="flex items-end gap-3">
        <div className="space-y-1 flex-1 max-w-xs">
          <Label className="text-xs">Escola</Label>
          <Select value={selectedSchool} onValueChange={setSelectedSchool}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione a escola..." />
            </SelectTrigger>
            <SelectContent>
              {schools.map((s: any) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          onClick={handleProvision}
          disabled={provisioning || !selectedSchool}
          size="sm"
        >
          {provisioning ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Rocket className="h-4 w-4 mr-2" />
          )}
          Provisionar no Spot
        </Button>
      </div>
      {result && (
        <div className="text-sm flex items-center gap-2 mt-2">
          {result.errors === 0 ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 text-amber-600" />
          )}
          <span>
            World <span className="font-mono text-xs">{result.worldId}</span> — {result.classesProvisioned}/{result.totalClasses} turmas
          </span>
        </div>
      )}
    </div>
  );
}
