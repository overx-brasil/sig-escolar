import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileDown, Printer, Loader2 } from "lucide-react";
import { useQualityIndex } from "@/hooks/useQualityIndex";
import { useDashboardStats, useAttendanceStats, useEvasionRate } from "@/hooks/useDashboardData";
import { exportToCsv } from "@/lib/exportCsv";
import SchoolComparisonSection from "./SchoolComparisonSection";

function getScoreColor(v: number) {
  if (v >= 80) return "#22c55e";
  if (v >= 60) return "#eab308";
  return "#ef4444";
}

function getScoreLabel(v: number) {
  if (v >= 90) return "Excelente";
  if (v >= 80) return "Bom";
  if (v >= 60) return "Regular";
  if (v >= 40) return "Atenção";
  return "Crítico";
}

interface QualityIndexReportProps {
  schoolId?: string;
  academicYear?: number;
}

export default function QualityIndexReport({ schoolId, academicYear }: QualityIndexReportProps) {
  const { data: qualityIndex, isLoading: loadingIndex } = useQualityIndex(schoolId, academicYear);
  const { data: stats } = useDashboardStats(academicYear);
  const { data: attendance } = useAttendanceStats(academicYear);
  const { data: evasion } = useEvasionRate(academicYear);
  const [generating, setGenerating] = useState(false);

  const generatePdf = () => {
    if (!qualityIndex) return;
    setGenerating(true);

    const schoolLabel = schoolId ? "Escola Selecionada" : "Toda a Rede";
    const date = new Date().toLocaleDateString("pt-BR");

    const win = window.open("", "_blank");
    if (!win) { setGenerating(false); return; }

    const dimensionRows = qualityIndex.dimensions.map(d =>
      `<tr>
        <td style="padding:8px 12px;border:1px solid #ddd;">${d.label}</td>
        <td style="padding:8px 12px;border:1px solid #ddd;text-align:center;">${d.description}</td>
        <td style="padding:8px 12px;border:1px solid #ddd;text-align:center;">${(d.weight * 100).toFixed(0)}%</td>
        <td style="padding:8px 12px;border:1px solid #ddd;text-align:center;">${d.score.toFixed(1)}%</td>
        <td style="padding:8px 12px;border:1px solid #ddd;text-align:center;font-weight:600;">${d.weighted.toFixed(1)}</td>
        <td style="padding:8px 12px;border:1px solid #ddd;text-align:center;">
          <div style="background:#e5e7eb;border-radius:4px;height:16px;overflow:hidden;">
            <div style="background:${getScoreColor(d.score)};height:100%;width:${Math.min(d.score, 100)}%;border-radius:4px;"></div>
          </div>
        </td>
      </tr>`
    ).join("");

    const indicatorRows = [
      ["Total de Alunos", stats?.totalStudents?.toLocaleString("pt-BR") ?? "0"],
      ["Escolas Ativas", stats?.activeSchools ?? "0"],
      ["Professores", stats?.totalTeachers ?? "0"],
      ["Turmas Ativas", stats?.totalClasses ?? "0"],
      ["Frequência Média", `${attendance?.avgFrequency ?? 0}%`],
      ["Taxa de Evasão", `${evasion?.evasionRate ?? 0}%`],
    ].map(([k, v]) =>
      `<tr><td style="padding:6px 12px;border:1px solid #ddd;">${k}</td><td style="padding:6px 12px;border:1px solid #ddd;text-align:right;font-weight:600;">${v}</td></tr>`
    ).join("");

    const overallScore = Math.round(qualityIndex.overall);
    const overallColor = getScoreColor(overallScore);
    const overallLabel = getScoreLabel(overallScore);

    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Relatório Índice SIG de Qualidade</title>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: 'Segoe UI', Arial, sans-serif; color: #333; padding: 40px; }
      .header { text-align: center; border-bottom: 3px solid #1a3d5c; padding-bottom: 16px; margin-bottom: 24px; }
      .header h1 { font-size: 16px; color: #1a3d5c; margin-bottom: 4px; }
      .header h2 { font-size: 22px; color: #1a3d5c; margin-bottom: 4px; }
      .header p { font-size: 12px; color: #666; }
      .score-box { text-align: center; margin: 24px auto; padding: 24px; border: 3px solid ${overallColor}; border-radius: 12px; max-width: 300px; }
      .score-value { font-size: 64px; font-weight: 800; color: ${overallColor}; line-height: 1; }
      .score-label { font-size: 18px; font-weight: 600; color: ${overallColor}; margin-top: 4px; }
      .score-subtitle { font-size: 12px; color: #999; margin-top: 4px; }
      h3 { font-size: 14px; color: #1a3d5c; margin: 24px 0 8px; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px; }
      th { background: #1a3d5c; color: white; padding: 8px 12px; text-align: left; }
      .footer { margin-top: 32px; text-align: center; font-size: 10px; color: #999; border-top: 1px solid #ddd; padding-top: 12px; }
      @media print { body { padding: 20px; } }
    </style></head><body>
      <div class="header">
        <h1>Prefeitura Municipal de Santa Quitéria — Secretaria de Educação</h1>
        <h2>Relatório do Índice SIG de Qualidade</h2>
        <p>${schoolLabel} — Gerado em ${date}</p>
      </div>
      <div class="score-box">
        <div class="score-value">${overallScore}</div>
        <div class="score-label">${overallLabel}</div>
        <div class="score-subtitle">de 100 pontos possíveis</div>
      </div>
      <h3>Composição do Índice</h3>
      <table>
        <thead><tr>
          <th>Dimensão</th><th style="text-align:center;">Descrição</th><th style="text-align:center;">Peso</th>
          <th style="text-align:center;">Score</th><th style="text-align:center;">Ponderado</th><th style="text-align:center;width:120px;">Barra</th>
        </tr></thead>
        <tbody>${dimensionRows}
          <tr style="background:#f5f5f5;font-weight:700;">
            <td colspan="4" style="padding:8px 12px;border:1px solid #ddd;">TOTAL (Índice SIG)</td>
            <td style="padding:8px 12px;border:1px solid #ddd;text-align:center;color:${overallColor};">${overallScore.toFixed(1)}</td>
            <td style="padding:8px 12px;border:1px solid #ddd;"></td>
          </tr>
        </tbody>
      </table>
      <h3>Indicadores da Rede</h3>
      <table>
        <thead><tr><th>Indicador</th><th style="text-align:right;">Valor</th></tr></thead>
        <tbody>${indicatorRows}</tbody>
      </table>
      <div class="footer">
        <p>SigEscolar — Sistema de Gestão Educacional Municipal</p>
        <p>Documento gerado automaticamente em ${date}</p>
      </div>
      <script>window.print();</script>
    </body></html>`);
    win.document.close();
    setGenerating(false);
  };

  if (loadingIndex) return <Card><CardContent className="p-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></CardContent></Card>;
  if (!qualityIndex) return null;

  const overallScore = Math.round(qualityIndex.overall);

  return (
    <>
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Índice SIG de Qualidade</CardTitle>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            exportToCsv("indice_edugestao.csv",
              ["Dimensão", "Peso (%)", "Score (%)", "Ponderado"],
              [
                ...qualityIndex.dimensions.map(d => [d.label, (d.weight * 100).toFixed(0), d.score.toFixed(1), d.weighted.toFixed(1)]),
                ["TOTAL", "100", "", overallScore.toFixed(1)],
              ]
            );
          }}>
            <FileDown className="h-4 w-4 mr-2" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={generatePdf} disabled={generating}>
            {generating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Printer className="h-4 w-4 mr-2" />} PDF
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col items-center justify-center">
            <div className="text-center p-6 rounded-xl border-2" style={{ borderColor: getScoreColor(overallScore) }}>
              <p className="text-6xl font-extrabold" style={{ color: getScoreColor(overallScore) }}>{overallScore}</p>
              <p className="text-lg font-semibold mt-1" style={{ color: getScoreColor(overallScore) }}>{getScoreLabel(overallScore)}</p>
              <p className="text-xs text-muted-foreground mt-1">de 100 pontos</p>
            </div>
          </div>
          <div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dimensão</TableHead>
                  <TableHead className="text-center">Peso</TableHead>
                  <TableHead className="text-center">Score</TableHead>
                  <TableHead className="text-center">Ponderado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {qualityIndex.dimensions.map(d => (
                  <TableRow key={d.label}>
                    <TableCell>
                      <div>{d.label}</div>
                      <div className="text-xs text-muted-foreground">{d.description}</div>
                    </TableCell>
                    <TableCell className="text-center">{(d.weight * 100).toFixed(0)}%</TableCell>
                    <TableCell className="text-center">
                      <span style={{ color: getScoreColor(d.score) }} className="font-medium">{d.score.toFixed(1)}%</span>
                    </TableCell>
                    <TableCell className="text-center font-semibold">{d.weighted.toFixed(1)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="font-bold border-t-2">
                  <TableCell>Índice Total</TableCell>
                  <TableCell className="text-center">100%</TableCell>
                  <TableCell className="text-center">—</TableCell>
                  <TableCell className="text-center" style={{ color: getScoreColor(overallScore) }}>{overallScore.toFixed(1)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <h3 className="font-semibold text-sm">Barras de Desempenho</h3>
          {qualityIndex.dimensions.map(d => (
            <div key={d.label} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{d.label} ({(d.weight * 100).toFixed(0)}%)</span>
                <span className="font-medium">{d.score.toFixed(0)}%</span>
              </div>
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(d.score, 100)}%`, backgroundColor: getScoreColor(d.score) }} />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>

    <SchoolComparisonSection academicYear={academicYear} />
    </>
  );
}
