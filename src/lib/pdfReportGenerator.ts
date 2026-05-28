import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// ============== STANDARD REPORT PDF GENERATOR ==============
// Colors: Quantum Black/White Identity
const COLORS = {
  primary: [15, 23, 42] as [number, number, number], // slate-900 (Quantum Black)
  accent: [79, 70, 229] as [number, number, number], // indigo-600
  green: [16, 185, 129] as [number, number, number], // emerald-500
  gold: [245, 158, 11] as [number, number, number], // amber-500
  red: [239, 68, 68] as [number, number, number], // rose-500
  purple: [139, 92, 246] as [number, number, number], // violet-500
  blue: [59, 130, 246] as [number, number, number], // blue-500
  gray: [100, 116, 139] as [number, number, number], // slate-500
  lightGray: [241, 245, 249] as [number, number, number], // slate-100
  white: [255, 255, 255] as [number, number, number],
};

const CHART_COLORS = ["#4F46E5", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#3B82F6", "#0F172A", "#14B8A6"];

interface ReportConfig {
  title: string;
  subtitle?: string;
  filename: string;
  orientation?: "portrait" | "landscape";
  municipio?: string;
  userName?: string;
}

function createStandardDoc(config: ReportConfig): jsPDF {
  return new jsPDF({
    orientation: config.orientation || "portrait",
    unit: "mm",
    format: "a4",
  });
}

export function drawStandardHeader(doc: jsPDF, config: ReportConfig): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const municipio = config.municipio || "Santa Quitéria";
  let y = 10;

  // Logo placeholder
  doc.setDrawColor(...COLORS.primary);
  doc.setFillColor(...COLORS.primary);
  doc.roundedRect(14, y, 14, 14, 2, 2, "FD");
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...COLORS.white);
  doc.text("SIG", 21, y + 8, { align: "center" });

  // Title block
  doc.setTextColor(...COLORS.primary);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(`SigEscolar`, 32, y + 5);
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text(`Rede Municipal de Educação de ${municipio}`, 32, y + 10);

  // Report title on the right
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...COLORS.primary);
  const titleLines = doc.splitTextToSize(config.title, 80);
  doc.text(titleLines, pageWidth - 14, y + 4, { align: "right" });

  // Date
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...COLORS.gray);
  const now = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  doc.text(`Gerado em: ${now}`, pageWidth - 14, y + 12, { align: "right" });

  y += 17;
  doc.setDrawColor(...COLORS.primary);
  doc.setLineWidth(0.6);
  doc.line(14, y, pageWidth - 14, y);
  y += 1;
  doc.setLineWidth(0.2);
  doc.line(14, y, pageWidth - 14, y);

  // Subtitle
  if (config.subtitle) {
    y += 5;
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(80, 80, 80);
    doc.text(config.subtitle, pageWidth / 2, y, { align: "center" });
    y += 4;
  }

  doc.setTextColor(0, 0, 0);
  return y + 4;
}

export function drawStandardFooter(doc: jsPDF, userName?: string) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    // Footer line
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.3);
    doc.line(14, pageHeight - 14, pageWidth - 14, pageHeight - 14);
    // Footer text
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(...COLORS.gray);
    doc.text(`Pág. ${i}/${pages}`, 14, pageHeight - 9);
    const userLabel = userName ? ` por ${userName}` : "";
    doc.text(`Gerado em ${new Date().toLocaleString("pt-BR")}${userLabel} | Confidencial — Lei 13.709/2018 (LGPD)`, pageWidth / 2, pageHeight - 9, { align: "center" });
    doc.text("SigEscolar", pageWidth - 14, pageHeight - 9, { align: "right" });
  }
  doc.setTextColor(0, 0, 0);
}

// ============== CHART DRAWING (Pure jsPDF — no canvas needed) ==============

interface PieSlice {
  label: string;
  value: number;
  color?: string;
}

