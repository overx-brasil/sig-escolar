import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { drawRadarChart, drawLineChart } from "./pdfReportGenerator";
import {
  generateVerificationCode, generateIntegrityHash,
  generateQRCodeDataUrl, getVerificationUrl,
  fetchInstitutionConfig, loadImageAsBase64,
  drawWatermark, drawSecurityFooter
} from "./documentSecurity";

// ============== SHARED HELPERS ==============

// Cached institution config with TTL (5 minutes)
let _cachedInstitution: any = null;
let _cachedCoatOfArmsBase64: string | null = null;
let _cacheTimestamp: number = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

export async function loadInstitutionAssets() {
  const now = Date.now();
  if (!_cachedInstitution || (now - _cacheTimestamp > CACHE_TTL_MS)) {
    _cachedInstitution = await fetchInstitutionConfig();
    _cachedCoatOfArmsBase64 = null;
    if (_cachedInstitution?.coat_of_arms_url) {
      _cachedCoatOfArmsBase64 = await loadImageAsBase64(_cachedInstitution.coat_of_arms_url);
    }
    _cacheTimestamp = now;
  }
  return { config: _cachedInstitution, coatOfArmsBase64: _cachedCoatOfArmsBase64 };
}

export function clearInstitutionCache() {
  _cachedInstitution = null;
  _cachedCoatOfArmsBase64 = null;
}

interface PdfContext {
  doc: jsPDF;
  pageWidth: number;
  margin: number;
  maxWidth: number;
  school: any;
  student: any;
  enrollment: any;
}

function createDoc(): jsPDF {
  return new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
}

function drawHeader(ctx: PdfContext): number {
  const { doc, pageWidth, school } = ctx;
  const inst = _cachedInstitution;
  const municipio = inst?.municipality_name || "Santa Quitéria";
  let y = 14;

  // Brasão — use uploaded image or fallback to text placeholder
  if (_cachedCoatOfArmsBase64) {
    try {
      doc.addImage(_cachedCoatOfArmsBase64, "PNG", pageWidth / 2 - 8, y - 4, 16, 16);
    } catch {
      // fallback
      drawPlaceholderBrasao(doc, pageWidth, y, municipio);
    }
  } else {
    drawPlaceholderBrasao(doc, pageWidth, y, municipio);
  }
  y += 16;

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(27, 79, 114);
  doc.text(`PREFEITURA MUNICIPAL DE ${municipio.toUpperCase()}`, pageWidth / 2, y, { align: "center" });
  y += 5;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("Secretaria Municipal de Educacao", pageWidth / 2, y, { align: "center" });
  y += 5;
  if (school?.name) {
    doc.setFont("helvetica", "bold");
    doc.text(school.name, pageWidth / 2, y, { align: "center" });
    y += 4;
  }
  if (school?.address || school?.city) {
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    const addr = [school.address, school.neighborhood, school.city, school.state].filter(Boolean).join(" — ");
    doc.text(addr, pageWidth / 2, y, { align: "center" });
    y += 3;
    if (school?.phone || school?.email) {
      doc.text(`Tel: ${school.phone || "—"} | E-mail: ${school.email || "—"}`, pageWidth / 2, y, { align: "center" });
      y += 3;
    }
  }

  // Divider line
  y += 2;
  doc.setDrawColor(27, 79, 114);
  doc.setLineWidth(0.6);
  doc.line(20, y, pageWidth - 20, y);
  y += 2;
  doc.setLineWidth(0.2);
  doc.line(20, y, pageWidth - 20, y);

  doc.setTextColor(0, 0, 0);
  return y + 8;
}

function drawPlaceholderBrasao(doc: jsPDF, pageWidth: number, y: number, municipio: string) {
  doc.setDrawColor(27, 79, 114);
  doc.setFillColor(27, 79, 114);
  doc.setLineWidth(0.8);
  doc.roundedRect(pageWidth / 2 - 8, y - 4, 16, 16, 2, 2, "FD");
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  const initials = municipio.split(" ").map(w => w[0]).join("").slice(0, 3).toUpperCase();
  doc.text(initials || "SQ", pageWidth / 2, y + 6, { align: "center" });
}

