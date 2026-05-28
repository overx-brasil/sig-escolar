import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format, subDays, subMonths, startOfMonth, endOfMonth } from "date-fns";

export function useDiretorDashboard(schoolId: string | null | undefined, academicYear: number) {
  const today = format(new Date(), "yyyy-MM-dd");

  // Enrolled students count
  const { data: enrolledCount = 0, isLoading: loadingEnrolled } = useQuery({
    queryKey: ["diretor-enrolled", schoolId, academicYear],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("enrollments")
        .select("id, classes!inner(school_id)", { count: "exact", head: true })
        .eq("classes.school_id", schoolId!)
        .eq("academic_year", academicYear)
        .eq("status", "Matriculado");
      if (error) throw error;
      return count || 0;
    },
    enabled: !!schoolId,
  });

  // Active classes count
  const { data: classesCount = 0, isLoading: loadingClasses } = useQuery({
    queryKey: ["diretor-classes", schoolId, academicYear],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("classes")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId!)
        .eq("academic_year", academicYear)
        .eq("is_active", true);
      if (error) throw error;
      return count || 0;
    },
    enabled: !!schoolId,
  });

  // Teachers count
  const { data: teachersCount = 0, isLoading: loadingTeachers } = useQuery({
    queryKey: ["diretor-teachers", schoolId],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("teacher_schools")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId!);
      if (error) throw error;
      return count || 0;
    },
    enabled: !!schoolId,
  });

  // Today's attendance
  const { data: todayAttendance, isLoading: loadingAttToday } = useQuery({
    queryKey: ["diretor-att-today", schoolId, today],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("attendance")
        .select("status, classes!inner(school_id)")
        .eq("classes.school_id", schoolId!)
        .eq("date", today);
      if (error) throw error;
      if (!data || data.length === 0) return null;
      const present = data.filter((a: any) => a.status === "Presente").length;
      return Math.round((present / data.length) * 100);
    },
    enabled: !!schoolId,
  });

  // Month attendance
  const { data: monthAttendance, isLoading: loadingAttMonth } = useQuery({
    queryKey: ["diretor-att-month", schoolId, today.slice(0, 7)],
    queryFn: async () => {
      const monthStart = today.slice(0, 8) + "01";
      const { data, error } = await supabase
        .from("attendance")
        .select("status, classes!inner(school_id)")
        .eq("classes.school_id", schoolId!)
        .gte("date", monthStart)
        .lte("date", today);
      if (error) throw error;
      if (!data || data.length === 0) return null;
      const present = data.filter((a: any) => a.status === "Presente").length;
      return Math.round((present / data.length) * 100);
    },
    enabled: !!schoolId,
  });

  // Previous month attendance (for trend)
  const { data: prevMonthAttendance } = useQuery({
    queryKey: ["diretor-att-prev-month", schoolId],
    queryFn: async () => {
      const prevMonth = subMonths(new Date(), 1);
      const prevStart = format(startOfMonth(prevMonth), "yyyy-MM-dd");
      const prevEnd = format(endOfMonth(prevMonth), "yyyy-MM-dd");
      const { data, error } = await supabase
        .from("attendance")
        .select("status, classes!inner(school_id)")
        .eq("classes.school_id", schoolId!)
        .gte("date", prevStart)
        .lte("date", prevEnd);
      if (error) throw error;
      if (!data || data.length === 0) return null;
      const present = data.filter((a: any) => a.status === "Presente").length;
      return Math.round((present / data.length) * 100);
    },
    enabled: !!schoolId,
  });

  // Previous month enrolled count (for trend)
  const { data: prevEnrolledCount } = useQuery({
    queryKey: ["diretor-prev-enrolled", schoolId, academicYear],
    queryFn: async () => {
      const prevMonth = subMonths(new Date(), 1);
      const prevEnd = format(endOfMonth(prevMonth), "yyyy-MM-dd");
      const { count, error } = await supabase
        .from("enrollments")
        .select("id, classes!inner(school_id)", { count: "exact", head: true })
        .eq("classes.school_id", schoolId!)
        .eq("academic_year", academicYear)
        .eq("status", "Matriculado")
        .lte("enrollment_date", prevEnd);
      if (error) throw error;
      return count || 0;
    },
    enabled: !!schoolId,
  });

  // Attendance by class (today)
  const { data: classeAttendance = [], isLoading: loadingClassAtt } = useQuery({
    queryKey: ["diretor-class-att", schoolId, today],
    queryFn: async () => {
      const { data: classes, error: cErr } = await supabase
        .from("classes")
        .select("id, name")
        .eq("school_id", schoolId!)
        .eq("academic_year", academicYear)
        .eq("is_active", true);
      if (cErr) throw cErr;
      if (!classes || classes.length === 0) return [];

      // Get enrollment counts
      const { data: enrollments } = await supabase
        .from("enrollments")
        .select("class_id")
        .in("class_id", classes.map((c: any) => c.id))
        .eq("status", "Matriculado");

      // Get today attendance
      const { data: att } = await supabase
        .from("attendance")
        .select("class_id, status")
        .in("class_id", classes.map((c: any) => c.id))
        .eq("date", today);

      return classes.map((c: any) => {
        const enrolled = (enrollments || []).filter((e: any) => e.class_id === c.id).length;
        const classAtt = (att || []).filter((a: any) => a.class_id === c.id);
        const present = classAtt.filter((a: any) => a.status === "Presente").length;
        const total = classAtt.length;
        return {
          turma: c.name,
          alunos: enrolled,
          freq: total > 0 ? Math.round((present / total) * 100) : null,
        };
      }).slice(0, 10);
    },
    enabled: !!schoolId,
  });

  // Communications (latest 5)
  const { data: comunicados = [], isLoading: loadingComm } = useQuery({
    queryKey: ["diretor-comms", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("communications")
        .select("title, created_at")
        .or(`school_id.eq.${schoolId},school_id.is.null`)
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return (data || []).map((c: any) => ({
        data: format(new Date(c.created_at), "dd/MM"),
        titulo: c.title,
      }));
    },
    enabled: !!schoolId,
  });

  // Busca Ativa: students with 3+ consecutive recent absences
  const { data: alertas = [], isLoading: loadingAlertas } = useQuery({
    queryKey: ["diretor-alertas", schoolId],
    queryFn: async () => {
      const since = format(subDays(new Date(), 30), "yyyy-MM-dd");
      const { data, error } = await supabase
        .from("attendance")
        .select("student_id, date, status, students!inner(full_name), classes!inner(school_id, name)")
        .eq("classes.school_id", schoolId!)
        .eq("status", "Ausente")
        .gte("date", since)
        .order("date", { ascending: false });
      if (error) throw error;
      if (!data) return [];

      // Group by student and count
      const byStudent: Record<string, { nome: string; turma: string; dias: number }> = {};
      data.forEach((a: any) => {
        if (!byStudent[a.student_id]) {
          byStudent[a.student_id] = {
            nome: (a.students as any)?.full_name || "—",
            turma: (a.classes as any)?.name || "—",
            dias: 0,
          };
        }
        byStudent[a.student_id].dias++;
      });

      return Object.values(byStudent)
        .filter((s) => s.dias >= 3)
        .sort((a, b) => b.dias - a.dias)
        .slice(0, 10);
    },
    enabled: !!schoolId,
  });

  // Merenda info
  const { data: merendaInfo } = useQuery({
    queryKey: ["diretor-merenda", schoolId],
    queryFn: async () => {
      const { count } = await supabase
        .from("meal_inventory")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId!);
      return { estoqueItens: count || 0 };
    },
    enabled: !!schoolId,
  });

  // Financial summary
  const { data: financeiro } = useQuery({
    queryKey: ["diretor-finance", academicYear],
    queryFn: async () => {
      const { data: programs } = await supabase
        .from("budget_programs")
        .select("total_budget, executed_amount")
        .eq("academic_year", academicYear);
      const totalBudget = (programs || []).reduce((s: number, p: any) => s + Number(p.total_budget), 0);
      const totalExecuted = (programs || []).reduce((s: number, p: any) => s + Number(p.executed_amount), 0);
      return { saldo: totalBudget - totalExecuted, despesas: totalExecuted };
    },
  });

  const isLoading = loadingEnrolled || loadingClasses || loadingTeachers || loadingAttToday;

  // Compute trends
  const frequencyTrend = monthAttendance != null && prevMonthAttendance != null
    ? { value: `${Math.abs(monthAttendance - prevMonthAttendance)}%`, direction: (monthAttendance > prevMonthAttendance ? "up" : monthAttendance < prevMonthAttendance ? "down" : "neutral") as "up" | "down" | "neutral" }
    : undefined;

  const enrolledTrend = prevEnrolledCount != null && prevEnrolledCount > 0
    ? { value: `${Math.abs(enrolledCount - prevEnrolledCount)}`, direction: (enrolledCount > prevEnrolledCount ? "up" : enrolledCount < prevEnrolledCount ? "down" : "neutral") as "up" | "down" | "neutral" }
    : undefined;

  return {
    enrolledCount,
    classesCount,
    teachersCount,
    todayAttendance,
    monthAttendance,
    classeAttendance,
    comunicados,
    alertas,
    merendaInfo,
    financeiro,
    isLoading,
    frequencyTrend,
    enrolledTrend,
  };
}
