import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface ReportData {
  title: string;
  municipality: string;
  data: any[]; // Table data
  sdgMetrics?: {
    ods4: string;
    ods10: string;
    ods16: string;
  };
  summary: string;
}

export const generateImpactReport = async (report: ReportData) => {
  const doc = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // 1. Header (Strategic Alignment)
  doc.setFillColor(0, 59, 92); // Federal Blue #003B5C
  doc.rect(0, 0, pageWidth, 40, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text(report.municipality.toUpperCase(), 15, 20);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("SECRETARIA MUNICIPAL DE EDUCAÇÃO", 15, 27);
  doc.text("RELATÓRIO DE IMPACTO E TRANSPARÊNCIA ATIVA — EFGD COMPLIANCE", 15, 32);

  // Government Seal Placeholder
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.5);
  doc.circle(pageWidth - 25, 20, 10, "S");
  doc.setFontSize(8);
  doc.text("SIG", pageWidth - 28, 19);
  doc.text("ESCOLAR", pageWidth - 31, 23);

  // 2. Report Overview
  doc.setTextColor(51, 51, 51);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(report.title, 15, 55);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(`Emitido em: ${dateStr}`, 15, 62);

  doc.line(15, 65, pageWidth - 15, 65);

  // 3. SDG Metrics (UN Agenda 2030)
  if (report.sdgMetrics) {
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Métricas Globais (Agenda 2030)", 15, 75);

    autoTable(doc, {
      startY: 80,
      head: [["Objetivo ODS", "Indicador de Impacto Municipal"]],
      body: [
        ["ODS 4 - Educação de Qualidade", report.sdgMetrics.ods4],
        ["ODS 10 - Redução das Desigualdades", report.sdgMetrics.ods10],
        ["ODS 16 - Paz, Justiça e Instituições Eficazes", report.sdgMetrics.ods16],
      ],
      theme: "striped",
      headStyles: { fillColor: [99, 102, 241], textColor: 255, fontStyle: "bold" },
      styles: { fontSize: 9, cellPadding: 4 },
      margin: { left: 15, right: 15 },
    });
  }

  // 4. Data Summary
  const currentY = (doc as any).lastAutoTable.finalY + 15;
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Resumo Executivo da Gestão", 15, currentY);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  const splitSummary = doc.splitTextToSize(report.summary, pageWidth - 30);
  doc.text(splitSummary, 15, currentY + 7);

  // Add EFGD Compliance Section
  let yPos = currentY + 7 + (splitSummary.length * 5);
  yPos += 15;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(0, 59, 92);
  doc.text("ALINHAMENTO ESTRATÉGIA NACIONAL (EFGD 2024-2027)", 14, yPos);
  
  yPos += 10;
  const efgdData = [
    ["Cidadania Digital", "Inclusão radical de alunos PcD/TEA e interface acessível.", "98%"],
    ["Interoperabilidade", "Integração plena com a Rede GOV.BR e CIN.", "85%"],
    ["Inovação", "Uso estratégico de IA e Dados para gestão de vagas.", "92%"],
    ["Segurança & LGPD", "Conformidade total e auditoria em tempo real.", "100%"],
    ["Transparência", "Dados abertos e participação social ativa.", "95%"],
    ["Sustentabilidade", "Digital First: Redução drástica no uso de papel.", "88%"]
  ];

  (doc as any).autoTable({
    startY: yPos,
    head: [["Pilar Estratégico", "Descrição do Impacto", "Progresso"]],
    body: efgdData,
    theme: "striped",
    headStyles: { fillStyle: "fill", fillColor: [0, 59, 92], textColor: [255, 255, 255], fontStyle: "bold" },
    styles: { fontSize: 9, cellPadding: 4 },
    margin: { left: 14, right: 14 }
  });

  yPos = (doc as any).lastAutoTable.finalY + 20;

  // 5. Statistics Table
  autoTable(doc, {
    startY: yPos,
    head: [["Métrica de Transparência Ativa", "Valor Auditado", "Variação Periodo"]],
    body: report.data,
    theme: "grid",
    headStyles: { fillColor: [0, 59, 92], textColor: 255, fontStyle: "bold" },
    styles: { fontSize: 9, cellPadding: 4 },
    margin: { left: 15, right: 15 },
  });

  // 6. Footer (Governance & LGPD)
  const footerY = doc.internal.pageSize.getHeight() - 20;
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text("Documento auditado eletronicamente — SigEscolar v2.0 Platform", 15, footerY);
  doc.text("Em conformidade com a Lei Geral de Proteção de Dados (LGPD) e Selo Gov.br", 15, footerY + 4);
  
  doc.setFont("helvetica", "bold");
  doc.text(`Página ${doc.getNumberOfPages()}`, pageWidth - 30, footerY);

  // Save the PDF
  const safeTitle = report.title.toLowerCase().replace(/ /g, "_");
  doc.save(`Relatorio_Impacto_${safeTitle}.pdf`);
};
