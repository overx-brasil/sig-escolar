import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatCurrencyShort, type InvestmentResult } from "@/lib/investmentCalculations";
import { Gem, TrendingUp } from "lucide-react";

interface Props {
  result: InvestmentResult;
  municipio: string;
}

export function ExecutiveSummary({ result, municipio }: Props) {
  const gainFourYears = result.totalGap * 4 - result.contractCost;

  const sources = [
    { label: "FUNDEB", value: result.fundebGap },
    { label: "VAAR", value: result.vaarPotential },
    { label: "PNAE", value: result.pnaeGap },
    { label: "PDDE", value: result.pddePotential },
    { label: "PNATE", value: result.pnatePotential },
  ];

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="rounded-2xl bg-gradient-to-br from-[hsl(210,60%,20%)] via-[hsl(200,50%,25%)] to-[hsl(160,40%,22%)] p-6 md:p-10 text-white relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-white/5" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <TrendingUp className="h-6 w-6 text-emerald-400" />
            <h2 className="text-xl font-bold bg-primary text-secondary">
              Resumo: Potencial de Investimentos — {municipio}
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            {sources.map((s) => (
              <div key={s.label} className="bg-white/10 backdrop-blur rounded-xl p-4 text-center border border-white/10">
                <p className="text-white/60 text-xs mb-1">{s.label}</p>
                <p className="text-lg md:text-xl font-bold">
                  +{formatCurrencyShort(s.value)}
                </p>
              </div>
            ))}
          </div>

          <div className="text-center py-6">
            <p className="text-white/60 text-sm mb-2">POTENCIAL TOTAL NÃO CAPTADO</p>
            <p className="text-4xl md:text-5xl font-bold text-red-300 animate-pulse">
              {formatCurrency(result.totalGap)}/ano
            </p>
          </div>
        </div>
      </div>

      {/* ROI Card */}
      <Card className="border-2 border-amber-300 dark:border-amber-600 shadow-xl overflow-hidden">
        <div className="bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 dark:from-amber-950/40 dark:via-amber-900/30 dark:to-amber-950/40 p-6 md:p-8">
          <div className="flex items-center gap-3 mb-6">
            <Gem className="h-6 w-6 text-amber-600" />
            <h3 className="text-xl font-bold text-amber-800 dark:text-amber-400">
              Retorno sobre Investimento (ROI)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Custo do SigEscolar</p>
              <p className="text-2xl font-bold">{formatCurrency(result.contractCost)}</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Potencial de captação</p>
              <p className="text-2xl font-bold text-emerald-600">{formatCurrency(result.totalGap)}/ano</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Ganho líquido em 4 anos</p>
              <p className="text-2xl font-bold text-emerald-600">{formatCurrency(gainFourYears)}</p>
            </div>
          </div>

          <Separator className="my-6" />

          <div className="grid grid-cols-2 gap-6 text-center mb-6">
            <div>
              <p className="text-sm text-muted-foreground mb-1">ROI no 1º ano</p>
              <p className="text-4xl font-bold text-amber-700 dark:text-amber-400">{result.roi}%</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Payback</p>
              <p className="text-4xl font-bold text-amber-700 dark:text-amber-400">
                {result.paybackMonths.toFixed(1).replace(".", ",")} meses
              </p>
            </div>
          </div>

          <div className="text-center p-4 bg-white/60 dark:bg-black/20 rounded-xl border border-amber-200 dark:border-amber-800">
            <p className="text-base md:text-lg italic text-amber-900 dark:text-amber-300">
              "Para cada R$ 1 investido no SigEscolar, o município recupera R$ {(result.totalGap / result.contractCost).toFixed(2).replace(".", ",")} em receita federal que estava sendo perdida."
            </p>
          </div>
        </div>
      </Card>

      {/* ESG Opportunities */}
      <Card className="border-none shadow-lg">
        <CardContent className="p-0">
          <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white p-4 rounded-t-lg">
            <h3 className="font-bold text-lg">🌱 Oportunidades ESG e Sustentabilidade</h3>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">Oportunidade</TableHead>
                  <TableHead>Requisito</TableHead>
                  <TableHead>SigEscolar fornece</TableHead>
                  <TableHead className="text-right">Valor estimado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.esgOpportunities.map((opp, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{opp.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{opp.requirement}</TableCell>
                    <TableCell className="text-sm">✅ {opp.sigescolarProvides}</TableCell>
                    <TableCell className="text-right font-medium">{opp.estimatedValue}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Footer */}
      <p className="text-xs text-muted-foreground text-center px-4">
        Gerado pelo SigEscolar | {new Date().toLocaleDateString("pt-BR")} | Valores baseados na Portaria Interministerial MEC/MF 14/2025 e Resolução CIF 5/2024
      </p>
    </div>
  );
}
