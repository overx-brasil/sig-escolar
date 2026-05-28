/**
 * ============================================================================
 * GERADOR DE LAUDO TÉCNICO MRV (Premium)
 * ============================================================================
 * Gera PDFs profissionais com validade jurídica e design premium.
 * Conforme ISO 14064-1 e SBCE.
 */

import jsPDF from "jspdf";
import { TechnicalReportTemplate } from "../../rt-signature/LaudTemplate";

export class MRVReportGenerator {
  static async generatePremiumPDF(data: TechnicalReportTemplate, protocol: string) {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    const primaryColor = "#059669"; // Emerald 600
    const secondaryColor = "#0f172a"; // Slate 900
    const accentColor = "#f59e0b"; // Amber 500

    // --- CABEÇALHO ---
    doc.setFillColor(secondaryColor);
    doc.rect(0, 0, 210, 40, "F");
    
    doc.setTextColor("#ffffff");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("LAUDO TÉCNICO AMBIENTAL", 15, 20);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`PROTOCOLO MRV: ${protocol}`, 15, 30);
    doc.text(`DATA DE EMISSÃO: ${new Date().toLocaleDateString('pt-BR')}`, 150, 30);

    // --- INFO ORGANIZAÇÃO ---
    doc.setTextColor(secondaryColor);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(data.header.organization.toUpperCase(), 15, 55);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Ano Base de Inventário: ${data.header.academicYear}`, 15, 62);

    // --- DIVISOR ---
    doc.setDrawColor(primaryColor);
    doc.setLineWidth(0.5);
    doc.line(15, 70, 195, 70);

    // --- RESUMO DE EMISSÕES ---
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("1. RESUMO EXECUTIVO DE EMISSÕES (tCO2e)", 15, 80);

    // Grid de KPI
    this.drawMetricCard(doc, 15, 85, "TOTAL GEE", data.inventorySummary.totalEmissionsCo2e.toFixed(2), primaryColor);
    this.drawMetricCard(doc, 75, 85, "ESCOPO 1", data.inventorySummary.scope1.toFixed(2), "#10b981");
    this.drawMetricCard(doc, 135, 85, "ESCOPO 2", data.inventorySummary.scope2.toFixed(2), accentColor);

    // --- METODOLOGIA ---
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("2. METODOLOGIA E CONFORMIDADE TÉCNICA", 15, 125);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const methodText = [
      `Metodologia de Cálculo: ${data.methodology.protocol}`,
      `Referência Global Warming Potential (GWP): ${data.methodology.gwpHorizon}`,
      `Ano de Referência (Baseline): ${data.methodology.baseYear}`,
      "",
      "Este inventário foi elaborado seguindo as diretrizes do GHG Protocol Brasil e da ISO 14064-1, ",
      "garantindo que os dados coletados passem por validação cruzada com fontes oficiais (ANEEL/ANP)."
    ];
    doc.text(methodText, 15, 135);

    // --- ASSINATURA TÉCNICA (O mais importante para credibilidade) ---
    const signY = 210;
    doc.setFillColor("#f8fafc");
    doc.rect(15, signY, 180, 50, "F");
    doc.setDrawColor("#e2e8f0");
    doc.rect(15, signY, 180, 50, "S");

    doc.setTextColor(secondaryColor);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("ASSINATURA DIGITAL DO RESPONSÁVEL TÉCNICO", 25, signY + 10);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Nome: ${data.rtSignature.name}`, 25, signY + 20);
    doc.text(`Registro: CREA ${data.rtSignature.crea}`, 25, signY + 27);
    
    doc.setFontSize(8);
    doc.setTextColor("#64748b");
    doc.text(`HASH SHA-256: ${data.rtSignature.digitalHash}`, 25, signY + 37);
    doc.text(`SELO TEMPORAL: ${data.rtSignature.timestamp}`, 25, signY + 43);

    // QR Code Placeholder (Simulação visual)
    doc.setFillColor(secondaryColor);
    doc.rect(160, signY + 5, 30, 30, "F");
    doc.setTextColor("#ffffff");
    doc.setFontSize(6);
    doc.text("VERIFICAR", 168, signY + 38);

    // --- COMPENSAÇÃO E NEUTRALIDADE ---
    if (data.offsetSummary) {
      const offsetSectionY = 165;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("3. ESTRATÉGIA DE COMPENSAÇÃO E NEUTRALIDADE", 15, offsetSectionY);
      
      const isNeutral = data.offsetSummary.isNeutralized;
      doc.setFillColor(isNeutral ? "#f0fdf4" : "#fffbeb");
      doc.roundedRect(15, offsetSectionY + 5, 180, 20, 2, 2, "F");
      
      doc.setTextColor(isNeutral ? "#166534" : "#92400e");
      doc.setFontSize(10);
      doc.text(
        `Total Compensado via Marketplace: ${data.offsetSummary.totalOffset.toFixed(2)} tCO2e`, 
        25, offsetSectionY + 14
      );
      
      if (isNeutral) {
        doc.setFont("helvetica", "bold");
        doc.text("STATUS: NEUTRALIDADE ALCANÇADA (NET ZERO SCHOOL)", 120, offsetSectionY + 14);
      }
    }

    // --- RODAPÉ ---
    doc.setTextColor("#94a3b8");
    doc.setFontSize(8);
    doc.text("SigEscolar V2.0 - Módulo ESG Intelligence - Santa Quitéria", 105, 290, { align: "center" });

    return doc;
  }

  /**
   * Gera o Termo de Compromisso de Compensação (Marketplace)
   */
  static async generateCompensationTerm(data: CompensationCommitmentTemplate) {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    const primaryColor = "#0d9488"; // Teal 600
    const secondaryColor = "#0f172a"; // Slate 900

    // --- CABEÇALHO ---
    doc.setFillColor(secondaryColor);
    doc.rect(0, 0, 210, 40, "F");
    
    doc.setTextColor("#ffffff");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("TERMO DE COMPROMISSO DE COMPENSAÇÃO", 15, 20);
    
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("CONFORME LEI 15.042/2024 (MERCADO DE CARBONO)", 15, 30);

    // --- CONTEÚDO ---
    doc.setTextColor(secondaryColor);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("1. IDENTIFICAÇÃO DA ENTIDADE COMPENSADORA", 15, 55);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Unidade Escolar / Rede: ${data.schoolName}`, 15, 65);
    doc.text(`Data do Compromisso: ${data.commitmentDate}`, 15, 72);

    doc.setFont("helvetica", "bold");
    doc.text("2. PROJETO DE COMPENSAÇÃO SELECIONADO", 15, 85);
    
    doc.setFont("helvetica", "normal");
    doc.text(`Título do Projeto: ${data.projectName}`, 15, 95);
    doc.text(`Categoria: ${data.projectCategory}`, 15, 102);
    doc.text(`Valor do Investimento: ${data.investmentValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`, 15, 109);

    // --- QUADRO DE IMPACTO ---
    doc.setFillColor("#f0fdfa");
    doc.roundedRect(15, 120, 180, 30, 3, 3, "F");
    doc.setDrawColor(primaryColor);
    doc.roundedRect(15, 120, 180, 30, 3, 3, "S");

    doc.setTextColor(primaryColor);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("QUANTIDADE DE CARBONO A SER COMPENSADO", 25, 130);
    
    doc.setFontSize(16);
    doc.text(`${data.totalToOffset.toFixed(2)} tCO2e`, 25, 142);

    // --- TEXTO LEGAL ---
    doc.setTextColor(secondaryColor);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    const legalText = doc.splitTextToSize(
      "Por meio deste documento, a entidade acima identificada manifesta formalmente seu compromisso com a compensação de emissões de gases de efeito estufa (GEE) através do projeto selecionado no Marketplace ESG. " +
      "Este processo atende às diretrizes de integridade ambiental e transparência do SIGESCOLAR, visando a neutralidade climática da rede de ensino.",
      180
    );
    doc.text(legalText, 15, 165);

    // --- ASSINATURA ---
    const signY = 220;
    doc.setDrawColor("#e2e8f0");
    doc.line(15, signY, 95, signY);
    doc.line(115, signY, 195, signY);

    doc.setFontSize(8);
    doc.text("ASSINATURA DO GESTOR ESCOLAR", 15, signY + 5);
    doc.text(`${data.rtName} (RT)`, 115, signY + 5);
    doc.text(`CREA ${data.rtCrea}`, 115, signY + 10);

    doc.setTextColor("#94a3b8");
    doc.setFontSize(7);
    doc.text(`AUTENTICIDADE: ${data.digitalHash}`, 15, 280);

    return doc;
  }

  private static drawMetricCard(doc: jsPDF, x: number, y: number, label: string, value: string, color: string) {
    doc.setFillColor(color);
    doc.roundedRect(x, y, 55, 25, 3, 3, "F");
    
    doc.setTextColor("#ffffff");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(label, x + 5, y + 8);
    
    doc.setFontSize(14);
    doc.text(value, x + 5, y + 18);
  }
}
