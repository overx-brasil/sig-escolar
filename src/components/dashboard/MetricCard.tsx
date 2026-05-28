import { ReactNode, ElementType } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: ReactNode;
  icon?: ReactNode;
  iconComponent?: ElementType;
  borderColor?: string;
  valueColor?: string;
  gradient?: string;
  trend?: { value: string; direction: "up" | "down" | "neutral" };
  footer?: ReactNode;
}

export function MetricCard({
  title,
  value,
  icon,
  iconComponent: IconComp,
  borderColor = "border-l-primary",
  valueColor,
  gradient,
  trend,
  footer,
}: MetricCardProps) {
  const TrendIcon = trend?.direction === "up" ? TrendingUp : trend?.direction === "down" ? TrendingDown : Minus;
  const trendColor = trend?.direction === "up" ? "text-success" : trend?.direction === "down" ? "text-destructive" : "text-muted-foreground";

  return (
    <Card className={cn(
      "border border-primary/5 bg-white/70 backdrop-blur-xl rounded-[2.5rem] shadow-premium transition-all duration-500 hover:-translate-y-1 hover:shadow-2xl overflow-hidden flex flex-col",
      borderColor ? borderColor.replace("border-l-", "border-l-4 border-l-") : "border-l-4 border-l-primary/30"
    )}>
      <CardContent className="p-5 flex flex-col gap-4 flex-1">
        <div className="flex items-center gap-4">
          {IconComp ? (
            <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center shrink-0", gradient || "bg-primary/10")}>
              <IconComp className="h-6 w-6 text-primary-foreground" />
            </div>
          ) : (
            <div className="text-3xl shrink-0">{icon}</div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider truncate">{title}</p>
            <div className="flex items-end gap-2 mt-1">
              <div className={cn("text-3xl font-bold leading-tight", valueColor)}>{value}</div>
              {trend && (
                <span className={cn("flex items-center gap-0.5 text-xs font-medium pb-1", trendColor)}>
                  <TrendIcon className="h-3 w-3" />
                  {trend.value}
                </span>
              )}
            </div>
          </div>
        </div>
        {footer && <div className="mt-auto">{footer}</div>}
      </CardContent>
    </Card>
  );
}

interface AlertItemProps {
  message: string;
  severity: "critical" | "warning";
}

export function AlertItem({ message, severity }: AlertItemProps) {
  return (
    <div className={cn(
      "flex items-start gap-3 p-3 rounded-lg text-sm border",
      severity === "critical"
        ? "bg-destructive/5 text-destructive border-destructive/20"
        : "bg-warning/5 text-warning border-warning/20"
    )}>
      <span className={cn("mt-0.5 shrink-0", severity === "critical" && "animate-pulse")}>
        {severity === "critical" ? "🔴" : "⚠️"}
      </span>
      <span className="font-medium">{message}</span>
    </div>
  );
}

interface ProgressCardProps {
  label: string;
  current: number;
  total: number;
}

export function FinanceProgressCard({ label, current, total }: ProgressCardProps) {
  const pct = total > 0 ? Math.round((current / total) * 100) : 0;
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="font-semibold">{label}</span>
        <span className={cn(
          "text-xs font-medium px-2 py-0.5 rounded-full",
          pct >= 90 ? "bg-destructive/10 text-destructive" : pct > 50 ? "bg-warning/10 text-warning" : "bg-muted text-muted-foreground"
        )}>
          {pct}% executado
        </span>
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>R$ {current.toLocaleString("pt-BR")}</span>
        <span>R$ {total.toLocaleString("pt-BR")}</span>
      </div>
      <div className="h-3 bg-muted rounded-full overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            pct >= 90 ? "bg-gradient-to-r from-destructive/80 to-destructive" : pct > 50 ? "bg-gradient-to-r from-warning/80 to-warning" : "bg-gradient-to-r from-muted-foreground/60 to-muted-foreground"
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
