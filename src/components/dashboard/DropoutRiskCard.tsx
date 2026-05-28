import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, TrendingDown, Brain, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface Prediction {
  student_id: string;
  student_name: string;
  school_name: string;
  class_name: string | null;
  frequency_pct: number | null;
  avg_grade: number | null;
  risk_score: number;
  risk_level: "alto" | "medio" | "baixo";
  factors: string[];
}

interface RiskSummary {
  total: number;
  high: number;
  medium: number;
  low: number;
  ai_insight: string;
}

function RiskBadge({ level }: { level: string }) {
  const config: Record<string, { label: string; className: string }> = {
    alto: { label: "Alto", className: "bg-destructive text-destructive-foreground" },
    medio: { label: "Médio", className: "bg-warning text-warning-foreground" },
    baixo: { label: "Baixo", className: "bg-success text-primary-foreground" },
  };
  const c = config[level] || config.baixo;
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${c.className}`}>{c.label}</span>;
}

export default function DropoutRiskCard({ schoolId }: { schoolId?: string | null }) {
  const [expanded, setExpanded] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["dropout-risk", schoolId],
    queryFn: async () => {
      const { data: fnData, error: fnError } = await supabase.functions.invoke(
        "predict-dropout-risk",
        { body: { school_id: schoolId || null } }
      );
      if (fnError) throw fnError;
      return fnData as { predictions: Prediction[]; summary: RiskSummary };
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader><Skeleton className="h-6 w-48" /></CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return null;
  }

  const { predictions, summary } = data;
  const atRisk = predictions.filter((p) => p.risk_level !== "baixo");
  const shown = expanded ? atRisk : atRisk.slice(0, 5);

  return (
    <Card className="border-destructive/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-foreground">
            <Brain className="h-5 w-5 text-destructive" />
            Predição de Risco de Evasão (IA)
          </CardTitle>
          <div className="flex gap-2 text-xs">
            <Badge variant="outline" className="border-destructive text-destructive">
              {summary.high} alto
            </Badge>
            <Badge variant="outline" className="border-warning text-warning">
              {summary.medium} médio
            </Badge>
            <Badge variant="outline" className="text-muted-foreground">
              {summary.low} baixo
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {summary.ai_insight && (
          <div className="p-3 rounded-lg bg-muted/50 border border-border text-sm text-muted-foreground flex gap-2">
            <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
            <p>{summary.ai_insight}</p>
          </div>
        )}

        {atRisk.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            Nenhum aluno com risco médio ou alto identificado. 🎉
          </p>
        ) : (
          <>
            <div className="space-y-2">
              {shown.map((student) => (
                <div
                  key={student.student_id}
                  className={cn(
                    "flex items-center justify-between p-3 rounded-lg border",
                    student.risk_level === "alto"
                      ? "bg-destructive/5 border-destructive/20"
                      : "bg-warning/5 border-warning/20"
                  )}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm text-foreground truncate">
                        {student.student_name}
                      </p>
                      <RiskBadge level={student.risk_level} />
                    </div>
                    <div className="flex gap-3 mt-1 text-xs text-muted-foreground">
                      {student.class_name && <span>{student.class_name}</span>}
                      <span>{student.school_name}</span>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {student.factors.map((f, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground"
                        >
                          <TrendingDown className="h-3 w-3" />
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="text-right ml-3 shrink-0">
                    <span className="text-lg font-bold text-foreground">
                      {student.risk_score}
                    </span>
                    <p className="text-xs text-muted-foreground">pts</p>
                  </div>
                </div>
              ))}
            </div>

            {atRisk.length > 5 && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? (
                  <>
                    <ChevronUp className="h-4 w-4 mr-1" /> Mostrar menos
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4 mr-1" /> Ver todos ({atRisk.length})
                  </>
                )}
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
