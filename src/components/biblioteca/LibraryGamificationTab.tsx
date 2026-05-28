import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Trophy, Medal, Star, Target } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface Props {
  schoolId: string;
}

const BADGES = [
  { min: 50, label: "Bibliotecário Honorário", emoji: "🏛️", color: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200" },
  { min: 30, label: "Mestre Literário", emoji: "📖", color: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200" },
  { min: 15, label: "Leitor Ávido", emoji: "🔥", color: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200" },
  { min: 5, label: "Explorador", emoji: "🧭", color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" },
  { min: 0, label: "Iniciante", emoji: "🌱", color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" },
];

function getBadge(count: number) {
  return BADGES.find(b => count >= b.min) || BADGES[BADGES.length - 1];
}

export default function LibraryGamificationTab({ schoolId }: Props) {
  const { data: loans = [] } = useQuery({
    queryKey: ["library-loans-gamification", schoolId],
    queryFn: async () => {
      const { data } = await supabase
        .from("library_loans")
        .select("id, student_id, status, return_date, students(full_name)")
        .eq("school_id", schoolId)
        .eq("status", "Devolvido");
      return data || [];
    },
    enabled: !!schoolId,
  });

  // Build reader stats
  const readerStats: Record<string, { name: string; count: number }> = {};
  loans.forEach((l: any) => {
    const sid = l.student_id;
    const name = l.students?.full_name || "?";
    if (!readerStats[sid]) readerStats[sid] = { name, count: 0 };
    readerStats[sid].count++;
  });

  const ranking = Object.entries(readerStats)
    .map(([id, { name, count }]) => ({ id, name, count, badge: getBadge(count) }))
    .sort((a, b) => b.count - a.count);

  const totalReaders = ranking.length;
  const totalReturned = loans.length;
  const readerOfMonth = ranking[0];

  // Badge distribution
  const badgeCounts = BADGES.map(b => ({
    ...b,
    count: ranking.filter(r => r.badge.label === b.label).length,
  }));

  // Monthly goal: 2 books/month
  const MONTHLY_GOAL = 2;
  const now = new Date();
  const thisMonthLoans = loans.filter((l: any) => {
    const d = new Date(l.return_date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const avgThisMonth = totalReaders > 0 ? thisMonthLoans.length / totalReaders : 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-4">
        <MetricCard title="Leitores Ativos" value={totalReaders} icon={<Trophy className="h-6 w-6" />} />
        <MetricCard title="Livros Devolvidos" value={totalReturned} icon={<Medal className="h-6 w-6" />} />
        <MetricCard title="Média Este Mês" value={avgThisMonth.toFixed(1)} icon={<Target className="h-6 w-6" />} />
        <MetricCard title="Meta Mensal" value={`${MONTHLY_GOAL} livros`} icon={<Star className="h-6 w-6" />} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Reader of the month */}
        <Card>
          <CardHeader><CardTitle className="text-sm">🏆 Leitor do Mês</CardTitle></CardHeader>
          <CardContent>
            {readerOfMonth ? (
              <div className="flex flex-col items-center gap-3 py-4">
                <div className="text-4xl">{readerOfMonth.badge.emoji}</div>
                <p className="font-semibold text-lg">{readerOfMonth.name}</p>
                <Badge className={readerOfMonth.badge.color}>{readerOfMonth.badge.label}</Badge>
                <p className="text-muted-foreground text-sm">{readerOfMonth.count} livro{readerOfMonth.count > 1 ? "s" : ""} lido{readerOfMonth.count > 1 ? "s" : ""}</p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">Nenhum leitor registrado ainda</p>
            )}
          </CardContent>
        </Card>

        {/* Badge distribution */}
        <Card>
          <CardHeader><CardTitle className="text-sm">🎖️ Distribuição de Medalhas</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {badgeCounts.map(b => (
              <div key={b.label} className="flex items-center gap-3">
                <span className="text-lg">{b.emoji}</span>
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span>{b.label} ({b.min}+ livros)</span>
                    <span className="font-medium">{b.count}</span>
                  </div>
                  <Progress value={totalReaders > 0 ? (b.count / totalReaders) * 100 : 0} className="h-2" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Full ranking */}
      <Card>
        <CardHeader><CardTitle className="text-sm">📊 Ranking Completo</CardTitle></CardHeader>
        <CardContent className="space-y-2 max-h-[400px] overflow-y-auto">
          {ranking.length > 0 ? ranking.map((r, i) => (
            <div key={r.id} className="flex items-center justify-between text-sm py-1 border-b last:border-0">
              <span className="flex items-center gap-2">
                {i < 3 ? (
                  <Badge variant="default" className="h-6 w-6 p-0 flex items-center justify-center text-xs">
                    {i + 1}
                  </Badge>
                ) : (
                  <span className="text-muted-foreground w-6 text-center">{i + 1}</span>
                )}
                <span className="text-base">{r.badge.emoji}</span>
                <span className="truncate max-w-[200px]">{r.name}</span>
              </span>
              <div className="flex items-center gap-2">
                <Badge className={r.badge.color}>{r.badge.label}</Badge>
                <Badge variant="outline">{r.count} livro{r.count > 1 ? "s" : ""}</Badge>
              </div>
            </div>
          )) : (
            <p className="text-sm text-muted-foreground text-center py-8">Nenhum leitor registrado</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
