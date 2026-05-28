import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Landmark, ExternalLink } from "lucide-react";
import { formatCurrency, type InvestmentResult, type GapItem } from "@/lib/investmentCalculations";

interface Props {
  result: InvestmentResult;
  onResolveGap: (gap: GapItem) => void;
}

export function FundebSection({ result, onResolveGap }: Props) {
  return (
    <Card className="border-none shadow-lg">
      <CardHeader className="bg-gradient-to-r from-[hsl(210,60%,25%)] to-[hsl(210,50%,35%)] text-white rounded-t-lg">
        <div className="flex items-center gap-3">
          <Landmark className="h-6 w-6" />
          <div>
            <CardTitle className="text-lg">FUNDEB — Fundo de Manutenção da Educação Básica</CardTitle>
            <p className="text-white/70 text-sm mt-1">
              R$ 370,3 bilhões em 2026 | VAAF-MIN: R$ 5.699/aluno | VAAT-MIN: R$ 8.072/aluno
            </p>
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
                <TableHead className="text-right">Fator</TableHead>
                <TableHead className="text-right">Valor/aluno</TableHead>
                <TableHead className="text-right">Subtotal Atual</TableHead>
                <TableHead className="text-right">Otimizado</TableHead>
                <TableHead className="text-right">Gap</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.fundebCategories.map((cat, i) => (
                <TableRow key={i} className={cat.gap > 0 ? "bg-red-50 dark:bg-red-950/20" : ""}>
                  <TableCell className="font-medium">{cat.label}</TableCell>
                  <TableCell className="text-right">{cat.count.toLocaleString("pt-BR")}</TableCell>
                  <TableCell className="text-right">{cat.factor.toFixed(2).replace(".", ",")}</TableCell>
                  <TableCell className="text-right">{formatCurrency(cat.valuePerStudent)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(cat.subtotal)}</TableCell>
                  <TableCell className="text-right text-emerald-700 dark:text-emerald-400 font-medium">
                    {formatCurrency(cat.optimizedSubtotal)}
                  </TableCell>
                  <TableCell className="text-right">
                    {cat.gap > 0 ? (
                      <Badge variant="destructive" className="text-xs">{formatCurrency(cat.gap)}</Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className="bg-muted/50 font-bold">
                <TableCell>TOTAL FUNDEB</TableCell>
                <TableCell className="text-right">{result.totalStudents.toLocaleString("pt-BR")}</TableCell>
                <TableCell />
                <TableCell />
                <TableCell className="text-right">{formatCurrency(result.fundebCurrent)}</TableCell>
                <TableCell className="text-right text-emerald-700 dark:text-emerald-400">
                  {formatCurrency(result.fundebOptimized)}
                </TableCell>
                <TableCell className="text-right">
                  <Badge variant="destructive">{formatCurrency(result.fundebGap)}</Badge>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>

        {/* Gap Cards */}
        {result.gaps.length > 0 && (
          <div className="p-6 border-t">
            <h4 className="text-sm font-semibold text-destructive flex items-center gap-2 mb-4">
              <AlertTriangle className="h-4 w-4" />
              Gaps identificados — Receita que está sendo perdida
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {result.gaps.map((gap) => (
                <div
                  key={gap.id}
                  className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4"
                >
                  <div className="flex items-start gap-2 mb-2">
                    <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-sm text-red-700 dark:text-red-400">{gap.title}</p>
                      <p className="text-xs text-muted-foreground">{gap.count} alunos</p>
                    </div>
                  </div>
                  <p className="text-lg font-bold text-red-600 dark:text-red-400 mb-1">
                    Perda: {formatCurrency(gap.totalLoss)}/ano
                  </p>
                  <p className="text-xs text-muted-foreground mb-3">{gap.description}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-xs border-red-300 text-red-700 hover:bg-red-100 dark:border-red-700 dark:text-red-400"
                    onClick={() => onResolveGap(gap)}
                  >
                    <ExternalLink className="h-3 w-3 mr-1" />
                    Como resolver →
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