function drawTitle(ctx: PdfContext, title: string, y: number): number {
  const { doc, pageWidth } = ctx;
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(27, 79, 114);
  doc.text(title, pageWidth / 2, y, { align: "center" });
  doc.setTextColor(0, 0, 0);
  return y + 12;
}

function drawSignatureBlock(ctx: PdfContext, y: number): number {
  const { doc, pageWidth, school } = ctx;
  const today = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });

  y = Math.max(y + 15, 230);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`${school?.city || "Santa Quitéria"} — CE, ${today}.`, pageWidth / 2, y, { align: "center" });
  y += 25;

  // Signature line
  doc.setLineWidth(0.3);
  doc.line(pageWidth / 2 - 45, y, pageWidth / 2 + 45, y);
  y += 5;
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text(school?.principal_name || "Diretor(a)", pageWidth / 2, y, { align: "center" });
  y += 4;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("Diretor(a) / Secretário(a) Escolar", pageWidth / 2, y, { align: "center" });
  return y;
}

function drawFooter(doc: jsPDF) {
  const _pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(150, 150, 150);
    doc.text(`Documento gerado eletronicamente pelo SigEscolar em ${new Date().toLocaleString("pt-BR")}`, pageWidth / 2, pageHeight - 8, { align: "center" });
    doc.text(`Pagina ${i} de ${pages}`, pageWidth - 15, pageHeight - 8, { align: "right" });
  }
  doc.setTextColor(0, 0, 0);
}

/**
 * Finalize document with watermark, hash, QR code, and security footer.
 * Returns { verificationCode, hash } for logging.
 */
async function finalizeSecureDocument(doc: jsPDF, filename: string): Promise<{ verificationCode: string; hash: string }> {
  const verificationCode = generateVerificationCode();
  const contentSummary = `${filename}-${new Date().toISOString()}-${verificationCode}`;
  const hash = await generateIntegrityHash(contentSummary);

  // Add watermark to all pages
  drawWatermark(doc);

  // Generate QR code
  const verifyUrl = getVerificationUrl(verificationCode);
  let qrDataUrl: string | undefined;
  try {
    qrDataUrl = await generateQRCodeDataUrl(verifyUrl);
  } catch { /* QR generation failed, continue without */ }

  // Add security footer with hash + QR
  await drawSecurityFooter(doc, hash, verificationCode, qrDataUrl);

  // Standard footer (page numbers + timestamp)
  drawFooter(doc);

  doc.save(filename);
  return { verificationCode, hash };
}

function buildCtx(school: any, student: any, enrollment: any): PdfContext {
  const doc = createDoc();
  const _pageWidth = doc.internal.pageSize.getWidth();
  const margin = 25;
  return { doc, pageWidth, margin, maxWidth: pageWidth - margin * 2, school, student, enrollment };
}

function fieldLine(ctx: PdfContext, label: string, value: string, y: number): number {
  const { doc, margin } = ctx;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`${label}: `, margin, y);
  const labelW = doc.getTextWidth(`${label}: `);
  doc.setFont("helvetica", "normal");
  doc.text(value || "—", margin + labelW, y);
  return y + 6;
}

// ============== TEMPLATES ==============

