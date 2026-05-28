import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Building2, Loader2 } from "lucide-react";
import { formatCurrency, type InvestmentResult } from "@/lib/investmentCalculations";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface Props {
  result: InvestmentResult;
}

export function PddeSection({ result }: Props) {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  const { data: adherenceData } = useQuery({
    queryKey: ["pdde-adherence", 2026],
    queryFn: async () => {
      const { data } = await supabase
        .from("pdde_adherence")
        .select("program_key, adhered")
        .eq("academic_year", 2026);
      return data || [];
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ programKey, newAdhered }: { programKey: string; newAdhered: boolean }) => {
      const { error } = await supabase
        .from("pdde_adherence")
        .upsert(
          {
            program_key: programKey,
            adhered: newAdhered,
            academic_year: 2026,
            updated_at: new Date().toISOString(),
            updated_by: profile?.id || null,
          },
          { onConflict: "program_key,academic_year" }
        );
      if (error) throw error;
    },
    onSuccess: (_, { programKey, newAdhered }) => {
      queryClient.invalidateQueries({ queryKey: ["pdde-adherence"] });
      setTogglingKey(null);
      toast.success(
        newAdhered
          ? "Adesão confirmada com sucesso!"
          : "Adesão revertida com sucesso."
      );
    },
    onError: () => {
      setTogglingKey(null);
      toast.error("Erro ao atualizar adesão. Tente novamente.");
    },
  });

  // Merge DB adherence into programs
  const adherenceMap = new Map(
    (adherenceData || []).map((a) => [a.program_key, a.adhered])
  );

  const programs = result.pddePrograms.map((prog) => ({
    ...prog,
    adhered: adherenceMap.has(prog.key) ? !!adherenceMap.get(prog.key) : prog.adhered,
  }));

  const pddePotential = programs
    .filter((p) => p.eligible && !p.adhered)
    .reduce((s, p) => s + p.estimatedValue, 0);

  const handleToggle = (programKey: string, currentAdhered: boolean) => {
    setTogglingKey(programKey);
    toggleMutation.mutate({ programKey, newAdhered: !currentAdhered });
  };

  return (
    <Card className="border-none shadow-lg">
      <CardHeader className="bg-gradient-to-r from-[hsl(270,40%,35%)] to-[hsl(270,35%,45%)] text-white rounded-t-lg">
        <div className="flex items-center gap-3">
          <Building2 className="h-6 w-6" />
          <div>
            <CardTitle className="text-lg">PDDE — Programas Dinheiro Direto na Escola</CardTitle>
            <p className="text-white/80 text-sm mt-1">Programas disponíveis para a rede</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-semibold">Programa</TableHead>
                <TableHead className="text-center">Elegível?</TableHead>
                <TableHead className="text-center">Aderiu?</TableHead>
                <TableHead className="text-right">Escolas</TableHead>
                <TableHead className="text-right">Valor estimado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {programs.map((prog) => (
                <TableRow key={prog.key}>
                  <TableCell className="font-medium">{prog.name}</TableCell>
                  <TableCell className="text-center">
                    {prog.eligible ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 mx-auto" />
                    ) : (
                      <XCircle className="h-4 w-4 text-muted-foreground mx-auto" />
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {togglingKey === prog.key ? (
                      <Loader2 className="h-4 w-4 animate-spin mx-auto text-muted-foreground" />
                    ) : prog.adhered ? (
                      <button
                        onClick={() => handleToggle(prog.key, true)}
                        className="inline-flex"
                        title="Clique para reverter adesão"
                      >
                        <Badge className="bg-emerald-100 text-emerald-800 text-xs cursor-pointer hover:bg-emerald-200 transition-colors">
                          Aderiu
                        </Badge>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleToggle(prog.key, false)}
                        className="inline-flex"
                        title="Clique para confirmar adesão"
                      >
                        <Badge
                          variant="outline"
                          className="text-xs text-amber-600 border-amber-300 cursor-pointer hover:bg-amber-50 transition-colors"
                        >
                          Verificar
                        </Badge>
                      </button>
                    )}
                  </TableCell>
                  <TableCell className="text-right">{prog.eligibleSchools}</TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(prog.estimatedValue)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {pddePotential > 0 && (
          <div className="p-6 border-t">
            <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 p-4 text-center">
              <p className="text-sm text-amber-700 dark:text-amber-400 mb-1">
                💰 PDDE não acessado
              </p>
              <p className="text-2xl font-bold text-amber-700 dark:text-amber-400">
                {formatCurrency(pddePotential)}/ano
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Recursos disponíveis que o município NÃO está captando
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
