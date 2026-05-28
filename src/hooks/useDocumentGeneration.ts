import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSchoolSelector } from "@/hooks/useSchoolSelector";
import { toast } from "sonner";
import { logAudit } from "@/lib/auditLog";
import {
  generateDeclaracaoMatricula, generateDeclaracaoFrequencia,
  generateHistoricoEscolar, generateBoletim, generateTransferencia,
  generateFichaIndividual, generateAtestadoVaga, generateDeclaracaoConclusao,
  generateAtaResultadoFinal,
} from "@/lib/pdfTemplates";

export interface DocTypeOption {
  value: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  desc: string;
}

interface AttendanceStats {
  total: number;
  present: number;
  absent: number;
  pct: number;
}

function computeAttendanceStats(data: { status: string }[] | null): AttendanceStats {
  const total = data?.length || 0;
  const present = data?.filter(a => a.status === "Presente" || a.status === "Falta Justificada").length || 0;
  return { total, present, absent: total - present, pct: total > 0 ? Math.round((present / total) * 100) : 0 };
}

export function useDocumentGeneration(docTypes: DocTypeOption[]) {
  const { profile, school } = useAuth();
  const queryClient = useQueryClient();
  const { isMaster, schools, selectedSchoolId, setSelectedSchoolId, effectiveSchoolId } = useSchoolSelector();

  const [search, setSearch] = useState("");
  const [docType, setDocType] = useState("declaracao_matricula");
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);

  const { data: selectedSchoolData } = useQuery({
    queryKey: ["doc-school-data", effectiveSchoolId],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("*").eq("id", effectiveSchoolId!).single();
      if (error) throw error;
      return data;
    },
    enabled: !!effectiveSchoolId && !school,
  });
  const currentSchool = school || selectedSchoolData;

  const { data: students = [] } = useQuery({
    queryKey: ["doc-students", effectiveSchoolId, isMaster],
    queryFn: async () => {
      let query = supabase.from("students")
        .select("id, full_name, birth_date, cpf, enrollment_number, guardian_name, guardian_phone")
        .eq("is_active", true).order("full_name");
      if (!isMaster) query = query.eq("school_id", effectiveSchoolId!);
      else if (effectiveSchoolId) query = query.eq("school_id", effectiveSchoolId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!effectiveSchoolId || isMaster,
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: ["doc-enrollments", selectedStudent?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("enrollments")
        .select("*, classes(name, grade, shift, education_level)")
        .eq("student_id", selectedStudent.id)
        .order("academic_year", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!selectedStudent,
  });

  const needsGrades = ["boletim", "historico_escolar", "ficha_individual", "ata_resultado"].includes(docType);
  const { data: grades = [] } = useQuery({
    queryKey: ["doc-grades", selectedStudent?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("grades").select("*, subjects(name)").eq("student_id", selectedStudent.id);
      if (error) throw error;
      return data;
    },
    enabled: !!selectedStudent && needsGrades,
  });

  const needsAttendance = ["declaracao_frequencia", "ficha_individual"].includes(docType);
  const { data: attendanceStats } = useQuery({
    queryKey: ["doc-attendance-stats", selectedStudent?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("attendance").select("status").eq("student_id", selectedStudent.id);
      if (error) throw error;
      return computeAttendanceStats(data);
    },
    enabled: !!selectedStudent && needsAttendance,
  });

  const { data: generationLog = [] } = useQuery({
    queryKey: ["doc-generation-log", effectiveSchoolId],
    queryFn: async () => {
      let query = supabase.from("document_generation_log")
        .select("*").order("generated_at", { ascending: false }).limit(100);
      if (effectiveSchoolId) query = query.eq("school_id", effectiveSchoolId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const { data: templates = [] } = useQuery({
    queryKey: ["doc-templates", effectiveSchoolId],
    queryFn: async () => {
      const { data, error } = await supabase.from("document_templates").select("*").order("document_type");
      if (error) throw error;
      return data;
    },
  });

  const filteredStudents = useMemo(() =>
    students.filter((s: any) =>
      s.full_name.toLowerCase().includes(search.toLowerCase()) ||
      (s.cpf || "").includes(search) ||
      (s.enrollment_number || "").includes(search)
    ), [students, search]);

  const logGeneration = async (studentData: any, docTypeVal: string, securityData?: { verificationCode: string; hash: string }, batchId?: string) => {
    const docLabel = docTypes.find(d => d.value === docTypeVal)?.label || docTypeVal;
    try {
      await supabase.from("document_generation_log").insert({
        user_id: profile?.id, user_name: profile?.full_name || profile?.email,
        student_id: studentData.id, student_name: studentData.full_name,
        school_id: effectiveSchoolId || null, document_type: docTypeVal, document_label: docLabel,
        batch_id: batchId || null, verification_code: securityData?.verificationCode || null,
        integrity_hash: securityData?.hash || null, signer_name: currentSchool?.principal_name || null,
        signer_role: "Diretor(a) / Secretario(a) Escolar",
      });
    } catch { /* silent */ }
  };

  const runGeneration = async (studentData: any, enrollmentData: any, gradesData: any[], attStats: any, docTypeVal: string) => {
    let result: { verificationCode: string; hash: string } | undefined;
    switch (docTypeVal) {
      case "declaracao_matricula": result = await generateDeclaracaoMatricula(currentSchool, studentData, enrollmentData); break;
      case "declaracao_frequencia": result = await generateDeclaracaoFrequencia(currentSchool, studentData, enrollmentData, attStats || undefined); break;
      case "historico_escolar": result = await generateHistoricoEscolar(currentSchool, studentData, enrollmentData, gradesData, [enrollmentData]); break;
      case "boletim": result = await generateBoletim(currentSchool, studentData, enrollmentData, gradesData); break;
      case "transferencia": result = await generateTransferencia(currentSchool, studentData, enrollmentData); break;
      case "ficha_individual": result = await generateFichaIndividual(currentSchool, studentData, enrollmentData, gradesData, attStats || undefined); break;
      case "atestado_vaga": result = await generateAtestadoVaga(currentSchool, studentData, enrollmentData); break;
      case "declaracao_conclusao": result = await generateDeclaracaoConclusao(currentSchool, studentData, enrollmentData); break;
      case "ata_resultado": result = await generateAtaResultadoFinal(currentSchool, studentData, enrollmentData, gradesData); break;
    }
    return result;
  };

  const generateDocument = async () => {
    if (!selectedStudent) { toast.error("Selecione um aluno primeiro"); return; }
    setGenerating(true);
    try {
      const securityData = await runGeneration(selectedStudent, enrollments[0], grades, attendanceStats, docType);
      await logGeneration(selectedStudent, docType, securityData);
      logAudit({ table_name: "document_generation_log", action: "INSERT", record_id: selectedStudent.id, module: "documentos" });
      toast.success(`${docTypes.find(d => d.value === docType)?.label} gerada com sucesso! 📄`);
      queryClient.invalidateQueries({ queryKey: ["doc-generation-log"] });
    } catch (e: any) {
      toast.error("Erro ao gerar documento: " + e.message);
    } finally {
      setGenerating(false);
    }
  };

  const generateBatch = async () => {
    if (selectedStudents.length === 0) { toast.error("Selecione pelo menos um aluno"); return; }
    setGenerating(true);
    const batchId = crypto.randomUUID();
    let success = 0, errors = 0;
    for (const studentId of selectedStudents) {
      const studentData = students.find((s: any) => s.id === studentId);
      if (!studentData) { errors++; continue; }
      try {
        const { data: enr } = await supabase.from("enrollments").select("*, classes(name, grade, shift, education_level)").eq("student_id", studentId).order("academic_year", { ascending: false }).limit(1);
        const enrollment = enr?.[0];
        let gradesData: any[] = [];
        if (["boletim", "historico_escolar", "ficha_individual", "ata_resultado"].includes(docType)) {
          const { data: g } = await supabase.from("grades").select("*, subjects(name)").eq("student_id", studentId);
          gradesData = g || [];
        }
        let attStats = null;
        if (["declaracao_frequencia", "ficha_individual"].includes(docType)) {
          const { data: att } = await supabase.from("attendance").select("status").eq("student_id", studentId);
          attStats = computeAttendanceStats(att);
        }
        const securityData = await runGeneration(studentData, enrollment, gradesData, attStats, docType);
        await logGeneration(studentData, docType, securityData, batchId);
        success++;
        await new Promise(r => setTimeout(r, 300));
      } catch { errors++; }
    }
    queryClient.invalidateQueries({ queryKey: ["doc-generation-log"] });
    toast.success(`Lote concluído: ${success} gerados, ${errors} erros`);
    setSelectedStudents([]);
    setGenerating(false);
  };

  const saveTemplate = useMutation({
    mutationFn: async (template: any) => {
      const { error } = await supabase.from("document_templates").upsert(template);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Modelo salvo com sucesso!"); queryClient.invalidateQueries({ queryKey: ["doc-templates"] }); },
    onError: (e: any) => toast.error("Erro: " + e.message),
  });

  const toggleBatchStudent = (id: string) => {
    setSelectedStudents(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);
  };

  const selectAllFiltered = () => {
    const ids = filteredStudents.map((s: any) => s.id);
    setSelectedStudents(prev => {
      const allSelected = ids.every(id => prev.includes(id));
      return allSelected ? prev.filter(id => !ids.includes(id)) : [...new Set([...prev, ...ids])];
    });
  };

  return {
    isMaster, schools, selectedSchoolId, setSelectedSchoolId,
    search, setSearch, docType, setDocType,
    selectedStudent, setSelectedStudent,
    selectedStudents, setSelectedStudents,
    generating, filteredStudents,
    enrollments, grades, attendanceStats, needsAttendance,
    generationLog, templates,
    generateDocument, generateBatch,
    saveTemplate, toggleBatchStudent, selectAllFiltered,
  };
}