export function drawPieChart(doc: jsPDF, slices: PieSlice[], x: number, y: number, radius: number, title?: string) {
  if (slices.length === 0) return y;
  const total = slices.reduce((s, sl) => s + sl.value, 0);
  if (total === 0) return y;

  if (title) {
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.primary);
    doc.text(title, x, y - radius - 4, { align: "center" });
    doc.setTextColor(0, 0, 0);
  }

  let startAngle = -Math.PI / 2;
  slices.forEach((slice, i) => {
    const angle = (slice.value / total) * 2 * Math.PI;
    const endAngle = startAngle + angle;
    const color = slice.color || CHART_COLORS[i % CHART_COLORS.length];
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);

    // Draw pie segment using filled triangle approximation
    doc.setFillColor(r, g, b);
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.5);

    // Approximate arc with small triangles
    const steps = Math.max(8, Math.round(angle / 0.1));
    const step = angle / steps;
    for (let j = 0; j < steps; j++) {
      const a1 = startAngle + j * step;
      const a2 = startAngle + (j + 1) * step;
      const x1 = x + Math.cos(a1) * radius;
      const y1 = y + Math.sin(a1) * radius;
      const x2 = x + Math.cos(a2) * radius;
      const y2 = y + Math.sin(a2) * radius;
      doc.triangle(x, y, x1, y1, x2, y2, "F");
    }

    startAngle = endAngle;
  });

  // Legend
  let legendY = y + radius + 6;
  const legendX = x - radius;
  doc.setFontSize(7);
  slices.forEach((slice, i) => {
    const color = slice.color || CHART_COLORS[i % CHART_COLORS.length];
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    doc.setFillColor(r, g, b);
    doc.rect(legendX, legendY - 2.5, 3, 3, "F");
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
    doc.text(`${slice.label}: ${slice.value} (${pct}%)`, legendX + 5, legendY);
    legendY += 4;
  });

  return legendY;
}

interface BarData {
  label: string;
  value: number;
  color?: string;
}

export function drawHorizontalBarChart(doc: jsPDF, data: BarData[], x: number, y: number, width: number, title?: string): number {
  if (data.length === 0) return y;
  const maxVal = Math.max(...data.map(d => d.value), 1);

  if (title) {
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.primary);
    doc.text(title, x, y);
    doc.setTextColor(0, 0, 0);
    y += 5;
  }

  const barHeight = 5;
  const labelWidth = 40;
  const barAreaWidth = width - labelWidth - 15;

  data.forEach((item, i) => {
    // Label
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    const truncLabel = item.label.length > 20 ? item.label.substring(0, 18) + "..." : item.label;
    doc.text(truncLabel, x, y + 3.5);

    // Bar
    const barWidth = (item.value / maxVal) * barAreaWidth;
    const color = item.color || CHART_COLORS[i % CHART_COLORS.length];
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    doc.setFillColor(r, g, b);
    doc.roundedRect(x + labelWidth, y, Math.max(barWidth, 1), barHeight, 1, 1, "F");

    // Value
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.text(String(item.value), x + labelWidth + barWidth + 2, y + 3.5);

    y += barHeight + 2;
  });

  return y + 2;
}

export function drawProgressBars(doc: jsPDF, items: { label: string; value: number; max: number; status?: string }[], x: number, y: number, width: number, title?: string): number {
  if (title) {
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.primary);
    doc.text(title, x, y);
    doc.setTextColor(0, 0, 0);
    y += 5;
  }

  const barHeight = 4;
  const labelWidth = 50;
  const barAreaWidth = width - labelWidth - 20;

  items.forEach((item) => {
    const pct = item.max > 0 ? Math.min((item.value / item.max) * 100, 100) : 0;
    const truncLabel = item.label.length > 25 ? item.label.substring(0, 23) + "..." : item.label;

    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    doc.text(truncLabel, x, y + 3);

    // Background
    doc.setFillColor(230, 230, 230);
    doc.roundedRect(x + labelWidth, y, barAreaWidth, barHeight, 1, 1, "F");

    // Fill
    const color = pct >= 80 ? COLORS.green : pct >= 50 ? COLORS.gold : COLORS.red;
    doc.setFillColor(...color);
    const fillWidth = (pct / 100) * barAreaWidth;
    if (fillWidth > 0) doc.roundedRect(x + labelWidth, y, fillWidth, barHeight, 1, 1, "F");

    // Percentage
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.text(`${Math.round(pct)}%`, x + labelWidth + barAreaWidth + 2, y + 3);

    y += barHeight + 3;
  });

  return y + 2;
}

