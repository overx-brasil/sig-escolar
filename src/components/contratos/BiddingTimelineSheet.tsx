import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CheckCircle, Circle, ArrowRight } from "lucide-react";
import { toast } from "sonner";

const STAGES = [
  { key: "em_elaboracao", label: "Em Elaboração", description: "Documentos sendo preparados" },
  { key: "publicado", label: "Publicado", description: "Edital publicado no portal" },
  { key: "em_andamento", label: "Sessão Pública", description: "Sessão de lances/propostas" },
  { key: "homologado", label: "Homologado", description: "Resultado homologado pela autoridade" },
];

const TERMINAL = ["deserto", "fracassado", "cancelado"];

const MODALITY_LABELS: Record<string, string> = {
  pregao_eletronico: "Pregão Eletrônico",
  pregao_presencial: "Pregão Presencial",
  concorrencia: "Concorrência",
  tomada_precos: "Tomada de Preços",
  dispensa: "Dispensa",
  inexigibilidade: "Inexigibilidade",
};

interface Props {
  process: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BiddingTimelineSheet({ process, open, onOpenChange }: Props) {
  const queryClient = useQueryClient();
  const [awardForm, setAwardForm] = useState({
    awarded_supplier: process?.awarded_supplier || "",
    awarded_cnpj: process?.awarded_cnpj || "",
    awarded_value: process?.awarded_value?.toString() || "",
  });

  const updateMutation = useMutation({
    mutationFn: async (updates: Record<string, any>) => {
      const { error } = await supabase
        .from("bidding_processes")
        .update(updates)
        .eq("id", process.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Processo atualizado!");
      queryClient.invalidateQueries({ queryKey: ["bidding_processes"] });
    },
    onError: () => toast.error("Erro ao atualizar"),
  });

  if (!process) return null;

  const currentStatus = process.status || "em_elaboracao";
  const isTerminal = TERMINAL.includes(currentStatus);
  const currentIdx = STAGES.findIndex((s) => s.key === currentStatus);
  const formatCurrency = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{process.process_number}</SheetTitle>
        </SheetHeader>

        <div className="space-y-6 mt-6">
          {/* Basic info */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{MODALITY_LABELS[process.modality] || process.modality}</Badge>
              {process.opening_date && (
                <span className="text-sm text-muted-foreground">
                  Abertura: {new Date(process.opening_date).toLocaleDateString("pt-BR")}
                </span>
              )}
            </div>
            <p className="text-sm">{process.object}</p>
            <p className="text-sm text-muted-foreground">
              Valor estimado: {formatCurrency(Number(process.estimated_value || 0))}
            </p>
          </div>

          <Separator />

          {/* Timeline */}
          <div>
            <h3 className="font-medium mb-4">Timeline do Processo</h3>
            {isTerminal ? (
              <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/30 text-center">
                <p className="font-medium text-destructive capitalize">{currentStatus.replace("_", " ")}</p>
                <p className="text-sm text-muted-foreground mt-1">Este processo não prosseguiu</p>
              </div>
            ) : (
              <div className="relative pl-8 space-y-0">
                {STAGES.map((stage, idx) => {
                  const isCompleted = idx < currentIdx;
                  const isCurrent = idx === currentIdx;
                  const isFuture = idx > currentIdx;

                  return (
                    <div key={stage.key} className="relative pb-8 last:pb-0">
                      {/* Vertical line */}
                      {idx < STAGES.length - 1 && (
                        <div
                          className={`absolute left-[-20px] top-6 w-0.5 h-full ${
                            isCompleted ? "bg-emerald-500" : "bg-muted"
                          }`}
                        />
                      )}
                      {/* Circle */}
                      <div className="absolute left-[-28px] top-0.5">
                        {isCompleted ? (
                          <CheckCircle className="h-5 w-5 text-emerald-500" />
                        ) : isCurrent ? (
                          <div className="h-5 w-5 rounded-full border-2 border-primary bg-primary/20 flex items-center justify-center">
                            <div className="h-2 w-2 rounded-full bg-primary" />
                          </div>
                        ) : (
                          <Circle className="h-5 w-5 text-muted-foreground/40" />
                        )}
                      </div>
                      {/* Content */}
                      <div>
                        <p className={`font-medium text-sm ${isFuture ? "text-muted-foreground/60" : ""}`}>
                          {stage.label}
                        </p>
                        <p className="text-xs text-muted-foreground">{stage.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <Separator />

          {/* Adjudication */}
          <div>
            <h3 className="font-medium mb-3">Adjudicação / Vencedor</h3>
            <div className="space-y-3">
              <div>
                <Label className="text-xs">Fornecedor Vencedor</Label>
                <Input
                  value={awardForm.awarded_supplier}
                  onChange={(e) => setAwardForm({ ...awardForm, awarded_supplier: e.target.value })}
                  placeholder="Razão social do vencedor"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">CNPJ</Label>
                  <Input
                    value={awardForm.awarded_cnpj}
                    onChange={(e) => setAwardForm({ ...awardForm, awarded_cnpj: e.target.value })}
                    placeholder="00.000.000/0000-00"
                  />
                </div>
                <div>
                  <Label className="text-xs">Valor Adjudicado (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={awardForm.awarded_value}
                    onChange={(e) => setAwardForm({ ...awardForm, awarded_value: e.target.value })}
                  />
                </div>
              </div>
              <Button
                size="sm"
                onClick={() =>
                  updateMutation.mutate({
                    awarded_supplier: awardForm.awarded_supplier || null,
                    awarded_cnpj: awardForm.awarded_cnpj || null,
                    awarded_value: Number(awardForm.awarded_value) || null,
                  })
                }
                disabled={updateMutation.isPending}
                className="gap-2"
              >
                <ArrowRight className="h-4 w-4" />
                {updateMutation.isPending ? "Salvando..." : "Salvar Adjudicação"}
              </Button>
            </div>
          </div>

          {process.notes && (
            <>
              <Separator />
              <div>
                <h3 className="font-medium mb-2">Observações</h3>
                <p className="text-sm text-muted-foreground">{process.notes}</p>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