export async function generateDeclaracaoMatricula(school: any, student: any, enrollment: any) {
  await loadInstitutionAssets();
  const ctx = buildCtx(school, student, enrollment);
  await loadInstitutionAssets();
  const { doc, margin, maxWidth } = ctx;
  let y = drawHeader(ctx);
  y = drawTitle(ctx, "DECLARAÇÃO DE MATRÍCULA", y);

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  const birthDate = student.birth_date ? new Date(student.birth_date).toLocaleDateString("pt-BR") : "—";
  const className = enrollment?.classes?.name || "—";
  const grade = enrollment?.classes?.grade || "—";
  const shift = enrollment?.classes?.shift || "—";
  const year = enrollment?.academic_year || new Date().getFullYear();

  const text = `Declaramos, para os devidos fins, que o(a) aluno(a) ${student.full_name}, nascido(a) em ${birthDate}${student.cpf ? `, CPF nº ${student.cpf}` : ""}${student.enrollment_number ? `, matrícula nº ${student.enrollment_number}` : ""}, encontra-se REGULARMENTE MATRICULADO(A) nesta unidade de ensino, na turma ${className} — ${grade}, turno ${shift}, referente ao ano letivo de ${year}.`;

  const lines = doc.splitTextToSize(text, maxWidth);
  doc.text(lines, margin, y, { lineHeightFactor: 1.6 });
  y += lines.length * 7 + 12;

  doc.text("Por ser expressão da verdade, firmamos a presente declaração.", margin, y);

  drawSignatureBlock(ctx, y);
  const filename = `Declaracao_Matricula_${student.full_name.replace(/\s+/g, "_")}.pdf`;
  return await finalizeSecureDocument(doc, filename);
}

export async function generateDeclaracaoFrequencia(school: any, student: any, enrollment: any, attendanceStats?: { total: number; present: number; pct: number }) {
  const ctx = buildCtx(school, student, enrollment);
  await loadInstitutionAssets();
  const { doc, margin, maxWidth } = ctx;
  let y = drawHeader(ctx);
  y = drawTitle(ctx, "DECLARAÇÃO DE FREQUÊNCIA", y);

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  const className = enrollment?.classes?.name || "—";
  const grade = enrollment?.classes?.grade || "—";

  let text = `Declaramos, para os devidos fins, que o(a) aluno(a) ${student.full_name}${student.enrollment_number ? `, matrícula nº ${student.enrollment_number}` : ""}, frequenta regularmente esta unidade de ensino na turma ${className} — ${grade}.`;

  if (attendanceStats) {
    text += ` No período analisado, registra ${attendanceStats.present} presenças em ${attendanceStats.total} dias letivos, correspondendo a ${attendanceStats.pct}% de frequência.`;
  }

  const lines = doc.splitTextToSize(text, maxWidth);
  doc.text(lines, margin, y, { lineHeightFactor: 1.6 });
  y += lines.length * 7 + 12;

  doc.text("Por ser expressão da verdade, firmamos a presente declaração.", margin, y);

  drawSignatureBlock(ctx, y);
  const _fn = `Declaracao_Frequencia_${student.full_name.replace(/\s+/g, "_")}.pdf`;
  return await finalizeSecureDocument(doc, _fn);
}

