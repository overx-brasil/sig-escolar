import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { PageTransition } from "@/components/ui/page-transition";

export default function ResponsavelFrequencia() {
  const { session } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["parent-student-data", "self", null],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("get-parent-student-data", { body: {} });
      if (error) return null;
      return data;
    },
    enabled: !!session,
  });

  const student = data?.student;
  const att = data?.attendance;

  if (isLoading) {
    return (
      <div className="p-4 space-y-4 max-w-lg mx-auto">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const freq = att?.frequency ?? 0;
  const isGood = freq >= 75;

  return (
    <PageTransition>
    <div className="p-4 space-y-4 max-w-lg mx-auto">
      <h2 className="text-lg font-semibold">Frequência</h2>

      {student ? (
        <>
          {/* Circular indicator */}
          <Card>
            <CardContent className="pt-6 flex flex-col items-center">
              <div className="relative w-32 h-32">
                <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="hsl(var(--muted))"
                    strokeWidth="3"
                  />
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke={isGood ? "hsl(var(--success))" : "hsl(var(--destructive))"}
                    strokeWidth="3"
                    strokeDasharray={`${freq}, 100`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={cn("text-3xl font-bold", isGood ? "text-success" : "text-destructive")}>
                    {freq}%
                  </span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-2">Frequência Total</p>
            </CardContent>
          </Card>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardContent className="pt-4 text-center">
                <p className="text-2xl font-bold">{att?.monthAbsences ?? 0}</p>
                <p className="text-xs text-muted-foreground">Faltas no mês</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 text-center">
                <p className="text-2xl font-bold">{att?.total ?? 0}</p>
                <p className="text-xs text-muted-foreground">Total de registros</p>
              </CardContent>
            </Card>
          </div>

          {/* Status */}
          <Card className={cn("border", isGood ? "border-success/30 bg-success/5" : "border-destructive/30 bg-destructive/5")}>
            <CardContent className="pt-4 flex items-center gap-3">
              {isGood ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-success" />
                  <p className="text-sm">Frequência dentro do esperado. Continue assim!</p>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                  <div>
                    <p className="text-sm font-medium text-destructive">Frequência abaixo de 75%</p>
                    <p className="text-xs text-muted-foreground mt-1">Entre em contato com a escola para regularizar a situação.</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent className="pt-6 text-center text-muted-foreground">
            <p>Nenhum aluno vinculado.</p>
          </CardContent>
        </Card>
      )}
    </div>
    </PageTransition>
  );
}
