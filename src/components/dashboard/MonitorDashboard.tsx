import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSchoolSelector } from "@/hooks/useSchoolSelector";
import { SchoolSelector } from "@/components/professor/SchoolSelector";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, GraduationCap, CalendarCheck, MessageSquare, Bell, AlertCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";

const QUICK_LINKS = [
  { label: "Alunos", icon: Users, href: "/alunos" },
  { label: "Turmas", icon: GraduationCap, href: "/turmas" },
  { label: "Frequência", icon: CalendarCheck, href: "/frequencia" },
  { label: "Comunicados", icon: MessageSquare, href: "/comunicados" },
  { label: "Notificações", icon: Bell, href: "/notificacoes" },
];

export default function MonitorDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { isMaster, schools, selectedSchoolId, setSelectedSchoolId, effectiveSchoolId } = useSchoolSelector();

  const { data: metrics, isLoading } = useQuery({
    queryKey: ["monitor-metrics", effectiveSchoolId],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];

      // Last 5 school days (approximate)
      const fiveDaysAgo = new Date();
      fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 7);
      const fiveDaysAgoStr = fiveDaysAgo.toISOString().split("T")[0];

      let studentsQuery = supabase.from("students").select("id", { count: "exact", head: true });
      let classesQuery = supabase.from("classes").select("id, name").eq("is_active", true);
      let todayAttQuery = supabase.from("attendance").select("class_id, status").eq("date", today);
      let recentAttQuery = supabase.from("attendance").select("status").gte("date", fiveDaysAgoStr).lt("date", today);

      if (effectiveSchoolId) {
        studentsQuery = studentsQuery.eq("school_id", effectiveSchoolId);
        classesQuery = classesQuery.eq("school_id", effectiveSchoolId);
      }

      const [studentsRes, classesRes, todayAttRes, recentAttRes] = await Promise.all([
        studentsQuery, classesQuery, todayAttQuery, recentAttQuery,
      ]);

      const todayRecords = todayAttRes.data ?? [];
      const todayPresent = todayRecords.filter(r => r.status === "Presente").length;
      const todayTotal = todayRecords.length;

      const recentRecords = recentAttRes.data ?? [];
      const recentPresent = recentRecords.filter(r => r.status === "Presente").length;
      const recentAvg = recentRecords.length > 0 ? Math.round((recentPresent / recentRecords.length) * todayTotal) : 0;

      const todayPct = todayTotal > 0 ? Math.round((todayPresent / todayTotal) * 100) : 0;

      // Classes without attendance today
      const classesWithAttendance = new Set(todayRecords.map(r => r.class_id));
      const classesPending = (classesRes.data ?? []).filter(c => !classesWithAttendance.has(c.id));

      const diff = todayPresent - recentAvg;

      return {
        students: studentsRes.count ?? 0,
        classes: (classesRes.data ?? []).length,
        todayPresent,
        todayTotal,
        todayPct,
        classesPending,
        trend: recentAvg > 0 ? {
          value: `${Math.abs(diff)} vs média`,
          direction: diff > 0 ? "up" as const : diff < 0 ? "down" as const : "neutral" as const,
        } : undefined,
      };
    },
  });

  const firstName = profile?.full_name?.split(" ")[0] || "Monitor(a)";

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Olá, {firstName}! 👋</h1>
        <p className="text-muted-foreground">Painel do Monitor — acompanhe alunos e turmas.</p>
      </div>

      {isMaster && schools && (
        <SchoolSelector schools={schools} value={selectedSchoolId} onChange={setSelectedSchoolId} />
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard title="Total de Alunos" value={metrics?.students ?? 0} icon={<Users className="h-6 w-6 text-primary" />} borderColor="border-l-primary" />
        <MetricCard title="Turmas Ativas" value={metrics?.classes ?? 0} icon={<GraduationCap className="h-6 w-6 text-accent" />} borderColor="border-l-accent" />
        <MetricCard
          title="Presenças Hoje"
          value={metrics?.todayPresent ?? 0}
          icon={<CalendarCheck className="h-6 w-6 text-success" />}
          borderColor="border-l-success"
          trend={metrics?.trend}
        />
      </div>

      {/* Daily progress */}
      <Card>
        <CardHeader><CardTitle className="text-lg">Frequência do Dia</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between text-sm">
            <span>{metrics?.todayPresent ?? 0} presentes de {metrics?.todayTotal ?? 0} registros</span>
            <span className="font-bold text-primary">{metrics?.todayPct ?? 0}%</span>
          </div>
          <Progress value={metrics?.todayPct ?? 0} className="h-3" />
        </CardContent>
      </Card>

      {/* Pending classes */}
      {metrics?.classesPending && metrics.classesPending.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-warning" />
              Turmas sem Frequência Hoje ({metrics.classesPending.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {metrics.classesPending.slice(0, 9).map(c => (
                <div key={c.id} className="text-sm p-2 rounded bg-warning/10 text-warning font-medium text-center">
                  {c.name}
                </div>
              ))}
              {metrics.classesPending.length > 9 && (
                <div className="text-sm p-2 text-muted-foreground text-center">+{metrics.classesPending.length - 9} mais</div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <div>
        <h2 className="text-lg font-semibold mb-3">Acesso Rápido</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {QUICK_LINKS.map(link => (
            <Card key={link.href} className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => navigate(link.href)}>
              <CardContent className="p-6 flex flex-col items-center gap-3 text-center">
                <link.icon className="h-8 w-8 text-primary" />
                <span className="font-medium">{link.label}</span>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
