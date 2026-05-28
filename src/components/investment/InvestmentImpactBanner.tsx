import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshCw, FileText, TrendingUp, AlertTriangle } from "lucide-react";
import { formatCurrency, formatCurrencyShort, type InvestmentResult } from "@/lib/investmentCalculations";

interface Props {
  result: InvestmentResult;
  municipio: string;
  onRecalculate: () => void;
  onExportPdf: () => void;
}

export function InvestmentImpactBanner({ result, municipio, onRecalculate, onExportPdf }: Props) {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-[hsl(200,60%,18%)] via-[hsl(200,50%,22%)] to-[hsl(160,40%,25%)] p-6 md:p-10 text-white relative overflow-hidden">
      {/* Decorative circles */}
      <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full bg-white/5" />
      <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-white/5" />

      <div className="relative z-10">
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <TrendingUp className="h-7 w-7 text-emerald-400" />
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-secondary">
            Potencial de Investimentos — Rede Municipal de {municipio}
          </h1>
          {result.isSimulation && (
            <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40 text-xs">
              🎯 Modo Simulação
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {/* Current */}
          <div className="bg-white/10 backdrop-blur rounded-xl p-5 border border-white/10">
            <p className="text-white/60 text-sm mb-1">Receita atual estimada</p>
            <p className="text-2xl md:text-3xl font-bold text-white">
              {formatCurrencyShort(result.totalCurrentRevenue)}
            </p>
          </div>

          {/* Optimized */}
          <div className="bg-white/10 backdrop-blur rounded-xl p-5 border border-emerald-400/30">
            <p className="text-emerald-300/80 text-sm mb-1">Receita otimizada</p>
            <p className="text-2xl md:text-3xl font-bold text-emerald-300">
              {formatCurrencyShort(result.totalOptimizedRevenue)}
            </p>
          </div>

          {/* GAP */}
          <div className="bg-red-500/15 backdrop-blur rounded-xl p-5 border border-red-400/30 animate-pulse">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="h-4 w-4 text-red-300" />
              <p className="text-red-300/80 text-sm">GAP de receita</p>
            </div>
            <p className="text-2xl md:text-3xl font-bold text-red-300">
              {formatCurrencyShort(result.totalGap)}/ano
            </p>
          </div>
        </div>

        <p className="text-white/70 text-sm mb-6 max-w-3xl">
          Seu município pode estar perdendo{" "}
          <span className="text-red-300 font-semibold">{formatCurrency(result.totalGap)}</span>{" "}
          por ano por não documentar corretamente os dados educacionais.
        </p>

        <div className="flex flex-wrap gap-3">
          <Button onClick={onRecalculate} variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
            <RefreshCw className="h-4 w-4 mr-2" />
            Recalcular com dados reais
          </Button>
          <Button onClick={onExportPdf} className="bg-emerald-600 hover:bg-emerald-700 text-white">
            <FileText className="h-4 w-4 mr-2" />
            Exportar Relatório PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
