import { useAuth } from "@/contexts/AuthContext";
import { useSchoolSelector } from "@/hooks/useSchoolSelector";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MetricCard, AlertItem } from "./MetricCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { Users, GraduationCap, ClipboardCheck, BarChart3, BookOpen, MessageSquare } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";

const QUICK_LINKS = [
  { label: "Alunos", icon: Users, href: "/alunos" },
  { label: "Turmas", icon: GraduationCap, href: "/turmas" },
  { label: "Frequência", icon: ClipboardCheck, href: "/frequencia" },
  { label: "Notas e Avaliações", icon: BarChart3, href: "/notas" },
  { label: "Planejamento", icon: BookOpen, href: "/planejamento" },
  { label: "Comunicados", icon: MessageSquare, href: "/comunicados" },
];

export default function CoordenadorPedagogicoDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { isMaster, schools, selectedSchoolId, setSelectedSchoolId, effectiveSchoolId } = useSchoolSelector();

  const { data, isLoading } = useQuery({
    queryKey: ["coord-pedagogico-dashboard", effectiveSchoolId],
    queryFn: async () => {
      let classesQuery = supabase.from("classes").select("id, name").eq("is_active", true).eq("academic_year", 2026);
      if (effectiveSchoolId) classesQuery = classesQuery.eq("school_id", effectiveSchoolId);
      const { data: classesData } = await classesQuery;
      const classIds = classesData?.map(c => c.id) ?? [];
      const totalClasses = classIds.length;

      let avgFrequency = 0;
      let totalEnrolled = 0;
      let frequencyByClass: { name: string; frequency: number }[] = [];
      let prevMonthFrequency = 0;

      if (classIds.length > 0) {
        // Current month attendance
        const now = new Date();
        const curMonthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
        const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const prevMonthStart = `${prevMonth.getFullYear()}-${String(prevMonth.getMonth() + 1).padStart(2, "0")}-01`;
        const prevMonthEnd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;

        const { data: curAttendance } = await supabase.from("attendance")
          .select("class_id, status").in("class_id", classIds).gte("date", curMonthStart);

        const { data: prevAttendance } = await supabase.from("attendance")
          .select("status").in("class_id", classIds).gte("date", prevMonthStart).lt("date", prevMonthEnd);

        const curRecords = curAttendance ?? [];
        const curPresent = curRecords.filter(r => r.status === "Presente").length;
        avgFrequency = curRecords.length > 0 ? Math.round((curPresent / curRecords.length) * 100) : 0;

        const prevRecords = prevAttendance ?? [];
        const prevPresent = prevRecords.filter(r => r.status === "Presente").length;
        prevMonthFrequency = prevRecords.length > 0 ? Math.round((prevPresent / prevRecords.length) * 100) : 0;

        // Frequency by class
        const classMap = new Map<string, { present: number; total: number }>();
        for (const r of curRecords) {
          const entry = classMap.get(r.class_id) || { present: 0, total: 0 };
          entry.total++;
          if (r.status === "Presente") entry.present++;
          classMap.set(r.class_id, entry);
        }

        frequencyByClass = (classesData ?? [])
          .map(c => {
            const entry = classMap.get(c.id);
            return { name: c.name, frequency: entry ? Math.round((entry.present / entry.total) * 100) : 100 };
          })
          .sort((a, b) => a.frequency - b.frequency)
          .slice(0, 5);

        const { count } = await supabase.from("enrollments").select("*", { count: "exact", head: true }).in("class_id", classIds).eq("status", "Matriculado");
        totalEnrolled = count ?? 0;
      }

      const freqDiff = avgFrequency - prevMonthFrequency;

      return { totalClasses, avgFrequency, totalEnrolled, frequencyByClass, freqDiff, prevMonthFrequency };
    },
  });

  const freqTrend = data?.freqDiff !== undefined && data.prevMonthFrequency > 0
    ? { value: `${Math.abs(data.freqDiff)}pp`, direction: data.freqDiff > 0 ? "up" as const : data.freqDiff < 0 ? "down" as const : "neutral" as const }
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Olá, {profile?.full_name?.split(" ")[0] || "Coordenador(a)"}! 👋</h1>
          <p className="text-muted-foreground">Painel de acompanhamento pedagógico</p>
        </div>
        {isMaster && schools && (
          <Select value={selectedSchoolId} onValueChange={setSelectedSchoolId}>
            <SelectTrigger className="w-64"><SelectValue placeholder="Selecione uma escola" /></SelectTrigger>
            <SelectContent>
              {schools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <MetricCard title="Turmas Ativas" value={data?.totalClasses ?? 0} icon={<GraduationCap className="h-8 w-8 text-primary" />} borderColor="border-l-primary" />
            <MetricCard
              title="Frequência Média (mês)"
              value={`${data?.avgFrequency ?? 0}%`}
              icon={<ClipboardCheck className="h-8 w-8 text-success" />}
              borderColor="border-l-success"
              valueColor={data?.avgFrequency && data.avgFrequency < 75 ? "text-destructive" : "text-success"}
              trend={freqTrend}
            />
            <MetricCard title="Alunos Matriculados" value={data?.totalEnrolled ?? 0} icon={<Users className="h-8 w-8 text-accent-foreground" />} borderColor="border-l-accent" />
          </div>

          {data?.avgFrequency !== undefined && data.avgFrequency < 75 && (
            <AlertItem severity="critical" message={`Frequência média está em ${data.avgFrequency}% — abaixo do mínimo de 75%`} />
          )}

          {data?.frequencyByClass && data.frequencyByClass.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-lg">Top 5 Turmas com Menor Frequência</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={data.frequencyByClass} layout="vertical" margin={{ left: 10, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tickFormatter={v => `${v}%`} />
                    <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v: number) => `${v}%`} />
                    <Bar dataKey="frequency" radius={[0, 4, 4, 0]}>
                      {data.frequencyByClass.map((entry, i) => (
                        <Cell key={i} fill={entry.frequency < 75 ? "hsl(var(--destructive))" : "hsl(var(--primary))"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </>
      )}

      <Card>
        <CardHeader><CardTitle className="text-lg">Acesso Rápido</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {QUICK_LINKS.map(link => (
              <Card key={link.href} className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => navigate(link.href)}>
                <CardContent className="p-6 flex flex-col items-center gap-3 text-center">
                  <link.icon className="h-8 w-8 text-primary" />
                  <span className="font-medium text-sm">{link.label}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
