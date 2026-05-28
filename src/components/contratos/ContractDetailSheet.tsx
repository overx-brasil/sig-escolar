import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, FileText, Calendar, DollarSign } from "lucide-react";
import { toast } from "sonner";

const TYPE_LABELS: Record<string, string> = {
  prazo: "Alteração de Prazo",
  valor: "Alteração de Valor",
  escopo: "Alteração de Escopo",
};

interface Props {
  contract: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ContractDetailSheet({ contract, open, onOpenChange }: Props) {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState({
    type: "prazo",
    description: "",
    new_end_date: "",
    value_change: "",
  });

  const { data: addendums } = useQuery({
    queryKey: ["contract_addendums", contract?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contract_addendums")
        .select("*")
        .eq("contract_id", contract.id)
        .order("addendum_number", { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!contract?.id,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const nextNumber = (addendums?.length ?? 0) + 1;
      const { error } = await supabase.from("contract_addendums").insert({
        contract_id: contract.id,
        addendum_number: nextNumber,
        type: form.type,
        description: form.description,
        new_end_date: form.new_end_date || null,
        value_change: Number(form.value_change) || 0,
        created_by: profile?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Aditivo registrado!");
      queryClient.invalidateQueries({ queryKey: ["contract_addendums", contract.id] });
      setShowAddForm(false);
      setForm({ type: "prazo", description: "", new_end_date: "", value_change: "" });
    },
    onError: () => toast.error("Erro ao registrar aditivo"),
  });

  if (!contract) return null;

  const formatCurrency = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const totalAddendumValue = (addendums ?? []).reduce((s, a) => s + Number(a.value_change || 0), 0);
  const effectiveValue = Number(contract.total_value || 0) + totalAddendumValue;
  const lastAddendumDate = (addendums ?? []).filter((a) => a.new_end_date).pop()?.new_end_date;
  const effectiveEnd = lastAddendumDate || contract.end_date;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{contract.contract_number}</SheetTitle>
        </SheetHeader>

        <div className="space-y-6 mt-6">
          {/* Contract details */}
          <div className="space-y-2">
            <p className="font-medium">{contract.supplier_name}</p>
            {contract.supplier_cnpj && (
              <p className="text-sm text-muted-foreground">CNPJ: {contract.supplier_cnpj}</p>
            )}
            <p className="text-sm">{contract.object}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardContent className="py-3 flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Valor Efetivo</p>
                  <p className="font-semibold text-sm">{formatCurrency(effectiveValue)}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-3 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Vigência Efetiva</p>
                  <p className="font-semibold text-sm">
                    {new Date(contract.start_date).toLocaleDateString("pt-BR")} — {new Date(effectiveEnd).toLocaleDateString("pt-BR")}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {contract.payment_terms && (
            <p className="text-sm text-muted-foreground">
              <strong>Pagamento:</strong> {contract.payment_terms}
            </p>
          )}

          <Separator />

          {/* Addendums */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium">Aditivos Contratuais</h3>
              <Button
                size="sm"
                variant="outline"
                className="gap-1"
                onClick={() => setShowAddForm(!showAddForm)}
              >
                <Plus className="h-3 w-3" />
                Novo Aditivo
              </Button>
            </div>

            {showAddForm && (
              <Card className="mb-4">
                <CardContent className="py-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">Tipo *</Label>
                      <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="prazo">Alteração de Prazo</SelectItem>
                          <SelectItem value="valor">Alteração de Valor</SelectItem>
                          <SelectItem value="escopo">Alteração de Escopo</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {form.type === "prazo" && (
                      <div>
                        <Label className="text-xs">Novo Término</Label>
                        <Input
                          type="date"
                          value={form.new_end_date}
                          onChange={(e) => setForm({ ...form, new_end_date: e.target.value })}
                        />
                      </div>
                    )}
                    {form.type === "valor" && (
                      <div>
                        <Label className="text-xs">Alteração de Valor (R$)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={form.value_change}
                          onChange={(e) => setForm({ ...form, value_change: e.target.value })}
                          placeholder="Positivo para acréscimo"
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs">Descrição *</Label>
                    <Textarea
                      rows={2}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Justificativa do aditivo"
                    />
                  </div>
                  <Button
                    size="sm"
                    onClick={() => createMutation.mutate()}
                    disabled={!form.description || createMutation.isPending}
                  >
                    {createMutation.isPending ? "Registrando..." : "Registrar Aditivo"}
                  </Button>
                </CardContent>
              </Card>
            )}

            {(addendums ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Nenhum aditivo registrado</p>
            ) : (
              <div className="space-y-2">
                {(addendums ?? []).map((a) => (
                  <div key={a.id} className="flex items-start gap-3 p-3 rounded-lg border bg-muted/30">
                    <FileText className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">Aditivo #{a.addendum_number}</span>
                        <Badge variant="outline" className="text-xs">{TYPE_LABELS[a.type] || a.type}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{a.description}</p>
                      <div className="flex gap-3 mt-1 text-xs text-muted-foreground">
                        {a.new_end_date && (
                          <span>Novo prazo: {new Date(a.new_end_date).toLocaleDateString("pt-BR")}</span>
                        )}
                        {Number(a.value_change) !== 0 && (
                          <span>Valor: {Number(a.value_change) > 0 ? "+" : ""}{formatCurrency(Number(a.value_change))}</span>
                        )}
                        <span>{new Date(a.created_at).toLocaleDateString("pt-BR")}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {contract.notes && (
            <>
              <Separator />
              <div>
                <h3 className="font-medium mb-2">Observações</h3>
                <p className="text-sm text-muted-foreground">{contract.notes}</p>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
