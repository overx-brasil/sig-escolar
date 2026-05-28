import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { AlertTriangle, UtensilsCrossed } from "lucide-react";
import { formatCurrency, type InvestmentResult } from "@/lib/investmentCalculations";

interface Props {
  result: InvestmentResult;
}

export function PnaeSection({ result }: Props) {
  return (
    <Card className="border-none shadow-lg">
      <CardHeader className="bg-gradient-to-r from-[hsl(30,60%,35%)] to-[hsl(30,50%,45%)] text-white rounded-t-lg">
        <div className="flex items-center gap-3">
          <UtensilsCrossed className="h-6 w-6" />
          <div>
            <CardTitle className="text-lg">PNAE — Programa Nacional de Alimentação Escolar</CardTitle>
            <p className="text-white/80 text-sm mt-1">Resolução FNDE 01/2026 — Valores per capita/dia</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-semibold">Categoria</TableHead>
                <TableHead className="text-right">Alunos</TableHead>
                <TableHead className="text-right">Valor/dia</TableHead>
                <TableHead className="text-right">Dias letivos</TableHead>
                <TableHead className="text-right">Subtotal/ano</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.pnaeCategories.map((cat, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{cat.label}</TableCell>
                  <TableCell className="text-right">{cat.count.toLocaleString("pt-BR")}</TableCell>
                  <TableCell className="text-right">
                    {cat.valuePerDay.toFixed(2).replace(".", ",")}
                  </TableCell>
                  <TableCell className="text-right">{cat.daysPerYear}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(cat.subtotal)}</TableCell>
                </TableRow>
              ))}
              <TableRow className="bg-muted/50 font-bold">
                <TableCell>TOTAL PNAE</TableCell>
                <TableCell />
                <TableCell />
                <TableCell />
                <TableCell className="text-right">{formatCurrency(result.pnaeCurrent)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>

        {result.pnaeGap > 0 && (
          <div className="p-6 border-t">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                  <p className="font-semibold text-sm text-red-700 dark:text-red-400">
                    Integral sem registro
                  </p>
                </div>
                <p className="text-lg font-bold text-red-600 dark:text-red-400">
                  Perda: {formatCurrency(result.pnaeGap)}/ano
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Alunos em tempo integral sem registro perdem R$ 1,00/dia adicional
                </p>
              </div>
              <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  <p className="font-semibold text-sm text-amber-700 dark:text-amber-400">
                    Agricultura familiar
                  </p>
                </div>
                <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                  30% obrigatório de compras da agricultura familiar
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Verifique o percentual atual para evitar risco de devolução de recursos
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