export async function generateHistoricoEscolar(school: any, student: any, enrollment: any, grades: any[], allEnrollments: any[]) {
  const ctx = buildCtx(school, student, enrollment);
  await loadInstitutionAssets();
  const { doc, margin, maxWidth, pageWidth } = ctx;
  let y = drawHeader(ctx);
  y = drawTitle(ctx, "HISTÓRICO ESCOLAR", y);

  // Student info box
  doc.setDrawColor(200, 200, 200);
  doc.setFillColor(248, 249, 250);
  doc.roundedRect(margin, y, maxWidth, 28, 2, 2, "FD");
  y += 6;
  y = fieldLine(ctx, "Aluno(a)", student.full_name, y);
  y = fieldLine(ctx, "Data de Nascimento", student.birth_date ? new Date(student.birth_date).toLocaleDateString("pt-BR") : "—", y);
  y = fieldLine(ctx, "CPF", student.cpf || "Não informado", y);
  y = fieldLine(ctx, "Matrícula", student.enrollment_number || "N/A", y);
  y += 6;

  // Group grades by year + subject
  const gradesByYear: Record<number, any[]> = {};
  for (const e of allEnrollments) {
    gradesByYear[e.academic_year] = grades.filter((g: any) => g.class_id === e.class_id);
  }

  for (const e of allEnrollments) {
    const yearGrades = gradesByYear[e.academic_year] || [];
    if (yearGrades.length === 0) continue;

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(27, 79, 114);
    doc.text(`Ano Letivo ${e.academic_year} — ${e.classes?.name || ""} (${e.classes?.grade || ""})`, margin, y);
    doc.setTextColor(0, 0, 0);
    y += 3;

    // Group by subject
    const subjects: Record<string, any[]> = {};
    for (const g of yearGrades) {
      const name = g.subjects?.name || "—";
      if (!subjects[name]) subjects[name] = [];
      subjects[name].push(g);
    }

    const tableBody = Object.entries(subjects).map(([subj, sGrades]) => {
      const periods = ["1º Bimestre", "2º Bimestre", "3º Bimestre", "4º Bimestre"];
      const values = periods.map(p => {
        const g = sGrades.find((sg: any) => sg.evaluation_period === p);
        return g?.grade_value != null ? String(g.grade_value) : g?.grade_concept || "—";
      });
      const final = sGrades.find((g: any) => g.final_grade != null);
      const status = sGrades.find((g: any) => g.final_status);
      return [subj, ...values, final?.final_grade != null ? String(final.final_grade) : "—", status?.final_status || "—"];
    });

    autoTable(doc, {
      startY: y,
      head: [["Disciplina", "1ºBim", "2ºBim", "3ºBim", "4ºBim", "Média", "Situação"]],
      body: tableBody,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [27, 79, 114], textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      margin: { left: margin, right: margin },
      theme: "grid",
    });

    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // Line chart — grade evolution across years
  if (allEnrollments.length >= 2) {
    const subjectNames = new Set<string>();
    for (const e of allEnrollments) {
      const yearGrades = gradesByYear[e.academic_year] || [];
      yearGrades.forEach((g: any) => subjectNames.add(g.subjects?.name || "—"));
    }

    const chartColors = ["#1B4F72", "#1DB954", "#C9952B", "#E74C3C", "#8E44AD"];
    const series = Array.from(subjectNames).slice(0, 5).map((subj, idx) => ({
      name: subj,
      color: chartColors[idx],
      points: allEnrollments.map(e => {
        const yearGrades = (gradesByYear[e.academic_year] || []).filter((g: any) => (g.subjects?.name || "—") === subj);
        const final = yearGrades.find((g: any) => g.final_grade != null);
        return { label: String(e.academic_year), value: final?.final_grade != null ? Number(final.final_grade) : 0 };
      }),
    }));

    if (series.length > 0) {
      const needsNewPage = y + 55 > doc.internal.pageSize.getHeight() - 40;
      if (needsNewPage) {
        doc.addPage();
        y = 20;
      }
      y = drawLineChart(doc, series, margin, y, maxWidth, 35, "Evolução de Notas por Ano");
      y += 4;
    }
  }

  drawSignatureBlock(ctx, y);
  const _fn = `Historico_Escolar_${student.full_name.replace(/\s+/g, "_")}.pdf`;
  return await finalizeSecureDocument(doc, _fn);
}

export async function generateBoletim(school: any, student: any, enrollment: any, grades: any[]) {
  const ctx = buildCtx(school, student, enrollment);
  await loadInstitutionAssets();
  const { doc, margin, maxWidth } = ctx;
  let y = drawHeader(ctx);
  y = drawTitle(ctx, "BOLETIM ESCOLAR", y);

  // Student info
  doc.setDrawColor(200, 200, 200);
  doc.setFillColor(248, 249, 250);
  doc.roundedRect(margin, y, maxWidth, 22, 2, 2, "FD");
  y += 6;
  y = fieldLine(ctx, "Aluno(a)", student.full_name, y);
  y = fieldLine(ctx, "Turma", `${enrollment?.classes?.name || "—"} — ${enrollment?.classes?.grade || "—"} | Turno: ${enrollment?.classes?.shift || "—"}`, y);
  y = fieldLine(ctx, "Ano Letivo", String(enrollment?.academic_year || new Date().getFullYear()), y);
  y += 6;

  // Group by subject
  const subjects: Record<string, any[]> = {};
  for (const g of grades) {
    const name = g.subjects?.name || "—";
    if (!subjects[name]) subjects[name] = [];
    subjects[name].push(g);
  }

  const tableBody = Object.entries(subjects).map(([subj, sGrades]) => {
    const periods = ["1º Bimestre", "2º Bimestre", "3º Bimestre", "4º Bimestre"];
    const values = periods.map(p => {
      const g = sGrades.find((sg: any) => sg.evaluation_period === p);
      if (g?.grade_value != null) return String(g.grade_value);
      if (g?.grade_concept) return g.grade_concept;
      return "—";
    });
    const rec = sGrades.find((g: any) => g.recovery_grade != null);
    const final = sGrades.find((g: any) => g.final_grade != null);
    return [subj, ...values, rec?.recovery_grade != null ? String(rec.recovery_grade) : "—", final?.final_grade != null ? String(final.final_grade) : "—"];
  });

  autoTable(doc, {
    startY: y,
    head: [["Disciplina", "1ºBim", "2ºBim", "3ºBim", "4ºBim", "Recup.", "Média Final"]],
    body: tableBody,
    styles: { fontSize: 9, cellPadding: 3, halign: "center" },
    headStyles: { fillColor: [27, 79, 114], textColor: [255, 255, 255], fontStyle: "bold" },
    columnStyles: { 0: { halign: "left" } },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    margin: { left: margin, right: margin },
    theme: "grid",
  });

  y = (doc as any).lastAutoTable.finalY + 6;

  // Legend
  doc.setFontSize(7);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(120, 120, 120);
  doc.text("Nota de aprovação conforme configuração da rede. Recuperação substitui a menor nota quando aplicável.", margin, y);
  doc.setTextColor(0, 0, 0);
  y += 6;

  // Radar chart — grade distribution by subject
  const radarAxes = Object.entries(subjects).map(([subj, sGrades]) => {
    const final = sGrades.find((g: any) => g.final_grade != null);
    const avg = final?.final_grade != null ? Number(final.final_grade) : 
      sGrades.reduce((sum: number, g: any) => sum + (g.grade_value || 0), 0) / Math.max(sGrades.filter((g: any) => g.grade_value != null).length, 1);
    return { label: subj, value: avg, max: 10 };
  });

  if (radarAxes.length >= 3) {
    const needsNewPage = y + 70 > doc.internal.pageSize.getHeight() - 40;
    if (needsNewPage) {
      doc.addPage();
      y = 20;
    }
    y = drawRadarChart(doc, radarAxes, ctx.pageWidth / 2, y + 30, 28, "Desempenho por Disciplina", "#1B4F72");
    y += 4;
  }

  drawSignatureBlock(ctx, y);
  const _fn = `Boletim_${student.full_name.replace(/\s+/g, "_")}.pdf`;
  return await finalizeSecureDocument(doc, _fn);
}

export async function generateTransferencia(school: any, student: any, enrollment: any) {
  const ctx = buildCtx(school, student, enrollment);
  await loadInstitutionAssets();
  const { doc, margin, maxWidth } = ctx;
  let y = drawHeader(ctx);
  y = drawTitle(ctx, "DECLARAÇÃO DE TRANSFERÊNCIA", y);

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  const birthDate = student.birth_date ? new Date(student.birth_date).toLocaleDateString("pt-BR") : "—";
  const className = enrollment?.classes?.name || "—";
  const grade = enrollment?.classes?.grade || "—";
  const shift = enrollment?.classes?.shift || "—";

  const text = `Declaramos, para os devidos fins, que o(a) aluno(a) ${student.full_name}, nascido(a) em ${birthDate}${student.cpf ? `, CPF nº ${student.cpf}` : ""}${student.enrollment_number ? `, matrícula nº ${student.enrollment_number}` : ""}, esteve regularmente matriculado(a) nesta unidade de ensino, na turma ${className} — ${grade}, turno ${shift}, e está sendo TRANSFERIDO(A) a pedido do(a) responsável legal.`;

  const lines = doc.splitTextToSize(text, maxWidth);
  doc.text(lines, margin, y, { lineHeightFactor: 1.6 });
  y += lines.length * 7 + 10;

  doc.text("Nada consta que desabone a conduta escolar do(a) referido(a) aluno(a).", margin, y);
  y += 8;
  doc.text("Por ser expressão da verdade, firmamos a presente declaração.", margin, y);

  drawSignatureBlock(ctx, y);
  const _fn = `Transferencia_${student.full_name.replace(/\s+/g, "_")}.pdf`;
  return await finalizeSecureDocument(doc, _fn);
}

export async function generateFichaIndividual(school: any, student: any, enrollment: any, grades: any[], attendanceStats?: { total: number; present: number; absent: number; pct: number }) {
  const ctx = buildCtx(school, student, enrollment);
  await loadInstitutionAssets();
  const { doc, margin, maxWidth, pageWidth } = ctx;
  let y = drawHeader(ctx);
  y = drawTitle(ctx, "FICHA INDIVIDUAL DO ALUNO", y);

  // Student info box
  doc.setDrawColor(200, 200, 200);
  doc.setFillColor(248, 249, 250);
  doc.roundedRect(margin, y, maxWidth, 40, 2, 2, "FD");
  y += 6;
  y = fieldLine(ctx, "Aluno(a)", student.full_name, y);
  y = fieldLine(ctx, "Data de Nascimento", student.birth_date ? new Date(student.birth_date).toLocaleDateString("pt-BR") : "—", y);
  y = fieldLine(ctx, "CPF", student.cpf || "Não informado", y);
  y = fieldLine(ctx, "Matrícula", student.enrollment_number || "N/A", y);
  y = fieldLine(ctx, "Responsável", student.guardian_name || "—", y);
  y = fieldLine(ctx, "Telefone", student.guardian_phone || "—", y);
  y += 6;

  // Enrollment info
  if (enrollment) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(27, 79, 114);
    doc.text("DADOS DA MATRÍCULA", margin, y);
    doc.setTextColor(0, 0, 0);
    y += 6;
    y = fieldLine(ctx, "Turma", `${enrollment.classes?.name || "—"} — ${enrollment.classes?.grade || "—"}`, y);
    y = fieldLine(ctx, "Turno", enrollment.classes?.shift || "—", y);
    y = fieldLine(ctx, "Nível", enrollment.classes?.education_level || "—", y);
    y = fieldLine(ctx, "Ano Letivo", String(enrollment.academic_year || "—"), y);
    y += 4;
  }

  // Attendance
  if (attendanceStats) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(27, 79, 114);
    doc.text("FREQUÊNCIA", margin, y);
    doc.setTextColor(0, 0, 0);
    y += 6;
    y = fieldLine(ctx, "Dias Letivos", String(attendanceStats.total), y);
    y = fieldLine(ctx, "Presenças", String(attendanceStats.present), y);
    y = fieldLine(ctx, "Faltas", String(attendanceStats.absent), y);
    y = fieldLine(ctx, "Percentual de Frequência", `${attendanceStats.pct}%`, y);
    y += 4;
  }

  // Grades table
  if (grades.length > 0) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(27, 79, 114);
    doc.text("DESEMPENHO ACADÊMICO", margin, y);
    doc.setTextColor(0, 0, 0);
    y += 4;

    const subjects: Record<string, any[]> = {};
    for (const g of grades) {
      const name = g.subjects?.name || "—";
      if (!subjects[name]) subjects[name] = [];
      subjects[name].push(g);
    }

    const tableBody = Object.entries(subjects).map(([subj, sGrades]) => {
      const periods = ["1º Bimestre", "2º Bimestre", "3º Bimestre", "4º Bimestre"];
      const values = periods.map(p => {
        const g = sGrades.find((sg: any) => sg.evaluation_period === p);
        return g?.grade_value != null ? String(g.grade_value) : g?.grade_concept || "—";
      });
      const final = sGrades.find((g: any) => g.final_grade != null);
      return [subj, ...values, final?.final_grade != null ? String(final.final_grade) : "—"];
    });

    autoTable(doc, {
      startY: y,
      head: [["Disciplina", "1ºBim", "2ºBim", "3ºBim", "4ºBim", "Média"]],
      body: tableBody,
      styles: { fontSize: 8, cellPadding: 2, halign: "center" },
      headStyles: { fillColor: [27, 79, 114], textColor: [255, 255, 255], fontStyle: "bold" },
      columnStyles: { 0: { halign: "left" } },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      margin: { left: margin, right: margin },
      theme: "grid",
    });

    y = (doc as any).lastAutoTable.finalY + 6;
  }

  // Observations section
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(27, 79, 114);
  doc.text("OBSERVAÇÕES", margin, y);
  doc.setTextColor(0, 0, 0);
  y += 4;
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  for (let i = 0; i < 4; i++) {
    y += 7;
    doc.line(margin, y, margin + maxWidth, y);
  }

  drawSignatureBlock(ctx, y);
  const _fn = `Ficha_Individual_${student.full_name.replace(/\s+/g, "_")}.pdf`;
  return await finalizeSecureDocument(doc, _fn);
}

