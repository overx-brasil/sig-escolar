import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { drawStandardHeader, drawStandardFooter, COLORS } from "@/lib/pdfReportGenerator";

interface ComplianceRow {
  school_id: string;
  law_key: string;
  obligation_key: string;
  obligation_label: string;
  status: string;
  evidence_note: string | null;
  responsible_name: string | null;
  updated_at: string | null;
  schools: { name: string };
}

interface School {
  id: string;
  name: string;
}

interface LawDef {
  key: string;
  title: string;
  obligations: { key: string; label: string }[];
}

const STATUS_LABELS: Record<string, string> = {
  nao_iniciado: "Nao Iniciado",
  em_andamento: "Em Andamento",
  implementado: "Implementado",
  nao_aplicavel: "N/A",
};

const STATUS_COLORS: Record<string, [number, number, number]> = {
  nao_iniciado: [231, 76, 60],
  em_andamento: [201, 149, 43],
  implementado: [29, 185, 84],
  nao_aplicavel: [150, 150, 150],
};

export function generateCompliancePdf(
  complianceData: ComplianceRow[],
  schools: School[],
  laws: LawDef[]
) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  let y = drawStandardHeader(doc, {
    title: "Relatorio de Conformidade Legal - Saude Mental Escolar",
    subtitle: "Apresentacao ao Conselho Municipal de Educacao",
    filename: "conformidade_saude_mental.pdf",
    orientation: "landscape",
  });

  // ---------- Executive summary ----------
  y += 4;
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...COLORS.primary);
  doc.text("Resumo Executivo", 14, y);
  y += 6;

  const summaryCards: { law: string; pct: number; compliant: number; total: number }[] = [];

  for (const law of laws) {
    let compliant = 0;
    for (const school of schools) {
      const allDone = law.obligations.every((ob) => {
        const rec = complianceData.find(
          (r) => r.school_id === school.id && r.law_key === law.key && r.obligation_key === ob.key
        );
        return rec && (rec.status === "implementado" || rec.status === "nao_aplicavel");
      });
      if (allDone && complianceData.some((r) => r.school_id === school.id && r.law_key === law.key)) {
        compliant++;
      }
    }
    const pct = schools.length > 0 ? Math.round((compliant / schools.length) * 100) : 0;
    summaryCards.push({ law: law.title, pct, compliant, total: schools.length });
  }

  // Draw summary boxes
  const boxW = (pageWidth - 28 - 12) / 4;
  summaryCards.forEach((card, i) => {
    const bx = 14 + i * (boxW + 4);
    const color = card.pct >= 75 ? COLORS.green : card.pct >= 40 ? COLORS.gold : COLORS.red;

    doc.setDrawColor(...color);
    doc.setLineWidth(0.8);
    doc.roundedRect(bx, y, boxW, 20, 2, 2, "S");

    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.primary);
    const titleLines = doc.splitTextToSize(card.law, boxW - 6);
    doc.text(titleLines[0] || "", bx + 3, y + 5);

    doc.setFontSize(16);
    doc.setTextColor(...color);
    doc.text(`${card.pct}%`, bx + boxW - 3, y + 14, { align: "right" });

    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...COLORS.gray);
    doc.text(`${card.compliant}/${card.total} escolas`, bx + 3, y + 16);
  });

  y += 28;

  // ---------- Detailed tables per law ----------
  for (const law of laws) {
    // Check if we need a new page
    if (y > doc.internal.pageSize.getHeight() - 40) {
      doc.addPage();
      y = drawStandardHeader(doc, {
        title: "Relatorio de Conformidade Legal - Saude Mental Escolar",
        filename: "conformidade_saude_mental.pdf",
        orientation: "landscape",
      });
      y += 4;
    }

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.primary);
    doc.text(law.title, 14, y);
    y += 5;

    // Build table rows
    const headers = ["Escola", ...law.obligations.map((o) => {
      return o.label.length > 25 ? o.label.slice(0, 25) + "..." : o.label;
    }), "% Conf."];

    const rows: string[][] = [];

    for (const school of schools) {
      const cols: string[] = [school.name];
      let implemented = 0;

      for (const ob of law.obligations) {
        const rec = complianceData.find(
          (r) => r.school_id === school.id && r.law_key === law.key && r.obligation_key === ob.key
        );
        const status = rec?.status ?? "nao_iniciado";
        cols.push(STATUS_LABELS[status] ?? "Nao Iniciado");
        if (status === "implementado" || status === "nao_aplicavel") implemented++;
      }

      const pct = Math.round((implemented / law.obligations.length) * 100);
      cols.push(`${pct}%`);
      rows.push(cols);
    }

    // Sort by % descending
    rows.sort((a, b) => {
      const pctA = parseInt(a[a.length - 1]);
      const pctB = parseInt(b[b.length - 1]);
      return pctB - pctA;
    });

    autoTable(doc, {
      startY: y,
      head: [headers],
      body: rows,
      styles: { fontSize: 6.5, cellPadding: 1.5 },
      headStyles: {
        fillColor: COLORS.primary,
        textColor: COLORS.white,
        fontStyle: "bold",
        fontSize: 6.5,
      },
      columnStyles: {
        0: { cellWidth: 40 },
      },
      alternateRowStyles: { fillColor: COLORS.lightGray },
      margin: { left: 14, right: 14 },
      theme: "grid",
      didParseCell: (data) => {
        if (data.section === "body" && data.column.index > 0 && data.column.index < headers.length - 1) {
          const val = String(data.cell.raw);
          if (val === "Implementado") {
            data.cell.styles.textColor = STATUS_COLORS.implementado;
            data.cell.styles.fontStyle = "bold";
          } else if (val === "Em Andamento") {
            data.cell.styles.textColor = STATUS_COLORS.em_andamento;
            data.cell.styles.fontStyle = "bold";
          } else if (val === "Nao Iniciado") {
            data.cell.styles.textColor = STATUS_COLORS.nao_iniciado;
            data.cell.styles.fontStyle = "bold";
          }
        }
        // Color the % column
        if (data.section === "body" && data.column.index === headers.length - 1) {
          const pctVal = parseInt(String(data.cell.raw));
          if (pctVal >= 75) data.cell.styles.textColor = STATUS_COLORS.implementado;
          else if (pctVal >= 40) data.cell.styles.textColor = STATUS_COLORS.em_andamento;
          else data.cell.styles.textColor = STATUS_COLORS.nao_iniciado;
          data.cell.styles.fontStyle = "bold";
        }
      },
    });

    y = (doc as any).lastAutoTable?.finalY + 8 || y + 30;
  }

  // ---------- Legend page ----------
  if (y > doc.internal.pageSize.getHeight() - 50) {
    doc.addPage();
    y = 20;
  }

  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...COLORS.primary);
  doc.text("Legenda de Status", 14, y);
  y += 5;

  const legendItems = [
    { label: "Implementado", color: STATUS_COLORS.implementado, desc: "Obrigacao legal cumprida com evidencias registradas" },
    { label: "Em Andamento", color: STATUS_COLORS.em_andamento, desc: "Implementacao em progresso" },
    { label: "Nao Iniciado", color: STATUS_COLORS.nao_iniciado, desc: "Obrigacao ainda nao abordada pela escola" },
    { label: "N/A", color: STATUS_COLORS.nao_aplicavel, desc: "Nao aplicavel a esta escola" },
  ];

  for (const item of legendItems) {
    doc.setFillColor(...item.color);
    doc.circle(18, y - 1, 2, "F");
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 30, 30);
    doc.text(item.label, 22, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...COLORS.gray);
    doc.text(` - ${item.desc}`, 22 + doc.getTextWidth(item.label) + 1, y);
    y += 5;
  }

  y += 5;
  doc.setFontSize(7);
  doc.setTextColor(...COLORS.gray);
  doc.text("Documento gerado pelo SigEscolar - Confidencial - LGPD", 14, y);
  doc.text(`Leis monitoradas: ${laws.map((l) => l.title).join(", ")}`, 14, y + 4);

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    drawStandardFooter(doc);
  }

  doc.save("relatorio_conformidade_saude_mental.pdf");
}