export function addSummaryCards(doc: jsPDF, cards: { label: string; value: string | number; highlight?: boolean }[], x: number, y: number, width: number): number {
  const cardWidth = Math.min((width - 6) / cards.length, 45);
  const cardHeight = 16;

  cards.forEach((card, i) => {
    const cx = x + i * (cardWidth + 2);
    const bg = card.highlight ? COLORS.red : COLORS.primary;
    doc.setFillColor(...bg);
    doc.roundedRect(cx, y, cardWidth, cardHeight, 2, 2, "F");

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.white);
    doc.text(String(card.value), cx + cardWidth / 2, y + 7, { align: "center" });

    doc.setFontSize(6);
    doc.setFont("helvetica", "normal");
    doc.text(card.label, cx + cardWidth / 2, y + 12, { align: "center" });
  });

  doc.setTextColor(0, 0, 0);
  return y + cardHeight + 4;
}

export function drawStackedBarChart(doc: jsPDF, data: { label: string; values: number[]; }[], legends: string[], x: number, y: number, width: number, title?: string): number {
  if (data.length === 0) return y;

  if (title) {
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.primary);
    doc.text(title, x, y);
    doc.setTextColor(0, 0, 0);
    y += 5;
  }

  const maxVal = Math.max(...data.map(d => d.values.reduce((s, v) => s + v, 0)), 1);
  const barHeight = 5;
  const labelWidth = 40;
  const barAreaWidth = width - labelWidth - 5;

  data.forEach((item) => {
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    const truncLabel = item.label.length > 20 ? item.label.substring(0, 18) + "..." : item.label;
    doc.text(truncLabel, x, y + 3.5);

    let barX = x + labelWidth;
    item.values.forEach((val, vi) => {
      const segWidth = (val / maxVal) * barAreaWidth;
      if (segWidth > 0) {
        const color = CHART_COLORS[vi % CHART_COLORS.length];
        const r = parseInt(color.slice(1, 3), 16);
        const g = parseInt(color.slice(3, 5), 16);
        const b = parseInt(color.slice(5, 7), 16);
        doc.setFillColor(r, g, b);
        doc.rect(barX, y, segWidth, barHeight, "F");
        barX += segWidth;
      }
    });

    y += barHeight + 2;
  });

  // Legend
  y += 2;
  legends.forEach((legend, i) => {
    const color = CHART_COLORS[i % CHART_COLORS.length];
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    doc.setFillColor(r, g, b);
    doc.rect(x + i * 40, y, 3, 3, "F");
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    doc.text(legend, x + i * 40 + 5, y + 2.5);
  });

  return y + 6;
}

// ============== HIGH-LEVEL REPORT BUILDER ==============

export function buildReport(config: ReportConfig): { doc: jsPDF; y: number; pageWidth: number; margin: number } {
  const doc = createStandardDoc(config);
  const y = drawStandardHeader(doc, config);
  const pageWidth = doc.internal.pageSize.getWidth();
  return { doc, y, pageWidth, margin: 14 };
}

export function finalizeReport(doc: jsPDF, filename: string, userName?: string) {
  drawStandardFooter(doc, userName);
  doc.save(filename);
}

