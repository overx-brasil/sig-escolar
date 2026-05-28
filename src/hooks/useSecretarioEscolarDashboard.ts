import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

export function useSecretarioEscolarDashboard(schoolId: string | undefined) {
  const today = format(new Date(), "yyyy-MM-dd");

  const { data: pendingEnrollments, isLoading: loadingEnrollments } = useQuery({
    queryKey: ["sec-pending-enrollments", schoolId],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("pre_enrollments")
        .select("*", { count: "exact", head: true })
        .eq("desired_school_id", schoolId!)
        .eq("status", "Pendente");
      if (error) throw error;
      return count || 0;
    },
    enabled: !!schoolId,
  });

  const { data: transferCount, isLoading: loadingTransfers } = useQuery({
    queryKey: ["sec-transfers", schoolId],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("enrollments")
        .select("*, classes!inner(school_id)", { count: "exact", head: true })
        .eq("classes.school_id", schoolId!)
        .eq("status", "Transferido");
      if (error) throw error;
      return count || 0;
    },
    enabled: !!schoolId,
  });

  const { data: incompleteStudents, isLoading: loadingIncomplete } = useQuery({
    queryKey: ["sec-incomplete", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("students")
        .select("id, full_name, cpf, birth_date, guardian_name, guardian_phone")
        .eq("school_id", schoolId!);
      if (error) throw error;
      // Count students missing critical fields
      return (data || []).filter(
        (s) => !s.cpf || !s.birth_date || !s.guardian_name || !s.guardian_phone
      ).length;
    },
    enabled: !!schoolId,
  });

  const { data: attendanceProgress, isLoading: loadingAttendance } = useQuery({
    queryKey: ["sec-attendance-today", schoolId, today],
    queryFn: async () => {
      // Get total classes for the school
      const { data: classes, error: classError } = await supabase
        .from("classes")
        .select("id")
        .eq("school_id", schoolId!)
        .eq("is_active", true);
      if (classError) throw classError;

      if (!classes || classes.length === 0) return { done: 0, total: 0 };

      // Get distinct classes with attendance today
      const classIds = classes.map((c) => c.id);
      const { data: attended, error: attError } = await supabase
        .from("attendance")
        .select("class_id")
        .in("class_id", classIds)
        .eq("date", today);
      if (attError) throw attError;

      const uniqueClasses = new Set((attended || []).map((a) => a.class_id));
      return { done: uniqueClasses.size, total: classes.length };
    },
    enabled: !!schoolId,
  });

  const { data: upcomingEvents, isLoading: loadingEvents } = useQuery({
    queryKey: ["sec-upcoming-events", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("calendar_events")
        .select("*")
        .or(`school_id.eq.${schoolId},school_id.is.null`)
        .gte("event_date", today)
        .order("event_date")
        .limit(5);
      if (error) throw error;
      return data || [];
    },
    enabled: !!schoolId,
  });

  const isLoading = loadingEnrollments || loadingTransfers || loadingIncomplete || loadingAttendance || loadingEvents;

  return {
    pendingEnrollments: pendingEnrollments ?? 0,
    transferCount: transferCount ?? 0,
    incompleteStudents: incompleteStudents ?? 0,
    attendanceProgress: attendanceProgress ?? { done: 0, total: 0 },
    upcomingEvents: upcomingEvents ?? [],
    isLoading,
  };
}
