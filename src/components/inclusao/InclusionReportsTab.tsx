import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Download, MapPin, User, Scale, GraduationCap, Users, DollarSign, FileBarChart } from "lucide-react";
import { Label } from "@/components/ui/label";
import { exportToCsv } from "@/lib/exportCsv";
import {
  buildReport, finalizeReport, addTable, addSection, addText, checkPageBreak,
  drawPieChart, drawProgressBars, addSummaryCards, drawStackedBarChart } from "@/lib/pdfReportGenerator";
import { generateStudentInclusionReport, generateInclusionMapReport } from "@/lib/pdfInclusionReports";

const InclusionReportsTab = () => {
  const [selectedStudent, setSelectedStudent] = useState("");

  const { data: students = [] } = useQuery({
    queryKey: ["reports-students-pcd"],
    queryFn: async () => {
      const { data, error } = await supabase.from("students").select("id, full_name, school_id, disability_type, schools(name)").eq("has_disability", true).order("full_name");
      if (error) throw error;
      return data || [];
    },
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ["reports-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("student_inclusion_profiles").select("*");
      if (error) throw error;
      return data || [];
    },
  });

  const { data: peis = [] } = useQuery({
    queryKey: ["reports-peis"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pei_plans").select("*, students(full_name), schools(name)").eq("academic_year", 2026);
      if (error) throw error;
      return data || [];
    },
  });

  const { data: goals = [] } = useQuery({
    queryKey: ["reports-goals"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pei_goals").select("*");
      if (error) throw error;
      return data || [];
    },
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ["reports-aee"],
    queryFn: async () => {
      const { data, error } = await supabase.from("aee_sessions").select("*, students(full_name)").order("session_date", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const { data: aiReports = [] } = useQuery({
    queryKey: ["reports-ai-generated"],
    queryFn: async () => {
      const { data, error } = await supabase.from("ai_generated_reports").select("*").in("status", ["aprovado", "editado"]);
      if (error) throw error;
      return data || [];
    },
  });

  const profileMap = new Map(profiles.map((p: any) => [p.student_id, p]));
  const peiMap = new Map<string, any[]>();
  peis.forEach((p: any) => { const arr = peiMap.get(p.student_id) || []; arr.push(p); peiMap.set(p.student_id, arr); });

  // ========== REPORT 1: Individual PcD with radar + line charts (ENHANCED) ==========
  const handleRelatorioIndividualCompleto = async () => {
    if (!selectedStudent) { toast.error("Selecione um aluno"); return; }
    const student = students.find((s: any) => s.id === selectedStudent) as any;
    const inc = profileMap.get(selectedStudent);
    const studentPeis = peiMap.get(selectedStudent) || [];
    const peiIds = studentPeis.map((p: any) => p.id);
    const studentGoals = goals.filter((g: any) => peiIds.includes(g.pei_id));
    const studentSessions = sessions.filter((s: any) => s.student_id === selectedStudent);

    const [attRes, gradesRes] = await Promise.all([
      supabase.from("attendance").select("date, status").eq("student_id", selectedStudent),
      supabase.from("grades").select("*, subjects(name)").eq("student_id", selectedStudent),
    ]);

    const aiReport = aiReports.find((r: any) => r.student_id === selectedStudent);

    generateStudentInclusionReport({
      student,
      profile: inc,
      peiGoals: studentGoals,
      aeeSessions: studentSessions,
      grades: gradesRes.data || [],
      attendance: attRes.data || [],
      aiReport: aiReport?.human_edited_text || aiReport?.ai_draft,
    });

    toast.success("Relatório completo com radar e linha gerado");
  };

  // ========== REPORT 1b: Individual PcD (basic) ==========
  const handleRelatorioIndividual = () => {
    if (!selectedStudent) { toast.error("Selecione um aluno"); return; }
    const student = students.find((s: any) => s.id === selectedStudent) as any;
    const inc = profileMap.get(selectedStudent);
    const studentPeis = peiMap.get(selectedStudent) || [];
    const peiIds = studentPeis.map((p: any) => p.id);
    const studentGoals = goals.filter((g: any) => peiIds.includes(g.pei_id));
    const studentSessions = sessions.filter((s: any) => s.student_id === selectedStudent);
    const present = studentSessions.filter((s: any) => s.attendance_status === "Presente").length;
    const absent = studentSessions.length - present;

    const config = {
      title: `Relatório Individual — ${student?.full_name}`,
      subtitle: `Escola: ${student?.schools?.name || "—"} | Diagnóstico: ${inc?.primary_diagnosis || student?.disability_type || "—"}`,
      filename: `relatorio-individual-${student?.full_name?.replace(/\s+/g, "-").toLowerCase()}.pdf`,
    };
    const { doc, y: startY, margin } = buildReport(config);
    let y = startY;

    y = addSummaryCards(doc, [
      { label: "PEIs", value: studentPeis.length },
      { label: "Metas", value: studentGoals.length },
      { label: "Alcançadas", value: studentGoals.filter((g: any) => g.progress_status === "alcançada").length },
      { label: "Sessões AEE", value: studentSessions.length },
    ], margin, y, doc.internal.pageSize.getWidth() - margin * 2);

    y = addSection(doc, "PERFIL INCLUSIVO", y, margin);
    y = addTable(doc, y, ["Campo", "Valor"], [
      ["Nome", student?.full_name || ""],
      ["Escola", student?.schools?.name || ""],
      ["Diagnóstico", inc?.primary_diagnosis || student?.disability_type || ""],
      ["CID", inc?.diagnosis_cid || "—"],
      ["Nível TEA", inc?.tea_support_level || "N/A"],
      ["Comunicação", inc?.communication_level || "—"],
      ["Mobilidade", inc?.mobility_level || "—"],
      ["Mediador", inc?.needs_mediator ? (inc.mediator_name || "Sim") : "Não"],
    ], margin);

    if (studentGoals.length > 0) {
      y = checkPageBreak(doc, y, 50, config);
      y = addSection(doc, "METAS DO PEI", y, margin);
      y = drawProgressBars(doc, studentGoals.map((g: any) => ({
        label: g.goal_description?.substring(0, 25) || "Meta",
        value: g.progress_pct || 0,
        max: 100,
        status: g.progress_status,
      })), margin, y, doc.internal.pageSize.getWidth() - margin * 2, undefined);
    }

    if (studentSessions.length > 0) {
      y = checkPageBreak(doc, y, 60, config);
      y = addSection(doc, "SESSÕES AEE", y, margin);
      drawPieChart(doc, [
        { label: "Presentes", value: present, color: "#1DB954" },
        { label: "Ausentes", value: absent, color: "#E74C3C" },
      ], margin + 30, y + 18, 15, "Frequência AEE");

      const sessionRows = studentSessions.slice(0, 10).map((s: any) => [
        s.session_date, s.session_type || "Atendimento", s.attendance_status || "—", s.aee_teacher_name || "—",
      ]);
      y = addTable(doc, y + 50, ["Data", "Tipo", "Presença", "Professor"], sessionRows, margin);
    }

    finalizeReport(doc, config.filename);
    toast.success("Relatório individual gerado");
  };

  // ========== REPORT 2: Network Inclusion Map (ENHANCED with FUNDEB) ==========
  const handleMapaRedeCompleto = () => {
    const peiSet = new Set(peis.filter((p: any) => p.status === "ativo" || p.status === "Ativo").map((p: any) => p.student_id));
    const aeeSet = new Set(sessions.map((s: any) => s.student_id));

    generateInclusionMapReport({
      students,
      profiles: profileMap,
      peiStudentIds: peiSet,
      aeeStudentIds: aeeSet,
      goalsAchieved: goals.filter((g: any) => g.progress_status === "alcançada").length,
      goalsTotal: goals.length,
    });

    toast.success("Mapa de inclusão com estimativa FUNDEB gerado");
  };

  // ========== REPORT 2b: Network Inclusion Map (basic) ==========
  const handleMapaRede = () => {
    const peiSet = new Set(peis.filter((p: any) => p.status === "ativo" || p.status === "Ativo").map((p: any) => p.student_id));
    const aeeSet = new Set(sessions.map((s: any) => s.student_id));

    const schoolMap = new Map<string, { name: string; total: number; withPei: number; withAee: number }>();
    students.forEach((s: any) => {
      const schoolName = s.schools?.name || "Sem escola";
      const entry = schoolMap.get(schoolName) || { name: schoolName, total: 0, withPei: 0, withAee: 0 };
      entry.total++;
      if (peiSet.has(s.id)) entry.withPei++;
      if (aeeSet.has(s.id)) entry.withAee++;
      schoolMap.set(schoolName, entry);
    });
    const schoolData = Array.from(schoolMap.values()).sort((a, b) => b.total - a.total);

    const typeMap = new Map<string, number>();
    students.forEach((s: any) => {
      const inc = profileMap.get(s.id);
      const type = inc?.primary_diagnosis || s.disability_type || "Não informado";
      typeMap.set(type, (typeMap.get(type) || 0) + 1);
    });
    const typeData = Array.from(typeMap.entries()).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);

    const config = {
      title: "Mapa de Inclusão da Rede",
      subtitle: `${students.length} alunos PcD/TEA — ${new Date().toLocaleDateString("pt-BR")}`,
      filename: "mapa-inclusao-rede.pdf",
      orientation: "landscape" as const,
    };
    const { doc, y: startY, margin } = buildReport(config);
    let y = startY;

    y = addSummaryCards(doc, [
      { label: "Total PcD", value: students.length },
      { label: "Com PEI", value: peiSet.size },
      { label: "Sem PEI", value: students.length - peiSet.size, highlight: students.length - peiSet.size > 0 },
      { label: "Com AEE", value: aeeSet.size },
      { label: "Metas alcançadas", value: goals.filter((g: any) => g.progress_status === "alcançada").length },
    ], margin, y, doc.internal.pageSize.getWidth() - margin * 2);

    const pieX = margin + 35;
    const endPieY = drawPieChart(doc, typeData.slice(0, 6).map((d) => ({
      label: d.label.substring(0, 18), value: d.value,
    })), pieX, y + 22, 18, "Distribuição por Tipo");

    drawStackedBarChart(doc, schoolData.slice(0, 8).map(s => ({
      label: s.name,
      values: [s.withPei, s.total - s.withPei],
    })), ["Com PEI", "Sem PEI"], margin + 90, y, doc.internal.pageSize.getWidth() - margin - 90 - margin, "Cobertura PEI por Escola");

    y = Math.max(endPieY, y + 70);

    y = checkPageBreak(doc, y, 30, config);
    y = addTable(doc, y, ["Escola", "Total PcD", "Com PEI", "Com AEE", "Cobertura PEI"],
      schoolData.map(s => [s.name, s.total, s.withPei, s.withAee, s.total > 0 ? `${Math.round((s.withPei / s.total) * 100)}%` : "—"]),
      margin);

    finalizeReport(doc, config.filename);
    toast.success("Mapa de inclusão com gráficos gerado");
  };

  // ========== REPORT 3: Legal Compliance ==========
  const handleConformidade = () => {
    const peiSet = new Set(peis.filter((p: any) => p.status === "ativo" || p.status === "Ativo").map((p: any) => p.student_id));
    const conformes = students.filter((s: any) => peiSet.has(s.id)).length;
    const descumprimento = students.length - conformes;

    const config = {
      title: "Conformidade Legal — Educação Inclusiva",
      subtitle: "Lei 13.146/2015 | Lei 12.764/2012 | Decreto 12.773/2025",
      filename: "conformidade-inclusao.pdf",
      orientation: "landscape" as const,
    };
    const { doc, y: startY, margin } = buildReport(config);
    let y = startY;

    // Summary
    y = addSummaryCards(doc, [
      { label: "Total PcD", value: students.length },
      { label: "Conformes", value: conformes },
      { label: "Em descumprimento", value: descumprimento, highlight: descumprimento > 0 },
    ], margin, y, 160);

    // Compliance pie
    drawPieChart(doc, [
      { label: "Conforme", value: conformes, color: "#1DB954" },
      { label: "Descumprimento", value: descumprimento, color: "#E74C3C" },
    ], doc.internal.pageSize.getWidth() - margin - 35, startY + 20, 16, "Situação Legal");

    // Checklist
    y = addSection(doc, "REQUISITOS LEGAIS", y, margin);
    const hasMediators = profiles.filter((p: any) => p.needs_mediator && !p.mediator_name).length === 0;
    y = addTable(doc, y, ["Legislação", "Requisito", "Status"],
      [
        ["Lei 13.146/2015", "PEI para todos os alunos PcD", descumprimento === 0 ? "CONFORME" : "DESCUMPRIMENTO"],
        ["Lei 12.764/2012", "Mediador para alunos TEA (quando necessário)", hasMediators ? "CONFORME" : "ATENÇÃO"],
        ["Decreto 12.773/2025", "PEI em até 30 dias após matrícula", descumprimento === 0 ? "CONFORME" : "DESCUMPRIMENTO"],
        ["Lei 14.254/2021", "Acompanhamento TDAH/Dislexia", "VERIFICAR"],
      ], margin);

    // Noncompliant students list
    const noncompliant = students.filter((s: any) => !peiSet.has(s.id));
    if (noncompliant.length > 0) {
      y = checkPageBreak(doc, y, 20, config);
      y = addSection(doc, "ALUNOS EM DESCUMPRIMENTO (SEM PEI ATIVO)", y, margin);
      y = addTable(doc, y, ["Nome", "Escola", "Diagnóstico", "Situação"],
        noncompliant.map((s: any) => {
          const inc = profileMap.get(s.id);
          return [s.full_name, s.schools?.name || "", inc?.primary_diagnosis || s.disability_type || "", "SEM PEI"];
        }), margin);
    }

    finalizeReport(doc, config.filename);
    toast.success("Relatório de conformidade legal gerado");
  };

  // ========== REPORT 3b: Legal Compliance CSV ==========
  const handleConformidadeCsv = () => {
    const peiSet = new Set(peis.filter((p: any) => p.status === "ativo" || p.status === "Ativo").map((p: any) => p.student_id));
    exportToCsv("conformidade-legal-inclusao.csv",
      ["Nome", "Escola", "Diagnóstico", "PEI Ativo", "Situação"],
      students.map((s: any) => {
        const inc = profileMap.get(s.id);
        const hasPei = peiSet.has(s.id);
        return [s.full_name, s.schools?.name || "", inc?.primary_diagnosis || s.disability_type || "", hasPei ? "SIM" : "NÃO", hasPei ? "Conforme" : "Em Descumprimento"];
      })
    );
    toast.success("CSV de conformidade legal gerado");
  };

  // ========== REPORT 4: Educacenso CSV ==========
  const handleEducacenso = () => {
    const aeeSet = new Set(sessions.map((s: any) => s.student_id));
    exportToCsv("educacenso-inclusao.csv",
      ["Nome", "Escola", "Tipo Deficiência", "TEA", "Nível TEA", "Mediador", "AEE", "Recurso SRM"],
      students.map((s: any) => {
        const inc = profileMap.get(s.id);
        const cats = (inc?.disability_categories || []) as string[];
        return [
          s.full_name, s.schools?.name || "",
          cats.join("|") || s.disability_type || "",
          cats.includes("TEA") ? "Sim" : "Não",
          inc?.tea_support_level || "",
          inc?.needs_mediator ? "Sim" : "Não",
          aeeSet.has(s.id) ? "Sim" : "Não",
          "Sala de Recursos Multifuncionais"
        ];
      })
    );
    toast.success("CSV para Educacenso gerado");
  };

  // ========== REPORT 5: Parents report ==========
  const handleRelatorioPais = () => {
    if (!selectedStudent) { toast.error("Selecione um aluno"); return; }
    const student = students.find((s: any) => s.id === selectedStudent) as any;
    const studentPeis = peiMap.get(selectedStudent) || [];
    const peiIds = studentPeis.map((p: any) => p.id);
    const studentGoals = goals.filter((g: any) => peiIds.includes(g.pei_id));
    const studentSessions = sessions.filter((s: any) => s.student_id === selectedStudent);
    const present = studentSessions.filter((s: any) => s.attendance_status === "Presente").length;

    const config = {
      title: `Acompanhamento Escolar`,
      subtitle: `${student?.full_name} — Relatório para a Família`,
      filename: `relatorio-pais-${student?.full_name?.replace(/\s+/g, "-").toLowerCase()}.pdf`,
    };
    const { doc, y: startY, margin } = buildReport(config);
    let y = startY;

    // Friendly greeting
    y = addText(doc, `Prezada família, este relatório apresenta o acompanhamento pedagógico do(a) aluno(a) ${student?.full_name}, com informações sobre as metas educacionais e o atendimento especializado.`, y, margin, 11);

    // Goals progress
    if (studentGoals.length > 0) {
      y = addSection(doc, "Metas do Plano Educacional", y, margin);
      y = drawProgressBars(doc, studentGoals.map((g: any) => ({
        label: g.goal_description?.substring(0, 30) || "Meta",
        value: g.progress_pct || 0,
        max: 100,
      })), margin, y, doc.internal.pageSize.getWidth() - margin * 2);
    }

    // AEE summary
    y = addSection(doc, "Atendimento Especializado (AEE)", y, margin);
    const freqPct = studentSessions.length > 0 ? Math.round((present / studentSessions.length) * 100) : 0;
    y = addText(doc, `No período, foram realizadas ${studentSessions.length} sessões de AEE, com ${freqPct}% de presença.`, y, margin, 11);

    // Summary
    y = addSummaryCards(doc, [
      { label: "Metas", value: studentGoals.length },
      { label: "Alcançadas", value: studentGoals.filter((g: any) => g.progress_status === "alcançada").length },
      { label: "Sessões AEE", value: studentSessions.length },
      { label: "Presença", value: `${freqPct}%` },
    ], margin, y, doc.internal.pageSize.getWidth() - margin * 2);

    y = addText(doc, "Em caso de dúvidas, entre em contato com a coordenação pedagógica da escola.", y, margin, 10);

    finalizeReport(doc, config.filename);
    toast.success("Relatório para pais gerado");
  };

  // ========== REPORT 6: FUNDEB Optimization ==========
  const handleFundeb = () => {
    const peiSet = new Set(peis.filter((p: any) => p.status === "ativo" || p.status === "Ativo").map((p: any) => p.student_id));
    const aeeSet = new Set(sessions.map((s: any) => s.student_id));

    // Group by school for FUNDEB calculation
    const schoolMap = new Map<string, { name: string; total: number; withPei: number; withAee: number; withDoc: number }>();
    students.forEach((s: any) => {
      const schoolName = s.schools?.name || "Sem escola";
      const entry = schoolMap.get(schoolName) || { name: schoolName, total: 0, withPei: 0, withAee: 0, withDoc: 0 };
      entry.total++;
      if (peiSet.has(s.id)) entry.withPei++;
      if (aeeSet.has(s.id)) entry.withAee++;
      const inc = profileMap.get(s.id);
      if (inc?.diagnosis_cid) entry.withDoc++;
      schoolMap.set(schoolName, entry);
    });
    const schoolData = Array.from(schoolMap.values());

    const VALOR_BASE = 5300; // Valor base FUNDEB por aluno (exemplo)
    const FATOR_ED_ESPECIAL = 1.2;
    const FATOR_DUPLA_MATRICULA = 1.0;

    let totalBase = 0;
    let totalOtimizado = 0;

    const rows = schoolData.map(s => {
      const base = s.total * VALOR_BASE;
      const otimizado = s.total * VALOR_BASE * FATOR_ED_ESPECIAL + s.withAee * VALOR_BASE * FATOR_DUPLA_MATRICULA;
      totalBase += base;
      totalOtimizado += otimizado;
      return [s.name, s.total, FATOR_ED_ESPECIAL.toFixed(1), s.withAee, `R$ ${base.toLocaleString("pt-BR")}`, `R$ ${otimizado.toLocaleString("pt-BR")}`];
    });

    const ganho = totalOtimizado - totalBase;

    const config = {
      title: "Relatório FUNDEB — Otimização Ed. Especial",
      subtitle: `${students.length} alunos PcD/TEA na rede — Projeção de valores`,
      filename: "fundeb-otimizacao.pdf",
      orientation: "landscape" as const,
    };
    const { doc, y: startY, margin } = buildReport(config);
    let y = startY;

    // Highlight card
    y = addSummaryCards(doc, [
      { label: "Valor Base", value: `R$ ${totalBase.toLocaleString("pt-BR")}` },
      { label: "Valor Otimizado", value: `R$ ${totalOtimizado.toLocaleString("pt-BR")}` },
      { label: "GANHO POTENCIAL", value: `+R$ ${ganho.toLocaleString("pt-BR")}`, highlight: false },
      { label: "Sem laudo", value: students.length - profiles.filter((p: any) => p.diagnosis_cid).length, highlight: true },
    ], margin, y, doc.internal.pageSize.getWidth() - margin * 2);

    // Bar chart — base vs optimized
    const barData = schoolData.slice(0, 8).map(s => ({
      label: s.name,
      values: [
        s.total * VALOR_BASE,
        s.total * VALOR_BASE * FATOR_ED_ESPECIAL + s.withAee * VALOR_BASE * FATOR_DUPLA_MATRICULA - s.total * VALOR_BASE,
      ],
    }));
    y = drawStackedBarChart(doc, barData, ["Valor Base", "Ganho Adicional"], margin, y, doc.internal.pageSize.getWidth() - margin * 2, "Valor Base vs Otimizado por Escola");

    // Table
    y = checkPageBreak(doc, y, 30, config);
    y = addTable(doc, y, ["Escola", "Alunos EdEsp", "Fator", "Dupla Matr.", "Valor Base", "Valor Otimizado"], rows, margin);

    // Action items
    y = checkPageBreak(doc, y, 30, config);
    y = addSection(doc, "AÇÕES PARA OTIMIZAÇÃO", y, margin);
    const semLaudo = students.length - profiles.filter((p: any) => p.diagnosis_cid).length;
    const semPei = students.length - peiSet.size;
    const semAee = students.length - aeeSet.size;
    y = addText(doc, `1. ${semLaudo} alunos PcD sem laudo (CID) registrado no sistema`, y, margin, 9);
    y = addText(doc, `2. ${semPei} alunos PcD sem PEI ativo — necessário para comprovação FUNDEB`, y, margin, 9);
    y = addText(doc, `3. ${semAee} alunos PcD sem registro de AEE — dupla matrícula requer comprovação`, y, margin, 9);

    finalizeReport(doc, config.filename);
    toast.success("Relatório FUNDEB gerado");
  };

  const reports = [
    { id: "individual-completo", icon: FileBarChart, title: "Relatório Completo PcD", desc: "Radar PEI + linha frequência + notas + parecer IA", action: handleRelatorioIndividualCompleto, needsStudent: true, format: "PDF" },
    { id: "individual-simples", icon: User, title: "Relatório Individual", desc: "Perfil + PEI com barras de progresso + AEE (pizza) + tabelas", action: handleRelatorioIndividual, needsStudent: true, format: "PDF" },
    { id: "mapa-completo", icon: MapPin, title: "Mapa Inclusão + FUNDEB", desc: "Pizza deficiências + barras PEI + estimativa FUNDEB dupla matrícula", action: handleMapaRedeCompleto, needsStudent: false, format: "PDF" },
    { id: "mapa-simples", icon: MapPin, title: "Mapa de Inclusão da Rede", desc: "Pizza deficiências + barras empilhadas PEI + tabela por escola", action: handleMapaRede, needsStudent: false, format: "PDF" },
    { id: "legal", icon: Scale, title: "Conformidade Legal", desc: "Checklist leis + lista PcD sem PEI + gráfico conformidade", action: handleConformidade, needsStudent: false, format: "PDF" },
    { id: "legal-csv", icon: Scale, title: "Conformidade Legal (CSV)", desc: "Nome, Escola, Diagnóstico, PEI Ativo, Situação", action: handleConformidadeCsv, needsStudent: false, format: "CSV" },
    { id: "educacenso", icon: GraduationCap, title: "Educacenso (CSV)", desc: "Dados de AEE no formato INEP", action: handleEducacenso, needsStudent: false, format: "CSV" },
    { id: "pais", icon: Users, title: "Relatório para Pais", desc: "Linguagem simplificada, barras de progresso, sem jargão", action: handleRelatorioPais, needsStudent: true, format: "PDF" },
    { id: "fundeb", icon: DollarSign, title: "FUNDEB — Otimização", desc: "Valor base vs otimizado, ações pendentes, ganho potencial", action: handleFundeb, needsStudent: false, format: "PDF" },
  ];

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Relatórios de Inclusão</h3>

      <Card className="bg-muted/30">
        <CardContent className="pt-4">
          <div className="flex items-center gap-3">
            <User className="h-4 w-4 text-muted-foreground" />
            <Label className="text-sm">Aluno (para relatórios individuais):</Label>
            <Select value={selectedStudent} onValueChange={setSelectedStudent}>
              <SelectTrigger className="w-[250px]"><SelectValue placeholder="Selecione um aluno..." /></SelectTrigger>
              <SelectContent>{students.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {reports.map((r) => {
          const Icon = r.icon;
          return (
            <Card key={r.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><Icon className="h-4 w-4 text-primary" /> {r.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">{r.desc}</p>
                <Button size="sm" variant="outline" className="w-full gap-1" onClick={r.action} disabled={r.needsStudent && !selectedStudent}>
                  <Download className="h-3 w-3" /> Gerar {r.format}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default InclusionReportsTab;
