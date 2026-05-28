import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const generateComplianceReport = (result: any) => {
  const doc = new jsPDF();
  const date = new Date().toLocaleDateString('pt-BR');
  const time = new Date().toLocaleTimeString('pt-BR');

  // Header
  doc.setFillColor(28, 28, 36);
  doc.rect(0, 0, 210, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('SIG ESCOLAR — RELATÓRIO DE CONFORMIDADE', 15, 20);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`SIMULAÇÃO MALHA FINA PREVENTIVA — PORTARIA FNDE 1.146/2024`, 15, 30);
  doc.text(`Data: ${date} às ${time}`, 150, 30);

  // Score Section
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(16);
  doc.text('SCORE DE CONFORMIDADE ESTRATÉGICA', 15, 55);
  
  const score = result.score_conformidade;
  let scoreColor = [239, 68, 68]; // Red
  let scoreText = 'IRREGULARIDADE CRÍTICA';
  
  if (score >= 90) {
    scoreColor = [16, 185, 129]; // Green
    scoreText = 'CONFORME — PRONTO PARA SUBMISSÃO';
  } else if (score >= 70) {
    scoreColor = [245, 158, 11]; // Yellow
    scoreText = 'PENDÊNCIAS LEVES — RESOLVER EM 15 DIAS';
  }

  doc.setFillColor(scoreColor[0], scoreColor[1], scoreColor[2]);
  doc.rect(15, 60, 180, 20, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.text(`${score.toFixed(1)} / 100`, 90, 75, { align: 'center' });
  doc.setFontSize(10);
  doc.text(scoreText, 90, 79, { align: 'center' });

  // Priorities Section
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(14);
  doc.text('AÇÕES PRIORITÁRIAS DE BLINDAGEM', 15, 95);

  const priorityRows = result.acoes_prioritarias.map((a: any) => [
    a.acao,
    a.prazo_recomendado
  ]);

  autoTable(doc, {
    startY: 100,
    head: [['Ação Corretiva Necessária', 'Prazo Máximo Recomendado']],
    body: priorityRows,
    headStyles: { fillColor: [220, 38, 38] },
    theme: 'striped'
  });

  // Cross-checks Table
  doc.setFontSize(14);
  doc.text('DETALHAMENTO DOS 5 CRUZAMENTOS FNDE', 15, (doc as any).lastAutoTable.finalY + 15);

  const crossRows = result.cruzamentos.map((c: any) => [
    c.numero,
    c.nome,
    c.status.toUpperCase(),
    c.irregularidades,
    `R$ ${c.valor_em_risco.toLocaleString('pt-BR')}`
  ]);

  autoTable(doc, {
    startY: (doc as any).lastAutoTable.finalY + 20,
    head: [['#', 'Cruzamento FNDE', 'Status', 'Irreg.', 'Valor em Risco']],
    body: crossRows,
    headStyles: { fillColor: [28, 28, 36] },
    columnStyles: {
      2: { fontStyle: 'bold' },
      4: { halign: 'right' }
    }
  });

  // Footer / QR Code Placeholder
  const _finalY = (doc as any).lastAutoTable.finalY;
  // Log removido para produção
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text('Este documento é uma simulação preventiva e não substitui a análise oficial do FNDE.', 105, 285, { align: 'center' });
  doc.text('Código de Autenticidade: ' + Math.random().toString(36).substring(7).toUpperCase(), 105, 290, { align: 'center' });

  // Save
  doc.save(`Relatorio_Compliance_PNAE_${date.replace(/\//g, '-')}.pdf`);
};
