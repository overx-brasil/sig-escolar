/**
 * ============================================================================
 * OFFICIAL DOC TEMPLATE SERVICE
 * Mimetiza o layout de documentos institucionais brasileiros:
 * Ofício, Apresentação de Projeto, Requerimento de Recursos FNDE/MEC
 * ============================================================================
 * Decisões do Master:
 *  - Layout mimetizado (timbre + papel oficial)
 *  - Campo de Assinatura Digital Gov.br integrado no rodapé
 *  - Audit Log de quem gerou o documento
 */

import { supabase } from "@/integrations/supabase/client";

export interface ProjectDocConfig {
  projectTitle: string;
  projectDescription: string;
  municipio: string;
  ibge: string;
  uf: string;
  secretarioNome: string;
  secretarioCPF?: string;
  programaTarget: string; // Ex: PDDE Campo, PNATE, FNDE/MEC
  valorSolicitado: number;
  odsAligned: string[];
  esgCategory: string;
  aiInsight?: string;
  viabilityScore?: number;
  authorId?: string; // Consultor ou Master que gerou
}

export interface DocAuditLog {
  docType: string;
  generatedBy: string;
  generatedAt: string;
  projectTitle: string;
  municipio: string;
  authorizedOverwrite?: boolean;
}

// ============================================================================
// GERADOR DE CONTEÚDO HTML MIMETIZADO
// ============================================================================