// ============== NEW TEMPLATES ==============

export async function generateAtestadoVaga(school: any, student: any, enrollment: any) {
  const ctx = buildCtx(school, student, enrollment);
  await loadInstitutionAssets();
  const { doc, margin, maxWidth } = ctx;
  let y = drawHeader(ctx);
  y = drawTitle(ctx, "ATESTADO DE VAGA", y);

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  const birthDate = student.birth_date ? new Date(student.birth_date).toLocaleDateString("pt-BR") : "—";
  const grade = enrollment?.classes?.grade || "—";
  const shift = enrollment?.classes?.shift || "—";
  const level = enrollment?.classes?.education_level || "Fundamental";
  const year = enrollment?.academic_year || new Date().getFullYear();

  const text = `Atestamos, para os devidos fins, que esta unidade de ensino dispoe de vaga para o(a) aluno(a) ${student.full_name}, nascido(a) em ${birthDate}${student.cpf ? `, CPF no ${student.cpf}` : ""}, no(a) ${grade} do Ensino ${level}, turno ${shift}, para o ano letivo de ${year}.`;

  const lines = doc.splitTextToSize(text, maxWidth);
  doc.text(lines, margin, y, { lineHeightFactor: 1.6 });
  y += lines.length * 7 + 12;

  doc.text("Por ser expressao da verdade, firmamos o presente atestado.", margin, y);

  drawSignatureBlock(ctx, y);
  const _fn = `Atestado_Vaga_${student.full_name.replace(/\s+/g, "_")}.pdf`;
  return await finalizeSecureDocument(doc, _fn);
}