export function addTable(doc: jsPDF, startY: number, headers: string[], rows: (string | number | null | undefined)[][], margin = 14): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  autoTable(doc, {
    startY,
    head: [headers],
    body: rows.map(row => row.map(cell => (cell ?? "").toString())),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: COLORS.primary, textColor: COLORS.white, fontStyle: "bold", fontSize: 8 },
    alternateRowStyles: { fillColor: COLORS.lightGray },
    margin: { left: margin, right: margin },
    theme: "grid",
  });
  return (doc as any).lastAutoTable.finalY + 4;
}

export function addSection(doc: jsPDF, title: string, y: number, margin = 14): number {
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...COLORS.primary);
  doc.text(title, margin, y);
  doc.setTextColor(0, 0, 0);
  doc.setDrawColor(...COLORS.primary);
  doc.setLineWidth(0.3);
  doc.line(margin, y + 1.5, margin + doc.getTextWidth(title), y + 1.5);
  return y + 7;
}

export function addText(doc: jsPDF, text: string, y: number, margin = 14, fontSize = 9): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFontSize(fontSize);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(40, 40, 40);
  const lines = doc.splitTextToSize(text, pageWidth - margin * 2);
  doc.text(lines, margin, y);
  return y + lines.length * (fontSize * 0.45) + 3;
}

export function checkPageBreak(doc: jsPDF, y: number, needed: number, config: ReportConfig): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + needed > pageHeight - 20) {
    doc.addPage();
    return drawStandardHeader(doc, config);
  }
  return y;
}

// ============== RADAR CHART (Pure jsPDF) ==============

interface RadarAxis {
  label: string;
  value: number;
  max: number;
}

export function drawRadarChart(doc: jsPDF, axes: RadarAxis[], cx: number, cy: number, radius: number, title?: string, fillColor?: string): number {
  if (axes.length < 3) return cy;
  const n = axes.length;
  const angleStep = (2 * Math.PI) / n;
  const startAngle = -Math.PI / 2;

  if (title) {
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.primary);
    doc.text(title, cx, cy - radius - 6, { align: "center" });
    doc.setTextColor(0, 0, 0);
  }

  // Draw grid rings (3 levels)
  for (let level = 1; level <= 3; level++) {
    const r = (level / 3) * radius;
    doc.setDrawColor(210, 210, 210);
    doc.setLineWidth(0.15);
    for (let i = 0; i < n; i++) {
      const a1 = startAngle + i * angleStep;
      const a2 = startAngle + ((i + 1) % n) * angleStep;
      doc.line(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, cx + Math.cos(a2) * r, cy + Math.sin(a2) * r);
    }
  }

  // Draw axis lines and labels
  doc.setDrawColor(180, 180, 180);
  doc.setLineWidth(0.2);
  for (let i = 0; i < n; i++) {
    const angle = startAngle + i * angleStep;
    const ex = cx + Math.cos(angle) * radius;
    const ey = cy + Math.sin(angle) * radius;
    doc.line(cx, cy, ex, ey);

    // Label
    const lx = cx + Math.cos(angle) * (radius + 5);
    const ly = cy + Math.sin(angle) * (radius + 5);
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    const truncLabel = axes[i].label.length > 12 ? axes[i].label.substring(0, 10) + "…" : axes[i].label;
    const align = Math.abs(Math.cos(angle)) < 0.1 ? "center" : Math.cos(angle) > 0 ? "left" : "right";
    doc.text(truncLabel, lx, ly + 1, { align: align as any });
  }

  // Draw data polygon using triangles for fill
  const color = fillColor || "#1B4F72";
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);

  // Fill with semi-transparent triangles
  doc.setFillColor(r, g, b);
  doc.setGState(new (doc as any).GState({ opacity: 0.25 }));
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const angle = startAngle + i * angleStep;
    const pct = axes[i].max > 0 ? Math.min(axes[i].value / axes[i].max, 1) : 0;
    points.push({
      x: cx + Math.cos(angle) * radius * pct,
      y: cy + Math.sin(angle) * radius * pct,
    });
  }
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    doc.triangle(cx, cy, points[i].x, points[i].y, points[next].x, points[next].y, "F");
  }
  doc.setGState(new (doc as any).GState({ opacity: 1 }));

  // Draw data polygon outline
  doc.setDrawColor(r, g, b);
  doc.setLineWidth(0.6);
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    doc.line(points[i].x, points[i].y, points[next].x, points[next].y);
  }

  // Draw value dots
  doc.setFillColor(r, g, b);
  points.forEach(p => {
    doc.circle(p.x, p.y, 1, "F");
  });

  doc.setTextColor(0, 0, 0);
  return cy + radius + 12;
}

