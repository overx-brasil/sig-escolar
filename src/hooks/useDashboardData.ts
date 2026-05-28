import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useDashboardStats(academicYear?: number) {
  const isMock = sessionStorage.getItem("sig_mock_session") === "true";
  
  return useQuery({
    queryKey: ["dashboard-stats", academicYear, isMock],
    queryFn: async () => {
      if (isMock) {
        return {
          totalStudents: 12450,
          activeSchools: 42,
          totalTeachers: 850,
          totalClasses: 320,
          enrollments: [],
          budgetPrograms: [
            { id: "1", name: "Merenda Escolar", total_budget: 1000000, executed_amount: 850000 },
            { id: "2", name: "Transporte Escolar", total_budget: 500000, executed_amount: 480000 },
            { id: "3", name: "Manutenção", total_budget: 300000, executed_amount: 120000 }
          ],
        };
      }
      // Get class IDs for the academic year to filter related tables
      let _classIdsFilter: string[] | null = null;
      if (academicYear) {
        const { data: classes } = await supabase
          .from("classes").select("id").eq("academic_year", academicYear).eq("is_active", true);
        classIdsFilter = classes?.map(c => c.id) ?? [];
      }

      const [
        { count: totalStudents },
        { count: activeSchools },
        { count: totalTeachers },
        { count: totalClasses },
        { data: budgetPrograms },
      ] = await Promise.all([
        supabase.from("students").select("*", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("schools").select("*", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("teachers").select("*", { count: "exact", head: true }).eq("is_active", true),
        academicYear
          ? supabase.from("classes").select("*", { count: "exact", head: true }).eq("is_active", true).eq("academic_year", academicYear)
          : supabase.from("classes").select("*", { count: "exact", head: true }).eq("is_active", true),
        academicYear
          ? supabase.from("budget_programs").select("*").eq("academic_year", academicYear)
          : supabase.from("budget_programs").select("*"),
      ]);

      // Enrollments filtered by academic year
      let enrollQuery = supabase.from("enrollments").select("class_id, status");
      if (academicYear) enrollQuery = enrollQuery.eq("academic_year", academicYear);
      const { data: enrollments } = await enrollQuery;

      return {
        totalStudents: totalStudents ?? 0,
        activeSchools: activeSchools ?? 0,
        totalTeachers: totalTeachers ?? 0,
        totalClasses: totalClasses ?? 0,
        enrollments: enrollments ?? [],
        budgetPrograms: budgetPrograms ?? [],
      };
    },
  });
}

export function useAttendanceStats(academicYear?: number) {
  const isMock = sessionStorage.getItem("sig_mock_session") === "true";

  return useQuery({
    queryKey: ["dashboard-attendance", academicYear, isMock],
    queryFn: async () => {
      if (isMock) {
        return {
          avgFrequency: 92,
          monthlyAttendance: [
            { mes: "Fev", frequencia: 90, total: 1000, presentes: 900, ausentes: 100 },
            { mes: "Mar", frequencia: 94, total: 1000, presentes: 940, ausentes: 60 }
          ],
          totalRecords: 2000,
          frequencyTrend: { value: "4%", direction: "up" as const }
        };
      }
      let classIds: string[] | null = null;
      if (academicYear) {
        const { data: classes } = await supabase
          .from("classes").select("id").eq("academic_year", academicYear);
        classIds = classes?.map(c => c.id) ?? [];
      }

      let query = supabase.from("attendance").select("status, date");
      if (classIds) {
        if (classIds.length === 0) return { avgFrequency: 0, monthlyAttendance: [], totalRecords: 0 };
        query = supabase.from("attendance").select("status, date, class_id").in("class_id", classIds);
      }

      const { data, error } = await query;
      if (error) throw error;
      const records = data ?? [];
      const total = records.length;
      const present = records.filter((r) => r.status === "Presente").length;
      const avgFrequency = total > 0 ? Math.round((present / total) * 100) : 0;

      const byMonth: Record<string, { total: number; present: number }> = {};
      records.forEach((r) => {
        const month = r.date.substring(0, 7);
        if (!byMonth[month]) byMonth[month] = { total: 0, present: 0 };
        byMonth[month].total++;
        if (r.status === "Presente") byMonth[month].present++;
      });

      const monthNames: Record<string, string> = {
        "01": "Jan", "02": "Fev", "03": "Mar", "04": "Abr",
        "05": "Mai", "06": "Jun", "07": "Jul", "08": "Ago",
        "09": "Set", "10": "Out", "11": "Nov", "12": "Dez",
      };

      const monthlyAttendance = Object.entries(byMonth)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, val]) => ({
          mes: monthNames[key.split("-")[1]] || key,
          frequencia: Math.round((val.present / val.total) * 100),
          total: val.total,
          presentes: val.present,
          ausentes: val.total - val.present,
        }));

      let frequencyTrend: { value: string; direction: "up" | "down" | "neutral" } | undefined;
      if (monthlyAttendance.length >= 2) {
        const current = monthlyAttendance[monthlyAttendance.length - 1].frequencia;
        const previous = monthlyAttendance[monthlyAttendance.length - 2].frequencia;
        const diff = current - previous;
        frequencyTrend = {
          value: `${Math.abs(diff)}%`,
          direction: diff > 0 ? "up" : diff < 0 ? "down" : "neutral",
        };
      }

      return { avgFrequency, monthlyAttendance, totalRecords: total, frequencyTrend };
    },
  });
}

