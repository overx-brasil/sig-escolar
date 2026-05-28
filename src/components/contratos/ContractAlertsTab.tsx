import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, Clock, CheckCircle } from "lucide-react";

export function ContractAlertsTab() {
  const { data: contracts, isLoading } = useQuery({
    queryKey: ["contracts_alerts"],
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

  const now = Date.now();
  const expiring30 = (contracts ?? []).filter((c) => {
    const days = Math.ceil((new Date(c.end_date).getTime() - now) / 86400000);
    return days > 0 && days <= 30;
  });
  const expiring60 = (contracts ?? []).filter((c) => {
    const days = Math.ceil((new Date(c.end_date).getTime() - now) / 86400000);
    return days > 30 && days <= 60;
  });
  const expired = (contracts ?? []).filter((c) => {
    const days = Math.ceil((new Date(c.end_date).getTime() - now) / 86400000);
    return days <= 0;
  });
  const ok = (contracts ?? []).filter((c) => {
    const days = Math.ceil((new Date(c.end_date).getTime() - now) / 86400000);
    return days > 60;
  });

  const formatCurrency = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  if (isLoading) return <div className="mt-4 space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>;

  return (
    <div className="space-y-4 mt-4">
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-8 w-8 text-destructive" />
              <div>
                <p className="text-2xl font-bold">{expired.length}</p>
                <p className="text-sm text-muted-foreground">Vencidos</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-amber-500" />
              <div>
                <p className="text-2xl font-bold">{expiring30.length}</p>
                <p className="text-sm text-muted-foreground">Vencem em 30 dias</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-primary" />
              <div>
                <p className="text-2xl font-bold">{expiring60.length}</p>
                <p className="text-sm text-muted-foreground">Vencem em 60 dias</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <CheckCircle className="h-8 w-8 text-emerald-500" />
              <div>
                <p className="text-2xl font-bold">{ok.length}</p>
                <p className="text-sm text-muted-foreground">Regulares</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {expired.length > 0 && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="text-lg text-destructive flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Contratos Vencidos — Ação Imediata
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {expired.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-destructive/5 border border-destructive/20">
                <div>
                  <p className="font-medium">{c.contract_number} — {c.supplier_name}</p>
                  <p className="text-sm text-muted-foreground">{c.object}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatCurrency(Number(c.total_value))}</p>
                  <Badge variant="destructive">Venceu em {new Date(c.end_date).toLocaleDateString("pt-BR")}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {expiring30.length > 0 && (
        <Card className="border-amber-300">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-500" />
              Vencimento Próximo (até 30 dias)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {expiring30.map((c) => {
              const days = Math.ceil((new Date(c.end_date).getTime() - now) / 86400000);
              return (
                <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                  <div>
                    <p className="font-medium">{c.contract_number} — {c.supplier_name}</p>
                    <p className="text-sm text-muted-foreground">{c.object}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatCurrency(Number(c.total_value))}</p>
                    <Badge variant="outline" className="border-amber-400 text-amber-700">{days} dias restantes</Badge>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {expired.length === 0 && expiring30.length === 0 && expiring60.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <CheckCircle className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>Todos os contratos estão em dia!</p>
            <p className="text-sm mt-1">Nenhum alerta de vencimento no momento</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
