import {
  buildReport, finalizeReport, addTable, addSection, addText, checkPageBreak,
  drawPieChart, drawHorizontalBarChart, drawProgressBars, addSummaryCards,
  drawStackedBarChart, drawRadarChart, drawLineChart,
} from "@/lib/pdfReportGenerator";

// ============== Student Inclusion Report (Individual PcD) ==============

interface InclusionReportData {
  student: any;
  profile: any;
  peiGoals: any[];
  aeeSessions: any[];
  grades: any[];
  attendance: any[];
  aiReport?: string;
}

export function generateStudentInclusionReport(data: InclusionReportData) {
  const { student, profile, peiGoals, aeeSessions, grades, attendance, aiReport } = data;

  const config = {
    title: `Relatório de Inclusão — ${student?.name || student?.full_name || "Aluno"}`,
    subtitle: `Escola: ${student?.schools?.name || "—"} | Diagnóstico: ${profile?.primary_diagnosis || student?.disability_type || "—"}`,
    filename: `relatorio-inclusao-${(student?.name || student?.full_name || "aluno").replace(/\s+/g, "-").toLowerCase()}.pdf`,
  };
  const { doc, y: startY, margin } = buildReport(config);
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - margin * 2;
  let y = startY;

  // Summary cards
  const goalsAchieved = peiGoals.filter(g => g.progress_status === "alcançada").length;
  const aeePresent = aeeSessions.filter(s => s.attendance_status === "Presente").length;
  y = addSummaryCards(doc, [
    { label: "Metas PEI", value: peiGoals.length },
    { label: "Alcançadas", value: goalsAchieved },
    { label: "Sessões AEE", value: aeeSessions.length },
    { label: "Presença AEE", value: aeeSessions.length > 0 ? `${Math.round((aeePresent / aeeSessions.length) * 100)}%` : "—" },
  ], margin, y, contentWidth);

  // Profile section
  y = addSection(doc, "PERFIL INCLUSIVO", y, margin);
  y = addTable(doc, y, ["Campo", "Valor"], [
    ["Nome", student?.name || student?.full_name || ""],
    ["Diagnóstico primário", profile?.primary_diagnosis || student?.disability_type || "—"],
    ["CID-10", profile?.diagnosis_cid || "—"],
    ["Categorias", ((profile?.disability_categories || []) as string[]).join(", ") || "—"],
    ["Nível suporte TEA", profile?.tea_support_level || "N/A"],
    ["Comunicação", profile?.communication_level || "—"],
    ["Mobilidade", profile?.mobility_level || "—"],
    ["Mediador", profile?.needs_mediator ? (profile.mediator_name || "Sim — aguardando") : "Não necessita"],
    ["Terapias atuais", ((profile?.current_therapies || []) as string[]).join(", ") || "—"],
  ], margin);

  // Radar chart of PEI goals
  if (peiGoals.length >= 3) {
    y = checkPageBreak(doc, y, 70, config);
    y = addSection(doc, "METAS PEI — VISÃO RADAR", y, margin);
    const radarAxes = peiGoals.slice(0, 8).map(g => ({
      label: g.goal_description?.substring(0, 12) || "Meta",
      value: g.progress_pct || 0,
      max: 100,
    }));
    drawRadarChart(doc, radarAxes, margin + 35, y + 22, 18, undefined, "#8E44AD");

    // Progress bars on the right side
    drawProgressBars(doc, peiGoals.map(g => ({
      label: g.goal_description?.substring(0, 22) || "Meta",
      value: g.progress_pct || 0,
      max: 100,
    })), margin + 80, y, contentWidth - 80);

    y += Math.max(50, peiGoals.length * 7 + 10);
  } else if (peiGoals.length > 0) {
    y = checkPageBreak(doc, y, 40, config);
    y = addSection(doc, "METAS DO PEI", y, margin);
    y = drawProgressBars(doc, peiGoals.map(g => ({
      label: g.goal_description?.substring(0, 25) || "Meta",
      value: g.progress_pct || 0,
      max: 100,
    })), margin, y, contentWidth);
  }

  // Grades bar chart
  if (grades.length > 0) {
    y = checkPageBreak(doc, y, 50, config);
    y = addSection(doc, "DESEMPENHO POR DISCIPLINA", y, margin);

    const subjectMap = new Map<string, number[]>();
    grades.forEach((g: any) => {
      const name = g.subjects?.name || g.subject_name || "—";
      if (!subjectMap.has(name)) subjectMap.set(name, []);
      if (g.grade_value != null) subjectMap.get(name)!.push(g.grade_value);
    });

    const barData = Array.from(subjectMap.entries()).map(([label, vals]) => ({
      label,
      value: Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10,
    }));

    if (barData.length >= 3) {
      // Radar for grades
      const radarGrades = barData.slice(0, 8).map(d => ({
        label: d.label,
        value: d.value,
        max: 10,
      }));
      drawRadarChart(doc, radarGrades, margin + 35, y + 22, 18, undefined, "#1B4F72");
      y = drawHorizontalBarChart(doc, barData, margin + 80, y, contentWidth - 80);
    } else {
      y = drawHorizontalBarChart(doc, barData, margin, y, contentWidth, "Média por Disciplina");
    }
  }

  // Attendance line chart
  if (attendance.length > 0) {
    y = checkPageBreak(doc, y, 55, config);
    y = addSection(doc, "EVOLUÇÃO DE FREQUÊNCIA", y, margin);

    // Group by month
    const monthMap = new Map<string, { total: number; present: number }>();
    attendance.forEach((a: any) => {
      const d = new Date(a.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const _label = `${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
      if (!monthMap.has(key)) monthMap.set(key, { total: 0, present: 0 });
      const entry = monthMap.get(key)!;
      entry.total++;
      if (a.status === "Presente" || a.status === "presente") entry.present++;
    });

    const sortedMonths = Array.from(monthMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    const linePoints = sortedMonths.map(([key, val]) => ({
      label: key.substring(5) + "/" + key.substring(2, 4),
      value: val.total > 0 ? Math.round((val.present / val.total) * 100) : 0,
    }));

    if (linePoints.length >= 2) {
      y = drawLineChart(doc, [{ name: "Frequência %", points: linePoints, color: "#1DB954" }], margin, y, contentWidth, 30, undefined);
    } else {
      const pct = sortedMonths.length > 0 ? Math.round((sortedMonths[0][1].present / sortedMonths[0][1].total) * 100) : 0;
      y = addText(doc, `Frequência no período: ${pct}% (${sortedMonths.length > 0 ? sortedMonths[0][1].present : 0} presenças em ${sortedMonths.length > 0 ? sortedMonths[0][1].total : 0} dias)`, y, margin);
    }
  }

  // AI Report section
  if (aiReport) {
    y = checkPageBreak(doc, y, 40, config);
    y = addSection(doc, "PARECER IA (RASCUNHO)", y, margin);
    y = addText(doc, aiReport, y, margin, 8);
    y = addText(doc, "⚠ Este parecer foi gerado por IA e requer revisão humana antes de uso oficial.", y, margin, 7);
  }

  // AEE sessions table
  if (aeeSessions.length > 0) {
    y = checkPageBreak(doc, y, 30, config);
    y = addSection(doc, "ÚLTIMAS SESSÕES AEE", y, margin);
    y = addTable(doc, y, ["Data", "Tipo", "Presença", "Professor"],
      aeeSessions.slice(0, 10).map((s: any) => [
        s.session_date, s.session_type || "Atendimento", s.attendance_status || "—", s.aee_teacher_name || "—",
      ]), margin);
  }

  finalizeReport(doc, config.filename);
  return config.filename;
}

// ============== Network Inclusion Map ==============

interface InclusionMapData {
  students: any[];
  profiles: Map<string, any>;
  peiStudentIds: Set<string>;
  aeeStudentIds: Set<string>;
  goalsAchieved: number;
  goalsTotal: number;
}

export function generateInclusionMapReport(data: InclusionMapData) {
  const { students, profiles, peiStudentIds, aeeStudentIds, goalsAchieved, goalsTotal } = data;

  const config = {
    title: "Mapa de Inclusão da Rede Municipal",
    subtitle: `${students.length} alunos PcD/TEA — ${new Date().toLocaleDateString("pt-BR")}`,
    filename: "mapa-inclusao-rede.pdf",
    orientation: "landscape" as const,
  };
  const { doc, y: startY, margin } = buildReport(config);
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - margin * 2;
  let y = startY;

  // Summary cards
  y = addSummaryCards(doc, [
    { label: "Total PcD", value: students.length },
    { label: "Com PEI", value: peiStudentIds.size },
    { label: "Sem PEI", value: students.length - peiStudentIds.size, highlight: students.length - peiStudentIds.size > 0 },
    { label: "Com AEE", value: aeeStudentIds.size },
    { label: "Metas alcançadas", value: `${goalsAchieved}/${goalsTotal}` },
  ], margin, y, contentWidth);

  // Group by school
  const schoolMap = new Map<string, { name: string; total: number; withPei: number; withAee: number }>();
  students.forEach((s: any) => {
    const schoolName = s.schools?.name || "Sem escola";
    const entry = schoolMap.get(schoolName) || { name: schoolName, total: 0, withPei: 0, withAee: 0 };
    entry.total++;
    if (peiStudentIds.has(s.id)) entry.withPei++;
    if (aeeStudentIds.has(s.id)) entry.withAee++;
    schoolMap.set(schoolName, entry);
  });
  const schoolData = Array.from(schoolMap.values()).sort((a, b) => b.total - a.total);

  // Disability type distribution
  const typeMap = new Map<string, number>();
  students.forEach((s: any) => {
    const inc = profiles.get(s.id);
    const type = inc?.primary_diagnosis || s.disability_type || "Não informado";
    typeMap.set(type, (typeMap.get(type) || 0) + 1);
  });
  const typeData = Array.from(typeMap.entries()).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);

  // Pie chart — disability types (left side)
  const endPieY = drawPieChart(doc, typeData.slice(0, 6).map(d => ({
    label: d.label.substring(0, 18), value: d.value,
  })), margin + 35, y + 22, 18, "Distribuição por Tipo");

  // Stacked bar — PEI coverage by school (right side)
  drawStackedBarChart(doc, schoolData.slice(0, 8).map(s => ({
    label: s.name,
    values: [s.withPei, s.total - s.withPei],
  })), ["Com PEI", "Sem PEI"], margin + 90, y, contentWidth - 90, "Cobertura PEI por Escola");

  y = Math.max(endPieY, y + 70);

  // FUNDEB estimation card
  y = checkPageBreak(doc, y, 20, config);
  y = addSection(doc, "ESTIMATIVA FUNDEB — DUPLA MATRÍCULA", y, margin);
  const VALOR_BASE = 5699;
  const valorAdicional = aeeStudentIds.size * VALOR_BASE * 0.40;
  y = addText(doc, `Alunos com AEE configurado: ${aeeStudentIds.size} | Valor adicional estimado (fator 1,40): R$ ${valorAdicional.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, y, margin, 10);
  const semAee = students.filter(s => !aeeStudentIds.has(s.id)).length;
  if (semAee > 0) {
    y = addText(doc, `⚠ ${semAee} alunos PcD sem AEE configurado — potencial perdido: R$ ${(semAee * VALOR_BASE * 0.40).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, y, margin, 9);
  }

  // Full table
  y = checkPageBreak(doc, y, 30, config);
  y = addTable(doc, y, ["Escola", "Total PcD", "Com PEI", "Com AEE", "Cobertura PEI"],
    schoolData.map(s => [s.name, s.total, s.withPei, s.withAee, s.total > 0 ? `${Math.round((s.withPei / s.total) * 100)}%` : "—"]),
    margin);

  finalizeReport(doc, config.filename);
  return config.filename;
}
