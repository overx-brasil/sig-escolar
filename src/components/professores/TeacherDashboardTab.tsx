import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { Progress } from "@/components/ui/progress";
import { Users, UserCheck, GraduationCap, AlertTriangle, Clock, BookOpen } from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const CHART_COLORS = ["hsl(var(--primary))", "hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--destructive))", "hsl(var(--accent))", "#8E44AD", "#3498DB"];

export default function TeacherDashboardTab() {
  const { data: teachers } = useQuery({
    queryKey: ["teachers"],
    queryFn: async () => {
      const { data } = await supabase.from("teachers").select("*").order("full_name");
      return data || [];
    },
  });

  const { data: allocations } = useQuery({
    queryKey: ["teacher-schools"],
    queryFn: async () => {
      const { data } = await supabase.from("teacher_schools").select("*, schools(name)");
      return data || [];
    },
  });

  const { data: classSchedules } = useQuery({
    queryKey: ["class-schedule-count"],
    queryFn: async () => {
      const { data } = await supabase.from("class_schedule").select("teacher_id");
      return data || [];
    },
  });

  if (!teachers) return null;

  const total = teachers.length;
  const active = teachers.filter(t => t.functional_status === "Ativo").length;
  const onLeave = teachers.filter(t => ["Licença Médica", "Afastado", "Férias"].includes(t.functional_status || "")).length;

  // Workload analysis
  const overloaded = teachers.filter(t => {
    const allocHrs = allocations?.filter(a => a.teacher_id === t.id).reduce((s, a) => s + (a.allocated_hours || 0), 0) || 0;
    return allocHrs > (t.weekly_hours || 40);
  }).length;

  const unallocated = teachers.filter(t => {
    const hasAlloc = allocations?.some(a => a.teacher_id === t.id);
    return !hasAlloc && t.functional_status === "Ativo";
  }).length;

  // By role type
  const byRole = teachers.reduce((acc: Record<string, number>, t) => {
    const role = t.role_type || "Outro";
    acc[role] = (acc[role] || 0) + 1;
    return acc;
  }, {});
  const roleData = Object.entries(byRole).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

  // By employment type
  const byEmployment = teachers.reduce((acc: Record<string, number>, t) => {
    const emp = t.employment_type || "Outro";
    acc[emp] = (acc[emp] || 0) + 1;
    return acc;
  }, {});
  const empData = Object.entries(byEmployment).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

  // By status
  const byStatus = teachers.reduce((acc: Record<string, number>, t) => {
    const s = t.functional_status || "Ativo";
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});
  const statusData = Object.entries(byStatus).map(([name, value]) => ({ name, value }));

  // Education degree stats
  const withDegree = teachers.filter(t => t.education_degree).length;
  const withSpecialization = teachers.filter(t => t.specializations).length;

  // Teachers with most class slots
  const teacherSlots: Record<string, number> = {};
  classSchedules?.forEach(cs => {
    if (cs.teacher_id) teacherSlots[cs.teacher_id] = (teacherSlots[cs.teacher_id] || 0) + 1;
  });
  const topTeachers = Object.entries(teacherSlots)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([id, slots]) => ({
      name: teachers.find(t => t.id === id)?.full_name?.split(" ").slice(0, 2).join(" ") || "—",
      aulas: slots,
    }));

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card><CardContent className="pt-4 text-center">
          <Users className="h-5 w-5 mx-auto text-primary mb-1" />
          <p className="text-2xl font-bold">{total}</p>
          <p className="text-xs text-muted-foreground">Total</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 text-center">
          <UserCheck className="h-5 w-5 mx-auto text-success mb-1" />
          <p className="text-2xl font-bold text-success">{active}</p>
          <p className="text-xs text-muted-foreground">Ativos</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 text-center">
          <Clock className="h-5 w-5 mx-auto text-warning mb-1" />
          <p className="text-2xl font-bold text-warning">{onLeave}</p>
          <p className="text-xs text-muted-foreground">Afastados</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 text-center">
          <AlertTriangle className="h-5 w-5 mx-auto text-destructive mb-1" />
          <p className="text-2xl font-bold text-destructive">{overloaded}</p>
          <p className="text-xs text-muted-foreground">CH Excedida</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 text-center">
          <BookOpen className="h-5 w-5 mx-auto text-muted-foreground mb-1" />
          <p className="text-2xl font-bold">{unallocated}</p>
          <p className="text-xs text-muted-foreground">Sem Alocação</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 text-center">
          <GraduationCap className="h-5 w-5 mx-auto text-primary mb-1" />
          <p className="text-2xl font-bold">{Math.round((withDegree / total) * 100)}%</p>
          <p className="text-xs text-muted-foreground">Com Graduação</p>
        </CardContent></Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* By Role */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Por Função</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={roleData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, value }) => `${name}: ${value}`}>
                  {roleData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* By Status */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Por Status</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, value }) => `${name}: ${value}`}>
                  {statusData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* By Employment */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Por Vínculo</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {empData.map(e => (
                <div key={e.name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span>{e.name}</span>
                    <span className="font-semibold">{e.value}</span>
                  </div>
                  <Progress value={(e.value / total) * 100} className="h-2" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top teachers by class slots */}
      {topTeachers.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Professores com Mais Aulas no Horário</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={topTeachers} layout="vertical" margin={{ left: 80 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={80} />
                <Tooltip />
                <Bar dataKey="aulas" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Formation summary */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Formação do Corpo Docente</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Com Graduação Informada</p>
              <div className="flex items-center gap-2">
                <Progress value={(withDegree / total) * 100} className="h-3 flex-1" />
                <span className="text-sm font-semibold">{withDegree}/{total}</span>
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Com Especialização</p>
              <div className="flex items-center gap-2">
                <Progress value={(withSpecialization / total) * 100} className="h-3 flex-1" />
                <span className="text-sm font-semibold">{withSpecialization}/{total}</span>
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Alocados em Escolas</p>
              <div className="flex items-center gap-2">
                <Progress value={((total - unallocated) / total) * 100} className="h-3 flex-1" />
                <span className="text-sm font-semibold">{total - unallocated}/{total}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
