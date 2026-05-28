import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, XCircle, Shield, ChevronRight, SearchCode } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface ComplianceItem {
  label: string;
  description: string;
  legalBasis: string;
  check: (contract: any) => boolean;
  field: string;
}

const CHECKLIST: ComplianceItem[] = [
  {
    label: "Fiscal Designado",
    description: "Servidor designado para fiscalização do contrato",
    legalBasis: "Art. 117, Lei 14.133/2021",
    check: (c) => !!c.fiscal_name,
    field: "fiscal_name",
  },
  {
    label: "Publicação no PNCP",
    description: "Contrato publicado no Portal Nacional de Contratações Públicas",
    legalBasis: "Art. 174, Lei 14.133/2021",
    check: (c) => !!c.published_pncp,
    field: "published_pncp",
  },
  {
    label: "Garantia Contratual",
    description: "Tipo de garantia definido quando exigível",
    legalBasis: "Art. 96-102, Lei 14.133/2021",
    check: (c) => !!c.guarantee_type,
    field: "guarantee_type",
  },
  {
    label: "CNPJ do Fornecedor",
    description: "Identificação fiscal do fornecedor contratado",
    legalBasis: "Art. 92, Lei 14.133/2021",
    check: (c) => !!c.supplier_cnpj,
    field: "supplier_cnpj",
  },
];