export async function generateDeclaracaoConclusao(school: any, student: any, enrollment: any) {
  const ctx = buildCtx(school, student, enrollment);
  await loadInstitutionAssets();
  const { doc, margin, maxWidth } = ctx;
  let y = drawHeader(ctx);
  y = drawTitle(ctx, "DECLARACAO DE CONCLUSAO", y);

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  const birthDate = student.birth_date ? new Date(student.birth_date).toLocaleDateString("pt-BR") : "—";
  const level = enrollment?.classes?.education_level || "Fundamental";
  const year = enrollment?.academic_year || new Date().getFullYear();

  const text = `Declaramos, para os devidos fins, que o(a) aluno(a) ${student.full_name}, nascido(a) em ${birthDate}${student.cpf ? `, CPF no ${student.cpf}` : ""}${student.enrollment_number ? `, matricula no ${student.enrollment_number}` : ""}, concluiu o Ensino ${level} nesta unidade de ensino no ano letivo de ${year}, estando apto(a) a prosseguir seus estudos.`;

  const lines = doc.splitTextToSize(text, maxWidth);
  doc.text(lines, margin, y, { lineHeightFactor: 1.6 });
  y += lines.length * 7 + 12;

  doc.text("Por ser expressao da verdade, firmamos a presente declaracao.", margin, y);

  drawSignatureBlock(ctx, y);
  const _fn = `Declaracao_Conclusao_${student.full_name.replace(/\s+/g, "_")}.pdf`;
  return await finalizeSecureDocument(doc, _fn);
}