export function useEnrollmentsByLevel(academicYear?: number) {
  const isMock = sessionStorage.getItem("sig_mock_session") === "true";

  return useQuery({
    queryKey: ["dashboard-enrollments-level", academicYear, isMock],
    queryFn: async () => {
      if (isMock) {
        return {
          enrollmentsByLevel: [
            { etapa: "Ed. Infantil", quantidade: 3200 },
            { etapa: "Ensino Fundamental", quantidade: 8500 },
            { etapa: "Ensino Médio", quantidade: 750 }
          ],
          enrollmentsBySchool: [
            { name: "Escola Municipal A", value: 450 },
            { name: "Escola Municipal B", value: 380 },
            { name: "Centro de Educação C", value: 520 }
          ],
          totalEnrolled: 12450
        };
      }
      let query = supabase
        .from("enrollments")
        .select("status, class_id, classes(education_level, school_id, schools(name))")
        .eq("status", "Matriculado");
      if (academicYear) query = query.eq("academic_year", academicYear);

      const { data, error } = await query;
      if (error) throw error;
      const records = data ?? [];

      const byLevel: Record<string, number> = {};
      const bySchool: Record<string, number> = {};

      records.forEach((r: any) => {
        const level = r.classes?.education_level || "Outros";
        byLevel[level] = (byLevel[level] || 0) + 1;
        const schoolName = r.classes?.schools?.name || "Sem escola";
        bySchool[schoolName] = (bySchool[schoolName] || 0) + 1;
      });

      const enrollmentsByLevel = Object.entries(byLevel).map(([etapa, quantidade]) => ({ etapa, quantidade }));
      const enrollmentsBySchool = Object.entries(bySchool).map(([name, value]) => ({ name, value }));

      return { enrollmentsByLevel, enrollmentsBySchool, totalEnrolled: records.length };
    },
  });
}

export function useEvasionRate(academicYear?: number) {
  const isMock = sessionStorage.getItem("sig_mock_session") === "true";

  return useQuery({
    queryKey: ["dashboard-evasion", academicYear, isMock],
    queryFn: async () => {
      if (isMock) {
        return {
          evasionRate: "1.2",
          evaded: 15,
          total: 12450,
          enrollmentTrend: { value: "120", direction: "up" as const },
          evasionTrend: { value: "0.5%", direction: "up" as const }
        };
      }
      let query = supabase.from("enrollments").select("status, enrollment_date");
      if (academicYear) query = query.eq("academic_year", academicYear);

      const { data, error } = await query;
      if (error) throw error;
      const records = data ?? [];
      const total = records.length;
      const evadedStatuses = ["Transferido", "Evadido", "Desistente"];
      const evaded = records.filter((r) =>
        evadedStatuses.includes(r.status ?? "")
      ).length;
      const evasionRate = total > 0 ? ((evaded / total) * 100).toFixed(1) : "0";

      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;

      const currentNew = records.filter(r => r.enrollment_date?.startsWith(currentMonth) && r.status === "Matriculado").length;
      const prevNew = records.filter(r => r.enrollment_date?.startsWith(prevMonth) && r.status === "Matriculado").length;
      const enrollDiff = currentNew - prevNew;
      const enrollmentTrend: { value: string; direction: "up" | "down" | "neutral" } = {
        value: `${Math.abs(enrollDiff)}`,
        direction: enrollDiff > 0 ? "up" : enrollDiff < 0 ? "down" : "neutral",
      };

      const currentEvaded = records.filter(r => r.enrollment_date?.startsWith(currentMonth) && evadedStatuses.includes(r.status ?? "")).length;
      const prevEvaded = records.filter(r => r.enrollment_date?.startsWith(prevMonth) && evadedStatuses.includes(r.status ?? "")).length;
      const evasionDiff = currentEvaded - prevEvaded;
      const evasionTrend: { value: string; direction: "up" | "down" | "neutral" } = {
        value: `${Math.abs(evasionDiff)}`,
        direction: evasionDiff > 0 ? "down" : evasionDiff < 0 ? "up" : "neutral",
      };

      return { evasionRate, evaded, total, enrollmentTrend, evasionTrend };
    },
  });
}