// ============== LINE CHART (Pure jsPDF) ==============

interface LinePoint {
  label: string;
  value: number;
}

export function drawLineChart(doc: jsPDF, series: { name: string; points: LinePoint[]; color?: string }[], x: number, y: number, width: number, height: number, title?: string): number {
  if (series.length === 0 || series[0].points.length === 0) return y;

  if (title) {
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.primary);
    doc.text(title, x, y);
    doc.setTextColor(0, 0, 0);
    y += 5;
  }

  const allValues = series.flatMap(s => s.points.map(p => p.value));
  const maxVal = Math.max(...allValues, 1);
  const minVal = Math.min(...allValues, 0);
  const range = maxVal - minVal || 1;

  const chartX = x + 12;
  const chartW = width - 16;
  const chartY = y;
  const chartH = height;

  // Y axis
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.2);
  doc.line(chartX, chartY, chartX, chartY + chartH);
  doc.line(chartX, chartY + chartH, chartX + chartW, chartY + chartH);

  // Y axis labels (3 levels)
  doc.setFontSize(6);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120, 120, 120);
  for (let i = 0; i <= 2; i++) {
    const val = minVal + (range * (2 - i)) / 2;
    const ly = chartY + (i / 2) * chartH;
    doc.text(String(Math.round(val)), chartX - 2, ly + 1, { align: "right" });
    doc.setDrawColor(230, 230, 230);
    doc.line(chartX, ly, chartX + chartW, ly);
  }

  // X axis labels
  const numPoints = series[0].points.length;
  const stepX = chartW / Math.max(numPoints - 1, 1);

  doc.setFontSize(6);
  series[0].points.forEach((p, i) => {
    const px = chartX + i * stepX;
    const truncLabel = p.label.length > 6 ? p.label.substring(0, 5) : p.label;
    doc.text(truncLabel, px, chartY + chartH + 4, { align: "center" });
  });

  // Draw lines
  series.forEach((s, si) => {
    const color = s.color || CHART_COLORS[si % CHART_COLORS.length];
    const cr = parseInt(color.slice(1, 3), 16);
    const cg = parseInt(color.slice(3, 5), 16);
    const cb = parseInt(color.slice(5, 7), 16);
    doc.setDrawColor(cr, cg, cb);
    doc.setLineWidth(0.7);

    const pts = s.points.map((p, i) => ({
      x: chartX + i * stepX,
      y: chartY + chartH - ((p.value - minVal) / range) * chartH,
    }));

    for (let i = 0; i < pts.length - 1; i++) {
      doc.line(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
    }

    // Dots
    doc.setFillColor(cr, cg, cb);
    pts.forEach(p => doc.circle(p.x, p.y, 0.8, "F"));
  });

  // Legend
  let legendY = chartY + chartH + 8;
  if (series.length > 1) {
    series.forEach((s, si) => {
      const color = s.color || CHART_COLORS[si % CHART_COLORS.length];
      const cr = parseInt(color.slice(1, 3), 16);
      const cg = parseInt(color.slice(3, 5), 16);
      const cb = parseInt(color.slice(5, 7), 16);
      doc.setFillColor(cr, cg, cb);
      doc.rect(x + si * 40, legendY, 3, 3, "F");
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(60, 60, 60);
      doc.text(s.name, x + si * 40 + 5, legendY + 2.5);
    });
    legendY += 5;
  }

  doc.setTextColor(0, 0, 0);
  return legendY + 2;
}

export { COLORS, CHART_COLORS };
