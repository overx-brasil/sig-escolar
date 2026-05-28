import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, AlertCircle, Award } from "lucide-react";
import { formatCurrency, type InvestmentResult } from "@/lib/investmentCalculations";

interface Props {
  result: InvestmentResult;
}

const statusIcons = {
  cumprida: <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
  parcial: <AlertCircle className="h-5 w-5 text-amber-500" />,
  pendente: <XCircle className="h-5 w-5 text-red-500" />,
};

const statusLabels = {
  cumprida: "CUMPRIDA",
  parcial: "Em avaliação",
  pendente: "PENDENTE",
};

const statusBadge = {
  cumprida: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
  parcial: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  pendente: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};

export function VaarSection({ result }: Props) {
  const metCount = result.vaarConditions.filter(c => c.status === "cumprida").length;
  const total = result.vaarConditions.length;
  const isHabilitado = metCount === total;

  return (
    <Card className="border-none shadow-lg">
      <CardHeader className="bg-gradient-to-r from-[hsl(45,70%,40%)] to-[hsl(45,60%,50%)] text-white rounded-t-lg">
        <div className="flex items-center gap-3">
          <Award className="h-6 w-6" />
          <div>
            <CardTitle className="text-lg">VAAR — Complementação por Resultado</CardTitle>
            <p className="text-white/80 text-sm mt-1">
              R$ 7,6 bilhões em 2026 — Complementação EXTRA para redes que cumprem 5 condicionalidades
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6">
        <div className="space-y-3 mb-6">
          {result.vaarConditions.map((cond) => (
            <div key={cond.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border">
              <div className="flex items-center gap-3">
                {statusIcons[cond.status]}
                <span className="font-medium text-sm">{cond.label}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground hidden sm:block">{cond.detail}</span>
                <Badge className={`text-xs ${statusBadge[cond.status]}`}>
                  {statusLabels[cond.status]}
                </Badge>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 p-4 rounded-lg bg-muted/50 border text-center">
            <p className="text-sm text-muted-foreground mb-1">Status</p>
            <p className="text-lg font-bold">
              {metCount} de {total} cumpridas —{" "}
              <span className={isHabilitado ? "text-emerald-600" : "text-red-600"}>
                {isHabilitado ? "HABILITADO" : "INABILITADO"}
              </span>
            </p>
          </div>
          <div className="flex-1 p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 text-center">
            <p className="text-sm text-emerald-700 dark:text-emerald-400 mb-1">💰 Valor estimado se habilitado</p>
            <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {formatCurrency(result.vaarPotential)}/ano
            </p>
          </div>
          {!isHabilitado && (
            <div className="flex-1 p-4 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 text-center">
              <p className="text-sm text-red-700 dark:text-red-400 mb-1">💸 Valor perdido</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                {formatCurrency(result.vaarPotential)}/ano
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
