import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { TrendingDown, AlertTriangle } from "lucide-react";

export function AssetDepreciationTab() {
  const { data: assets, isLoading } = useQuery({
    queryKey: ["school_assets_depreciation"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("school_assets")
        .select("*")
        .in("status", ["em_uso", "disponivel"])
        .order("acquisition_date", { ascending: true })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

  const formatCurrency = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const computeDepreciation = (asset: any) => {
    const acqValue = Number(asset.acquisition_value) || 0;
    if (!asset.acquisition_date || acqValue === 0) return { currentValue: acqValue, depreciatedPct: 0, yearsUsed: 0, annualDep: 0 };
    const acqDate = new Date(asset.acquisition_date);
    const yearsUsed = Math.max(0, (Date.now() - acqDate.getTime()) / (365.25 * 86400000));
    const rate = Number(asset.depreciation_rate) || 10;
    const depreciatedPct = Math.min(100, yearsUsed * rate);
    const currentValue = Math.max(0, acqValue * (1 - depreciatedPct / 100));
    const annualDep = acqValue * (rate / 100);
    return { currentValue, depreciatedPct, yearsUsed: Math.floor(yearsUsed), annualDep };
  };

  const assetsWithDep = (assets ?? []).map((a) => ({ ...a, dep: computeDepreciation(a) }));
  const totalAcq = assetsWithDep.reduce((s, a) => s + Number(a.acquisition_value || 0), 0);
  const totalCurrent = assetsWithDep.reduce((s, a) => s + a.dep.currentValue, 0);
  const totalDepreciated = totalAcq - totalCurrent;
  const fullyDepreciated = assetsWithDep.filter((a) => a.dep.depreciatedPct >= 100).length;

  if (isLoading) return <div className="mt-4"><Skeleton className="h-64 w-full" /></div>;

  return (
    <div className="space-y-4 mt-4">
      <div className="grid gap-4 sm:grid-cols-4">
        <Card><CardContent className="pt-6">
          <p className="text-2xl font-bold">{formatCurrency(totalAcq)}</p>
          <p className="text-sm text-muted-foreground">Valor de aquisição</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6">
          <p className="text-2xl font-bold">{formatCurrency(totalCurrent)}</p>
          <p className="text-sm text-muted-foreground">Valor atual (depreciado)</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6">
          <p className="text-2xl font-bold">{formatCurrency(totalDepreciated)}</p>
          <p className="text-sm text-muted-foreground">Total depreciado</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <div>
              <p className="text-2xl font-bold">{fullyDepreciated}</p>
              <p className="text-sm text-muted-foreground">Totalmente depreciados</p>
            </div>
          </div>
        </CardContent></Card>
      </div>

      {assetsWithDep.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">
          <TrendingDown className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p>Nenhum bem para calcular depreciação</p>
        </CardContent></Card>
      ) : (
        <Card>
          <CardHeader><CardTitle className="text-lg">Depreciação por Bem</CardTitle></CardHeader>
          <CardContent className="p-0"><div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Bem</TableHead><TableHead>V. Aquisição</TableHead><TableHead>V. Atual</TableHead>
                <TableHead>Taxa</TableHead><TableHead>Anos</TableHead><TableHead>Depreciação</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {assetsWithDep.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <p className="font-medium">{a.asset_number}</p>
                      <p className="text-sm text-muted-foreground">{a.name}</p>
                    </TableCell>
                    <TableCell>{formatCurrency(Number(a.acquisition_value))}</TableCell>
                    <TableCell>{formatCurrency(a.dep.currentValue)}</TableCell>
                    <TableCell>{a.depreciation_rate}%/ano</TableCell>
                    <TableCell>{a.dep.yearsUsed} anos</TableCell>
                    <TableCell className="min-w-[150px]">
                      <div className="flex items-center gap-2">
                        <Progress value={a.dep.depreciatedPct} className="h-2 flex-1" />
                        <span className="text-xs font-medium w-10 text-right">{a.dep.depreciatedPct.toFixed(0)}%</span>
                      </div>
                      {a.dep.depreciatedPct >= 100 && <Badge variant="destructive" className="mt-1 text-xs">100% depreciado</Badge>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div></CardContent>
        </Card>
      )}
    </div>
  );
}
