import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { QualityIndexResult } from "./useQualityIndex";

interface SchoolIndex {
  schoolId: string;
  schoolName: string;
  overall: number;
  dimensions: QualityIndexResult["dimensions"];
}

export function useSchoolsQualityComparison(academicYear?: number) {
  return useQuery({
    queryKey: ["quality-index-comparison", academicYear],
    queryFn: async (): Promise<SchoolIndex[]> => {
      const { data: schools } = await supabase
        .from("schools").select("id, name").eq("is_active", true).order("name");
      if (!schools?.length) return [];

      let classesQuery = supabase.from("classes").select("id, school_id").eq("is_active", true);
      if (academicYear) classesQuery = classesQuery.eq("academic_year", academicYear);

      const [
        { data: allClasses },
        { data: allAttendance },
        { data: allEnrollments },
        { data: allGrades },
        { data: allStudents },
      ] = await Promise.all([
        classesQuery,
        supabase.from("attendance").select("status, class_id"),
        academicYear
          ? supabase.from("enrollments").select("status, class_id").eq("academic_year", academicYear)
          : supabase.from("enrollments").select("status, class_id"),
        supabase.from("grades").select("final_status, class_id"),
        supabase.from("students").select("school_id, educacenso_id, cpf, guardian_name, address_street").eq("is_active", true),
      ]);

      const classesList = allClasses ?? [];
      const attendanceList = allAttendance ?? [];
      const enrollmentsList = allEnrollments ?? [];
      const gradesList = allGrades ?? [];
      const studentsList = allStudents ?? [];

      const schoolClassIds: Record<string, Set<string>> = {};
      schools.forEach(s => { schoolClassIds[s.id] = new Set(); });
      classesList.forEach(c => { schoolClassIds[c.school_id]?.add(c.id); });

      // Filter attendance/grades by valid class IDs (from the year)
      const allValidClassIds = new Set(classesList.map(c => c.id));

      return schools.map(school => {
        const myClassIds = schoolClassIds[school.id] ?? new Set();

        const myAtt = attendanceList.filter(a => myClassIds.has(a.class_id) && allValidClassIds.has(a.class_id));
        const attTotal = myAtt.length;
        const attPresent = myAtt.filter(a => a.status === "Presente").length;
        const frequencyScore = attTotal > 0 ? (attPresent / attTotal) * 100 : 0;

        const myGrades = gradesList.filter(g => myClassIds.has(g.class_id) && allValidClassIds.has(g.class_id));
        const withFinal = myGrades.filter(g => g.final_status);
        const approved = withFinal.filter(g => g.final_status === "Aprovado").length;
        const approvalScore = withFinal.length > 0 ? (approved / withFinal.length) * 100 : 0;

        const myEnroll = enrollmentsList.filter(e => myClassIds.has(e.class_id));
        const enrollTotal = myEnroll.length;
        const evaded = myEnroll.filter(e => ["Transferido", "Evadido", "Desistente"].includes(e.status ?? "")).length;
        const evasionInverted = enrollTotal > 0 ? Math.max(0, 100 - (evaded / enrollTotal) * 100) : 0;

        const classesWithAtt = new Set(myAtt.map(a => a.class_id));
        const diaryScore = myClassIds.size > 0 ? (classesWithAtt.size / myClassIds.size) * 100 : 0;

        const myStudents = studentsList.filter(s => s.school_id === school.id);
        const complete = myStudents.filter(s => s.educacenso_id && s.cpf && s.guardian_name && s.address_street).length;
        const educacensoScore = myStudents.length > 0 ? (complete / myStudents.length) * 100 : 0;

        const dimensions = [
          { label: "Frequência", weight: 0.30, score: frequencyScore, description: "Presença dos alunos" },
          { label: "Aprovação", weight: 0.25, score: approvalScore, description: "Taxa de aprovação" },
          { label: "Evasão (inv.)", weight: 0.20, score: evasionInverted, description: "100% − taxa de evasão" },
          { label: "Diários", weight: 0.15, score: diaryScore, description: "Turmas com lançamentos" },
          { label: "Educacenso", weight: 0.10, score: educacensoScore, description: "Completude cadastral" },
        ].map(d => ({ ...d, weighted: d.score * d.weight }));

        const overall = dimensions.reduce((sum, d) => sum + d.weighted, 0);

        return { schoolId: school.id, schoolName: school.name, overall, dimensions };
      });
    },
  });
}
