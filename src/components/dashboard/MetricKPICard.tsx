import { ElementType, ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Sparkles } from "lucide-react";

interface Props {
  label: string;
  value: string;
  subValue?: string;
  icon: ElementType;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?: "indigo" | "emerald" | "rose" | "amber" | "slate" | "primary";
  className?: string;
  footer?: ReactNode;
}

export function MetricKPICard({ 
  label, 
  value, 
  subValue,
  icon: Icon, 
  trend, 
  color = "indigo",
  className,
  footer
}: Props) {
  const colorMap = {
    indigo: "text-indigo-600 bg-indigo-50 border-indigo-100",
    emerald: "text-emerald-600 bg-emerald-50 border-emerald-100",
    rose: "text-rose-600 bg-rose-50 border-rose-100",
    amber: "text-amber-600 bg-amber-50 border-amber-100",
    slate: "text-slate-600 bg-slate-50 border-slate-100",
    primary: "text-primary bg-primary/10 border-primary/20",
  };

  return (
    <Card className={cn("glass-card rounded-[2.5rem] overflow-hidden group border-none relative", className)}>
      <CardContent className="p-8">
        <div className="flex items-center justify-between mb-6 relative z-10">
          <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 group-hover:rotate-3 shadow-inner", 
            color !== "primary" ? colorMap[color as keyof typeof colorMap] : "bg-white/20 text-white")}>
            <Icon className="h-7 w-7" />
          </div>
          {trend && (
            <div className={cn(
              "flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest backdrop-blur-md shadow-sm",
              trend.isPositive ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"
            )}>
              {trend.isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {trend.value}%
            </div>
          )}
        </div>
        
        <div className="space-y-1 relative z-10">
          <h3 className="text-3xl font-black tracking-tighter group-hover:scale-105 origin-left transition-all duration-300">{value}</h3>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">{label}</p>
          {subValue && (
            <p className="text-[9px] font-bold uppercase tracking-widest opacity-40 pt-1">{subValue}</p>
          )}
        </div>

        {footer && (
          <div className="mt-6 relative z-10">
            {footer}
          </div>
        )}

        <div className="absolute -right-4 -bottom-4 opacity-[0.05] group-hover:opacity-[0.12] transition-opacity duration-500">
          <Sparkles className="h-24 w-24 rotate-12" />
        </div>
      </CardContent>
    </Card>
  );
}
