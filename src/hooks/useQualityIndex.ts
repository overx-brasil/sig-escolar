import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface QualityIndexResult {
  overall: number;
  dimensions: {
    label: string;
    weight: number;
    score: number;
    weighted: number;
    description: string;
  }[];
}

export function useQualityIndex(schoolId?: string | null, academicYear?: number) {
  return useQuery({
    queryKey: ["quality-index", schoolId ?? "all", academicYear],
    queryFn: async (): Promise<QualityIndexResult> => {
      // Get class IDs filtered by school and/or academic year
      let classIds: string[] | null = null;

      if (schoolId || academicYear) {
        let q = supabase.from("classes").select("id").eq("is_active", true);
        if (schoolId) q = q.eq("school_id", schoolId);
        if (academicYear) q = q.eq("academic_year", academicYear);
        const { data: classes } = await q;
        classIds = classes?.map((c) => c.id) ?? [];
      }

      const safeClassIds = classIds && classIds.length > 0 ? classIds : classIds !== null ? ["__none__"] : null;

      let attQuery = supabase.from("attendance").select("status, class_id");
      if (safeClassIds) attQuery = attQuery.in("class_id", safeClassIds);

      let enrollQuery = supabase.from("enrollments").select("status, class_id");
      if (safeClassIds) enrollQuery = enrollQuery.in("class_id", safeClassIds);
      if (academicYear && !safeClassIds) enrollQuery = enrollQuery.eq("academic_year", academicYear);

      let gradesQuery = supabase.from("grades").select("final_status, class_id");
      if (safeClassIds) gradesQuery = gradesQuery.in("class_id", safeClassIds);

      let studentsQuery = supabase.from("students").select("educacenso_id, cpf, guardian_name, address_street").eq("is_active", true);
      if (schoolId) studentsQuery = studentsQuery.eq("school_id", schoolId);

      const [attendanceRes, enrollmentsRes, gradesRes, studentsRes] = await Promise.all([
        attQuery, enrollQuery, gradesQuery, studentsQuery,
      ]);

      const attRecords = attendanceRes.data ?? [];
      const attTotal = attRecords.length;
      const attPresent = attRecords.filter((r) => r.status === "Presente").length;
      const frequencyScore = attTotal > 0 ? (attPresent / attTotal) * 100 : 0;

      const gradeRecords = gradesRes.data ?? [];
      const withFinalStatus = gradeRecords.filter((g) => g.final_status);
      const approved = withFinalStatus.filter((g) => g.final_status === "Aprovado").length;
      const approvalScore = withFinalStatus.length > 0 ? (approved / withFinalStatus.length) * 100 : 0;

      const enrollRecords = enrollmentsRes.data ?? [];
      const enrollTotal = enrollRecords.length;
      const evaded = enrollRecords.filter((r) =>
        ["Transferido", "Evadido", "Desistente"].includes(r.status ?? "")
      ).length;
      const evasionRate = enrollTotal > 0 ? (evaded / enrollTotal) * 100 : 0;
      const evasionInvertedScore = Math.max(0, 100 - evasionRate);

      let totalClassCount: number;
      if (classIds) {
        totalClassCount = classIds.length;
      } else {
        const { count } = await supabase
          .from("classes").select("*", { count: "exact", head: true }).eq("is_active", true);
        totalClassCount = count ?? 0;
      }
      const classesWithAtt = new Set(attRecords.map((r) => r.class_id));
      const diaryScore = totalClassCount > 0 ? (classesWithAtt.size / totalClassCount) * 100 : 0;

      const studentRecords = studentsRes.data ?? [];
      const studentTotal = studentRecords.length;
      const complete = studentRecords.filter((s) =>
        s.educacenso_id && s.cpf && s.guardian_name && s.address_street
      ).length;
      const educacensoScore = studentTotal > 0 ? (complete / studentTotal) * 100 : 0;

      const dimensions = [
        { label: "Frequência", weight: 0.30, score: frequencyScore, description: "Presença dos alunos" },
        { label: "Aprovação", weight: 0.25, score: approvalScore, description: "Taxa de aprovação" },
        { label: "Evasão (inv.)", weight: 0.20, score: evasionInvertedScore, description: "100% − taxa de evasão" },
        { label: "Diários", weight: 0.15, score: diaryScore, description: "Turmas com lançamentos" },
        { label: "Educacenso", weight: 0.10, score: educacensoScore, description: "Completude cadastral" },
      ].map((d) => ({ ...d, weighted: d.score * d.weight }));

      const overall = dimensions.reduce((sum, d) => sum + d.weighted, 0);

      return { overall, dimensions };
    },
  });
}
