import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { drawStandardHeader, drawStandardFooter, COLORS } from "@/lib/pdfReportGenerator";

interface PdfReportOptions {
  title: string;
  subtitle?: string;
  headers: string[];
  rows: (string | number | null | undefined)[][];
  filename: string;
  orientation?: "portrait" | "landscape";
  summary?: { label: string; value: string | number }[];
}

export function exportToPdf({
  title,
  subtitle,
  headers,
  rows,
  filename,
  orientation = "portrait",
  summary,
}: PdfReportOptions) {
  const doc = new jsPDF({ orientation, unit: "mm", format: "a4" });

  let startY = drawStandardHeader(doc, { title, subtitle, filename });

  // Summary cards
  if (summary?.length) {
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    const summaryText = summary.map((s) => `${s.label}: ${s.value}`).join("   |   ");
    doc.text(summaryText, 14, startY);
    startY += 6;
  }

  // Table
  autoTable(doc, {
    startY,
    head: [headers],
    body: rows.map((row) => row.map((cell) => (cell ?? "").toString())),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: {
      fillColor: COLORS.primary,
      textColor: COLORS.white,
      fontStyle: "bold",
      fontSize: 8,
    },
    alternateRowStyles: { fillColor: COLORS.lightGray },
    margin: { left: 14, right: 14 },
    theme: "grid",
  });

  drawStandardFooter(doc);
  doc.save(filename);
}