export function ContractComplianceTab() {
  const queryClient = useQueryClient();
  const [selectedContract, setSelectedContract] = useState<any>(null);

  const { data: contracts, isLoading } = useQuery({
    queryKey: ["contracts_compliance"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contracts")
        .select("*")
        .eq("status", "vigente")
        .order("end_date", { ascending: true })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (updates: { id: string; [key: string]: any }) => {
      const { id, ...rest } = updates;
      const { error } = await supabase.from("contracts").update(rest).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Conformidade atualizada!");
      queryClient.invalidateQueries({ queryKey: ["contracts_compliance"] });
      queryClient.invalidateQueries({ queryKey: ["contracts_dashboard"] });
    },
    onError: () => toast.error("Erro ao atualizar"),
  });

  if (isLoading) {
    return (
      <div className="mt-4 space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  const getScore = (c: any) => CHECKLIST.filter((item) => item.check(c)).length;

  return (
    <div className="space-y-4 mt-4">
      <p className="text-sm text-muted-foreground">
        Verifique a conformidade de cada contrato vigente com os requisitos da Lei 14.133/2021.
      </p>

      {(contracts ?? []).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Shield className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>Nenhum contrato vigente para análise</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {(contracts ?? []).map((c) => {
            const score = getScore(c);
            const pct = Math.round((score / CHECKLIST.length) * 100);
            return (
              <Card
                key={c.id}
                className="cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => setSelectedContract(c)}
              >
                <CardContent className="py-4 flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium truncate">{c.contract_number} — {c.supplier_name}</p>
                      <Badge variant={pct === 100 ? "default" : pct >= 50 ? "secondary" : "destructive"}>
                        {pct}%
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">{c.object}</p>
                    <div className="flex gap-2 mt-2">
                      {CHECKLIST.map((item, i) => (
                        <span key={i} title={item.label}>
                          {item.check(c) ? (
                            <CheckCircle className="h-4 w-4 text-emerald-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-destructive/60" />
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Detail Sheet */}
      <Sheet open={!!selectedContract} onOpenChange={(o) => !o && setSelectedContract(null)}>
        <SheetContent className="sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Conformidade — {selectedContract?.contract_number}</SheetTitle>
          </SheetHeader>
          {selectedContract && (
            <div className="space-y-6 mt-6">
              <div className="p-6 rounded-[2rem] bg-slate-950 text-white relative overflow-hidden group">
                 <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-transparent pointer-events-none" />
                 <div className="relative z-10 flex items-center justify-between">
                    <div>
                       <p className="text-[10px] font-black uppercase text-white/40 tracking-widest mb-1">Status Arsenal Federal</p>
                       <h4 className="text-sm font-black uppercase tracking-tight">Compliance CEIS/CNEP</h4>
                    </div>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={async () => {
                        toast.info("Consultando bases federais (Arsenal)...");
                        try {
                          const { data, error } = await supabase.functions.invoke('gov-supplier-check', {
                            body: { cnpj: selectedContract.supplier_cnpj }
                          });
                          if (error) throw error;
                          if (data.is_blocked) {
                            toast.error("FORNECEDOR IMPEDIDO!", { description: "Registro encontrado no CEIS/CNEP." });
                          } else {
                            toast.success("FORNECEDOR REGULAR", { description: "Sem restrições nas bases federais." });
                          }
                        } catch (err) {
                           toast.error("Erro na consulta Arsenal");
                        }
                      }}
                      className="border-white/20 hover:bg-white/10 rounded-xl text-[9px] font-black uppercase tracking-widest h-10"
                    >
                       <SearchCode className="h-3.5 w-3.5 mr-2" /> Check Transparência
                    </Button>
                 </div>
              </div>

              <p className="text-sm text-muted-foreground italic leading-relaxed">"{selectedContract.object}"</p>

              {CHECKLIST.map((item) => {
                const ok = item.check(selectedContract);
                return (
                  <Card key={item.field} className={ok ? "border-emerald-200 dark:border-emerald-800" : "border-destructive/30"}>
                    <CardContent className="py-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {ok ? <CheckCircle className="h-5 w-5 text-emerald-500" /> : <XCircle className="h-5 w-5 text-destructive" />}
                          <span className="font-medium">{item.label}</span>
                        </div>
                        <Badge variant="outline" className="text-xs">{item.legalBasis}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{item.description}</p>

                      {/* Editable fields */}
                      {item.field === "fiscal_name" && (
                        <div className="grid grid-cols-2 gap-2 pt-2">
                          <div>
                            <Label className="text-xs">Nome do Fiscal</Label>
                            <Input
                              defaultValue={selectedContract.fiscal_name || ""}
                              onBlur={(e) => {
                                if (e.target.value !== (selectedContract.fiscal_name || "")) {
                                  updateMutation.mutate({ id: selectedContract.id, fiscal_name: e.target.value || null });
                                  setSelectedContract({ ...selectedContract, fiscal_name: e.target.value || null });
                                }
                              }}
                              placeholder="Nome completo"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">CPF do Fiscal</Label>
                            <Input
                              defaultValue={selectedContract.fiscal_cpf || ""}
                              onBlur={(e) => {
                                if (e.target.value !== (selectedContract.fiscal_cpf || "")) {
                                  updateMutation.mutate({ id: selectedContract.id, fiscal_cpf: e.target.value || null });
                                  setSelectedContract({ ...selectedContract, fiscal_cpf: e.target.value || null });
                                }
                              }}
                              placeholder="000.000.000-00"
                            />
                          </div>
                        </div>
                      )}

                      {item.field === "published_pncp" && (
                        <div className="flex items-center gap-2 pt-2">
                          <Switch
                            checked={!!selectedContract.published_pncp}
                            onCheckedChange={(v) => {
                              updateMutation.mutate({ id: selectedContract.id, published_pncp: v });
                              setSelectedContract({ ...selectedContract, published_pncp: v });
                            }}
                          />
                          <Label className="text-sm">Publicado no PNCP</Label>
                        </div>
                      )}

                      {item.field === "guarantee_type" && (
                        <div className="grid grid-cols-2 gap-2 pt-2">
                          <div>
                            <Label className="text-xs">Tipo de Garantia</Label>
                            <Select
                              value={selectedContract.guarantee_type || ""}
                              onValueChange={(v) => {
                                updateMutation.mutate({ id: selectedContract.id, guarantee_type: v || null });
                                setSelectedContract({ ...selectedContract, guarantee_type: v || null });
                              }}
                            >
                              <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="caucao">Caução em Dinheiro</SelectItem>
                                <SelectItem value="seguro_garantia">Seguro-Garantia</SelectItem>
                                <SelectItem value="fianca_bancaria">Fiança Bancária</SelectItem>
                                <SelectItem value="nao_aplicavel">Não Aplicável</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">Valor (R$)</Label>
                            <Input
                              type="number"
                              step="0.01"
                              defaultValue={selectedContract.guarantee_value || ""}
                              onBlur={(e) => {
                                updateMutation.mutate({ id: selectedContract.id, guarantee_value: Number(e.target.value) || 0 });
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
