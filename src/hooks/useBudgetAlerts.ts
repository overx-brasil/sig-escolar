import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useNotifications } from "./useNotifications";

interface Program {
  id: string;
  name: string;
  total_budget: number;
  executed_amount: number;
}

const THRESHOLDS = [
  { pct: 100, label: "CRÍTICO", color: "destructive" as const, icon: "🔴" },
  { pct: 90, label: "Alerta", color: "destructive" as const, icon: "🟠" },
  { pct: 75, label: "Atenção", color: "default" as const, icon: "🟡" },
  { pct: 50, label: "Acompanhamento", color: "secondary" as const, icon: "🔵" },
];

function getThreshold(pct: number) {
  return THRESHOLDS.find(t => pct >= t.pct);
}

export interface BudgetAlert {
  program: Program;
  pct: number;
  threshold: typeof THRESHOLDS[0];
}

export function useBudgetAlerts(programs: Program[]) {
  const { createNotification } = useNotifications();
  const notifiedRef = useRef<Set<string>>(new Set());

  const alerts: BudgetAlert[] = programs
    .map(p => {
      const t = Number(p.total_budget);
      const e = Number(p.executed_amount);
      const pct = t > 0 ? (e / t) * 100 : 0;
      const threshold = getThreshold(pct);
      return threshold ? { program: p, pct, threshold } : null;
    })
    .filter(Boolean) as BudgetAlert[];

  useEffect(() => {
    alerts.forEach(a => {
      const key = `${a.program.id}-${a.threshold.pct}`;
      if (!notifiedRef.current.has(key)) {
        notifiedRef.current.add(key);

        toast.warning(
          `${a.threshold.icon} ${a.threshold.label}: ${a.program.name} atingiu ${a.pct.toFixed(1)}% de execução`,
          { duration: 6000 }
        );

        createNotification.mutate({
          title: `${a.threshold.label}: ${a.program.name}`,
          message: `O programa "${a.program.name}" atingiu ${a.pct.toFixed(1)}% de execução orçamentária (limite: ${a.threshold.pct}%).`,
          type: a.threshold.pct >= 90 ? "warning" : "info",
          module: "financeiro",
          metadata: { program_id: a.program.id, pct: a.pct, threshold: a.threshold.pct },
        });
      }
    });
  }, [alerts.map(a => `${a.program.id}-${a.threshold.pct}`).join(",")]);

  return alerts;
}