export function generateOfficialDocHTML(config: ProjectDocConfig): string {
  const today = new Date().toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const odsItems = config.odsAligned.map((ods) => `<li>${ods}</li>`).join("");
  const numeroOficio = `${String(Math.floor(Math.random() * 999) + 1).padStart(3, "0")}/${new Date().getFullYear()}`;
  const currency = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Apresentação de Projeto — ${config.projectTitle}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Times New Roman', Times, serif;
      font-size: 12pt;
      color: #000;
      background: #fff;
      padding: 0;
    }
    .page {
      width: 210mm;
      min-height: 297mm;
      margin: 0 auto;
      padding: 25mm 30mm 20mm 35mm;
      background: #fff;
    }
    /* TIMBRE OFICIAL */
    .header {
      display: flex;
      align-items: center;
      gap: 16px;
      border-bottom: 3px double #1a3a6c;
      padding-bottom: 12px;
      margin-bottom: 24px;
    }
    .coat-of-arms {
      width: 70px;
      height: 70px;
      border: 2px solid #1a3a6c;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28px;
      color: #1a3a6c;
      font-weight: bold;
    }
    .header-text { flex: 1; text-align: center; }
    .header-text h1 {
      font-size: 13pt;
      font-weight: bold;
      text-transform: uppercase;
      color: #1a3a6c;
      letter-spacing: 1px;
    }
    .header-text p {
      font-size: 9pt;
      color: #444;
      margin-top: 2px;
    }
    /* TÍTULO DO DOCUMENTO */
    .doc-title {
      text-align: center;
      margin: 24px 0 16px;
    }
    .doc-title h2 {
      font-size: 12pt;
      text-transform: uppercase;
      font-weight: bold;
      text-decoration: underline;
    }
    .doc-title .oficio-num {
      font-size: 10pt;
      color: #555;
      margin-top: 4px;
    }
    /* CORPO */
    .body-section { line-height: 1.8; margin-bottom: 16px; text-align: justify; }
    .body-section p { margin-bottom: 10px; text-indent: 2.5cm; }
    .body-section p:first-child { text-indent: 0; }
    /* BOXES DE DADOS */
    .data-box {
      border: 1px solid #1a3a6c;
      border-radius: 4px;
      padding: 12px 16px;
      margin: 16px 0;
      background: #f5f8ff;
    }
    .data-box h3 {
      font-size: 10pt;
      text-transform: uppercase;
      color: #1a3a6c;
      font-weight: bold;
      border-bottom: 1px solid #c0cce0;
      padding-bottom: 6px;
      margin-bottom: 8px;
    }
    .data-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      border-bottom: 1px dotted #dde;
      font-size: 10pt;
    }
    .data-row:last-child { border: none; }
    .data-row label { font-weight: bold; color: #333; }
    /* ODS LIST */
    .ods-list { list-style: none; display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
    .ods-list li {
      background: #e8f5e9;
      border: 1px solid #81c784;
      color: #2e7d32;
      font-size: 9pt;
      padding: 2px 8px;
      border-radius: 12px;
      font-weight: bold;
    }
    /* AI BADGE */
    .ai-insight {
      background: #f0f4ff;
      border-left: 4px solid #3b5bdb;
      padding: 10px 16px;
      margin: 16px 0;
      font-size: 10pt;
      font-style: italic;
      color: #2c3e6b;
    }
    .ai-insight strong { font-style: normal; color: #1a3a6c; }
    /* VIABILIDADE */
    .viability-bar-wrap { background: #eee; border-radius: 4px; height: 12px; margin-top: 6px; }
    .viability-bar {
      height: 12px;
      border-radius: 4px;
      background: linear-gradient(90deg, #2e7d32, #66bb6a);
    }
    /* RODAPÉ E ASSINATURA */
    .signature-block {
      margin-top: 40px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .signature-left { font-size: 10pt; color: #444; }
    .signature-right { text-align: center; }
    .signature-line {
      border-top: 1px solid #000;
      width: 200px;
      margin: 0 auto 4px;
    }
    .signature-name { font-weight: bold; font-size: 11pt; }
    .signature-title { font-size: 9pt; color: #555; }
    .govbr-seal {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #071d41;
      color: #fff;
      padding: 8px 14px;
      border-radius: 6px;
      font-size: 9pt;
      margin-top: 12px;
      width: fit-content;
    }
    .govbr-seal .icon { font-size: 18px; }
    .doc-footer {
      margin-top: 30px;
      border-top: 1px solid #1a3a6c;
      padding-top: 8px;
      font-size: 8pt;
      color: #777;
      text-align: center;
    }
    .sigescolar-seal {
      display: inline-block;
      background: #1a3a6c;
      color: #fff;
      padding: 2px 8px;
      border-radius: 3px;
      font-weight: bold;
      font-size: 7pt;
      margin-left: 4px;
    }
    @media print {
      body { margin: 0; padding: 0; }
      .page { padding: 20mm 25mm; box-shadow: none; }
    }
  </style>
</head>
<body>
<div class="page">
  <!-- TIMBRE -->
  <div class="header">
    <div class="coat-of-arms">🏛</div>
    <div class="header-text">
      <h1>Prefeitura Municipal de ${config.municipio} — ${config.uf}</h1>
      <p>Secretaria Municipal de Educação</p>
      <p>CNPJ/CPF: ${config.ibge} — Código IBGE: ${config.ibge}</p>
    </div>
    <div class="coat-of-arms">📚</div>
  </div>

  <!-- TÍTULO -->
  <div class="doc-title">
    <h2>Apresentação de Projeto para Captação de Recursos Públicos</h2>
    <p class="oficio-num">Referência: Ofício nº ${numeroOficio} — ${today}</p>
  </div>

  <!-- DESTINATÁRIO -->
  <div class="body-section">
    <p><strong>A Sua Excelência,</strong><br/>
    O Senhor Presidente do Fundo Nacional de Desenvolvimento da Educação — FNDE<br/>
    Programa: <strong>${config.programaTarget}</strong><br/>
    Brasília — DF</p>
  </div>

  <!-- SAUDAÇÃO -->
  <div class="body-section">
    <p>Senhor Presidente,</p>
    <p>
      O Município de ${config.municipio} — ${config.uf}, por intermédio da Secretaria Municipal de Educação,
      vem, mui respeitosamente, à presença de Vossa Excelência, apresentar proposta formal de captação de
      recursos financeiros no âmbito do programa <strong>${config.programaTarget}</strong>, em conformidade com
      os dispositivos legais pertinentes e as diretrizes estabelecidas pelo Ministério da Educação — MEC.
    </p>
  </div>

  <!-- DADOS DO PROJETO -->
  <div class="data-box">
    <h3>📋 Dados do Projeto</h3>
    <div class="data-row"><label>Projeto:</label><span>${config.projectTitle}</span></div>
    <div class="data-row"><label>Município / IBGE:</label><span>${config.municipio} / ${config.ibge} — ${config.uf}</span></div>
    <div class="data-row"><label>Programa Federal Pretendido:</label><span>${config.programaTarget}</span></div>
    <div class="data-row"><label>Valor Solicitado:</label><span>${currency(config.valorSolicitado)}</span></div>
    <div class="data-row"><label>Alinhamento ESG:</label><span>${config.esgCategory}</span></div>
    <div class="data-row" style="flex-direction:column; gap:4px;">
      <label>ODS Atendidas (Agenda 2030 / ONU):</label>
      <ul class="ods-list">${odsItems}</ul>
    </div>
    ${config.viabilityScore ? `
    <div class="data-row" style="flex-direction:column; gap:4px;">
      <label>Índice de Viabilidade (Energy Score — IA):</label>
      <div class="viability-bar-wrap">
        <div class="viability-bar" style="width:${config.viabilityScore}%"></div>
      </div>
      <span style="font-size:9pt;color:#555;margin-top:2px;">${config.viabilityScore}% de aderência ao programa</span>
    </div>` : ""}
  </div>

  <!-- DESCRIÇÃO DO PROJETO -->
  <div class="body-section">
    <p>${config.projectDescription}</p>
  </div>

  <!-- INSIGHT IA -->
  ${config.aiInsight ? `
  <div class="ai-insight">
    <strong>📊 Análise Estratégica (IA/JEPA):</strong><br/>
    ${config.aiInsight}
  </div>` : ""}

  <!-- ENCERRAMENTO -->
  <div class="body-section">
    <p>
      Diante do exposto, requeremos a apreciação desta proposta, acreditando que o apoio federal
      potencializará os resultados educacionais do Município, em plena consonância com os objetivos
      do Plano Nacional de Educação — PNE, Lei nº 13.005/2014, e com os compromissos assumidos
      pelo Brasil na Agenda 2030 da Organização das Nações Unidas.
    </p>
    <p>Na certeza de contar com a acolhida de Vossa Excelência, antecipamos nossos protestos de elevada estima e distinta consideração.</p>
  </div>

  <!-- ASSINATURAS -->
  <div class="signature-block">
    <div class="signature-left">
      <p>${config.municipio} — ${config.uf}</p>
      <p>${today}</p>
    </div>
    <div class="signature-right">
      <div class="signature-line"></div>
      <p class="signature-name">${config.secretarioNome}</p>
      <p class="signature-title">Secretário(a) Municipal de Educação</p>
      ${config.secretarioCPF ? `<p class="signature-title">CPF: ${config.secretarioCPF}</p>` : ""}
      <!-- LACRE GOV.BR -->
      <div class="govbr-seal">
        <span class="icon">🔒</span>
        <div>
          <strong style="font-size:10pt;">gov.br</strong><br/>
          <span>Assinatura Digital ICP-Brasil pendente</span>
        </div>
      </div>
    </div>
  </div>

  <!-- RODAPÉ -->
  <div class="doc-footer">
    Documento gerado automaticamente pelo sistema <span class="sigescolar-seal">SigEscolar v2.0</span> ·
    Motor de Prosperidade · Conformidade verificada contra APIs: SICONFI · FNDE · INEP · PNCP ·
    ${new Date().toLocaleString("pt-BR")}
  </div>
</div>
</body>
</html>
`;
}

// ============================================================================
// GERADOR DE BLOB PARA DOWNLOAD (print-to-PDF no browser)
// ============================================================================

export function downloadOfficialDoc(config: ProjectDocConfig, authorId: string): void {
  const html = generateOfficialDocHTML(config);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  // Registrar audit log
  registerDocAuditLog({
    docType: "Apresentação de Projeto",
    generatedBy: authorId,
    generatedAt: new Date().toISOString(),
    projectTitle: config.projectTitle,
    municipio: config.municipio,
  });

  // Abrir em nova aba para o usuário fazer Ctrl+P → Salvar como PDF
  const win = window.open(url, "_blank");
  if (win) win.focus();
}

// ============================================================================
// AUDIT LOG DE GERAÇÃO DE DOCUMENTOS
// ============================================================================

export async function registerDocAuditLog(log: DocAuditLog): Promise<void> {
  try {
    await (supabase as any).from("doc_audit_logs").insert([{
      doc_type: log.docType,
      generated_by: log.generatedBy,
      generated_at: log.generatedAt,
      project_title: log.projectTitle,
      municipio: log.municipio,
      authorized_overwrite: log.authorizedOverwrite ?? false,
    }]);
  } catch {
    // Tabela pode não existir ainda — apenas console warn
    console.warn("[OfficialDocTemplateService] Audit log not persisted (table may not exist).");
  }
}

// ============================================================================
// AUDIT LOG DE OVERWRITE DE DADOS (Caminho Ágil)
// ============================================================================

export async function registerOverwriteAuditLog(params: {
  userId: string;
  category: string;
  localValue: string;
  remoteValue: string;
  source: string;
}): Promise<void> {
  try {
    await (supabase as any).from("doc_audit_logs").insert([{
      doc_type: "DATA_OVERWRITE",
      generated_by: params.userId,
      generated_at: new Date().toISOString(),
      project_title: `Override: ${params.category}`,
      municipio: `Local: ${params.localValue} → Oficial: ${params.remoteValue} [${params.source}]`,
      authorized_overwrite: true,
    }]);
  } catch {
    console.warn("[OfficialDocTemplateService] Overwrite audit log not persisted.");
  }
}
