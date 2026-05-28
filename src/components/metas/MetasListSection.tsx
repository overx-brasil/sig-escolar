import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Target, CheckCircle2, TrendingUp, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

const INDICATORS = [
  { value: "frequencia", label: "Frequência (%)", unit: "%" },
  { value: "aprovacao", label: "Taxa de Aprovação (%)", unit: "%" },
  { value: "evasao", label: "Taxa de Evasão (%) — meta inferior", unit: "%" },
  { value: "ideb", label: "Nota IDEB", unit: "pts" },
  { value: "matriculas", label: "Total de Matrículas", unit: "alunos" },
  { value: "professores_capacitados", label: "Professores Capacitados (%)", unit: "%" },
];

function getProgressColor(pct: number) {
  if (pct >= 90) return "text-success";
  if (pct >= 60) return "text-warning";
  return "text-destructive";
}

function getStatusIcon(pct: number) {
  if (pct >= 90) return <CheckCircle2 className="h-5 w-5 text-success" />;
  if (pct >= 60) return <TrendingUp className="h-5 w-5 text-warning" />;
  return <AlertTriangle className="h-5 w-5 text-destructive" />;
}

interface MetasListSectionProps {
  goalsBySchool: Record<string, any[]>;
  canManage: boolean;
  onUpdateValue: (id: string, value: number) => void;
}

export default function MetasListSection({ goalsBySchool, canManage, onUpdateValue }: MetasListSectionProps) {
  if (Object.keys(goalsBySchool).length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold text-foreground">Nenhuma meta definida</h3>
          <p className="text-muted-foreground mt-1">
            {canManage
              ? "Clique em 'Nova Meta' para começar a definir os objetivos."
              : "As metas ainda não foram configuradas para esta escola."}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {Object.entries(goalsBySchool).map(([schoolName, schoolGoals]) => (
        <Card key={schoolName}>
          <CardHeader>
            <CardTitle className="text-foreground">{schoolName}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {schoolGoals.map((goal) => {
              const isInverse = goal.indicator === "evasao";
              const pct = goal.target_value > 0
                ? isInverse
                  ? Math.max(0, Math.min(100, ((goal.target_value - goal.current_value + goal.target_value) / (2 * goal.target_value)) * 100))
                  : Math.min(100, (goal.current_value / goal.target_value) * 100)
                : 0;
              const indicatorLabel = INDICATORS.find((i) => i.value === goal.indicator)?.label || goal.indicator;

              return (
                <div key={goal.id} className="p-4 rounded-lg border border-border">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(pct)}
                      <span className="font-medium text-sm text-foreground">{indicatorLabel}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {goal.current_value} / {goal.target_value} {goal.unit}
                      </Badge>
                      <span className={cn("text-sm font-bold", getProgressColor(pct))}>
                        {pct.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <Progress value={pct} className="h-2.5" />
                  {goal.notes && (
                    <p className="text-xs text-muted-foreground mt-2">{goal.notes}</p>
                  )}
                  {canManage && (
                    <div className="flex items-center gap-2 mt-3">
                      <Input
                        type="number"
                        className="w-28 h-8 text-sm"
                        placeholder="Novo valor"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            const val = parseFloat((e.target as HTMLInputElement).value);
                            if (!isNaN(val)) {
                              onUpdateValue(goal.id, val);
                              (e.target as HTMLInputElement).value = "";
                            }
                          }
                        }}
                      />
                      <span className="text-xs text-muted-foreground">Enter para atualizar</span>
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      ))}
    </>
  );
}