export async function generateAtaResultadoFinal(school: any, student: any, enrollment: any, grades: any[]) {
  const ctx = buildCtx(school, student, enrollment);
  await loadInstitutionAssets();
  const { doc, margin, maxWidth } = ctx;
  let y = drawHeader(ctx);
  y = drawTitle(ctx, "ATA DE RESULTADO FINAL", y);

  const year = enrollment?.academic_year || new Date().getFullYear();
  const className = enrollment?.classes?.name || "—";
  const grade = enrollment?.classes?.grade || "—";

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");

  const today = new Date();
  const text = `Aos ${today.getDate()} dias do mes de ${today.toLocaleDateString("pt-BR", { month: "long" })} de ${year}, nesta unidade de ensino, procedeu-se a apuracao dos resultados finais do(a) aluno(a) ${student.full_name}, matriculado(a) na turma ${className} - ${grade}, conforme discriminado abaixo:`;

  const lines = doc.splitTextToSize(text, maxWidth);
  doc.text(lines, margin, y, { lineHeightFactor: 1.6 });
  y += lines.length * 7 + 8;

  // Grades table
  if (grades.length > 0) {
    const subjects: Record<string, any[]> = {};
    for (const g of grades) {
      const name = g.subjects?.name || "—";
      if (!subjects[name]) subjects[name] = [];
      subjects[name].push(g);
    }

    const tableBody = Object.entries(subjects).map(([subj, sGrades]) => {
      const periods = ["1o Bimestre", "2o Bimestre", "3o Bimestre", "4o Bimestre"];
      const values = periods.map(p => {
        const g = sGrades.find((sg: any) => sg.evaluation_period === p);
        return g?.grade_value != null ? String(g.grade_value) : g?.grade_concept || "—";
      });
      const final = sGrades.find((g: any) => g.final_grade != null);
      const status = sGrades.find((g: any) => g.final_status);
      return [subj, ...values, final?.final_grade != null ? String(final.final_grade) : "—", status?.final_status || "—"];
    });

    autoTable(doc, {
      startY: y,
      head: [["Disciplina", "1oBim", "2oBim", "3oBim", "4oBim", "Media", "Situacao"]],
      body: tableBody,
      styles: { fontSize: 8, cellPadding: 2, halign: "center" },
      headStyles: { fillColor: [27, 79, 114], textColor: [255, 255, 255], fontStyle: "bold" },
      columnStyles: { 0: { halign: "left" } },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      margin: { left: margin, right: margin },
      theme: "grid",
    });

    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // Result summary
  const hasAllFinal = grades.some((g: any) => g.final_status);
  const approved = grades.filter((g: any) => g.final_status === "Aprovado").length;
  const failed = grades.filter((g: any) => g.final_status === "Reprovado").length;

  if (hasAllFinal) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    const resultText = failed > 0 ? "REPROVADO(A)" : "APROVADO(A)";
    const resultColor = failed > 0 ? [231, 76, 60] : [29, 185, 84];
    doc.setTextColor(resultColor[0], resultColor[1], resultColor[2]);
    doc.text(`RESULTADO FINAL: ${resultText}`, margin, y);
    doc.setTextColor(0, 0, 0);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`Disciplinas aprovadas: ${approved} | Disciplinas reprovadas: ${failed}`, margin, y);
    y += 8;
  }

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("Nada mais havendo a tratar, lavrou-se a presente ata.", margin, y);

  drawSignatureBlock(ctx, y);
  const _fn = `Ata_Resultado_Final_${student.full_name.replace(/\s+/g, "_")}.pdf`;
  return await finalizeSecureDocument(doc, _fn);
}
