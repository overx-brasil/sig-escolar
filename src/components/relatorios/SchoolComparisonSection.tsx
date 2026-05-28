import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileDown, Printer, Loader2 } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, Legend, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from "recharts";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";
import { useSchoolsQualityComparison } from "@/hooks/useSchoolsQualityComparison";

const COMPARISON_COLORS = ["#1a3d5c", "#2471a3", "#5dade2", "#85c1e9", "#aed6f1", "#d4e6f1", "#1b4f72", "#148f77"];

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

interface SchoolComparisonSectionProps {
  academicYear?: number;
}

export default function SchoolComparisonSection({ academicYear }: SchoolComparisonSectionProps) {
  const { data: comparison, isLoading } = useSchoolsQualityComparison(academicYear);

  if (isLoading) return <Card><CardContent className="p-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></CardContent></Card>;
  if (!comparison?.length) return null;

  const sorted = [...comparison].sort((a, b) => b.overall - a.overall);

  const overallData = sorted.map(s => ({
    name: s.schoolName.length > 20 ? s.schoolName.substring(0, 20) + "…" : s.schoolName,
    fullName: s.schoolName,
    indice: Math.round(s.overall),
  }));

  const dimensionLabels = ["Frequência", "Aprovação", "Evasão (inv.)", "Diários", "Educacenso"];
  const radarData = dimensionLabels.map((label, idx) => {
    const row: Record<string, any> = { dimension: label };
    sorted.forEach(s => {
      row[s.schoolName] = Math.round(s.dimensions[idx].score);
    });
    return row;
  });

  return (
    <Card className="mt-6">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Comparativo entre Escolas</CardTitle>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            const headers = ["Escola", "Índice", ...dimensionLabels];
            const rows = sorted.map(s => [
              s.schoolName,
              Math.round(s.overall),
              ...s.dimensions.map(d => d.score.toFixed(1)),
            ]);
            exportToCsv("comparativo_escolas.csv", headers, rows);
          }}>
            <FileDown className="h-4 w-4 mr-2" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => {
            const headers = ["#", "Escola", "Índice", ...dimensionLabels, "Status"];
            const rows = sorted.map((s, i) => [
              `${i + 1}º`,
              s.schoolName,
              Math.round(s.overall),
              ...s.dimensions.map(d => `${d.score.toFixed(1)}%`),
              getScoreLabel(s.overall),
            ]);
            exportToPdf({
              title: "Ranking Comparativo de Escolas",
              subtitle: `Índice SIG — ${new Date().getFullYear()}`,
              headers,
              rows,
              filename: "ranking_escolas.pdf",
              orientation: "landscape",
              summary: [
                { label: "Escolas avaliadas", value: sorted.length },
                { label: "Melhor índice", value: `${sorted[0]?.schoolName ?? "-"} (${Math.round(sorted[0]?.overall ?? 0)})` },
                { label: "Média geral", value: Math.round(sorted.reduce((s, x) => s + x.overall, 0) / sorted.length) },
              ],
            });
          }}>
            <Printer className="h-4 w-4 mr-2" /> PDF
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="font-semibold text-sm mb-3">Índice Geral por Escola</h3>
            <ResponsiveContainer width="100%" height={Math.max(200, sorted.length * 50)}>
              <BarChart data={overallData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" domain={[0, 100]} />
                <YAxis dataKey="name" type="category" width={150} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: number) => [`${value} pts`, "Índice"]}
                  labelFormatter={(label: string, payload: any[]) => payload?.[0]?.payload?.fullName || label}
                />
                <Bar dataKey="indice" radius={[0, 4, 4, 0]}>
                  {overallData.map((entry, i) => (
                    <Cell key={i} fill={getScoreColor(entry.indice)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-3">Dimensões por Escola</h3>
            <ResponsiveContainer width="100%" height={Math.max(200, sorted.length * 50)}>
              <BarChart data={radarData} margin={{ left: 10, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="dimension" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {sorted.map((s, i) => (
                  <Bar key={s.schoolId} dataKey={s.schoolName} fill={COMPARISON_COLORS[i % COMPARISON_COLORS.length]} radius={[2, 2, 0, 0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {sorted.length >= 2 && sorted.length <= 6 && (
          <div className="mt-6">
            <h3 className="font-semibold text-sm mb-3">Radar Comparativo</h3>
            <ResponsiveContainer width="100%" height={350}>
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} />
                {sorted.map((s, i) => (
                  <Radar
                    key={s.schoolId}
                    name={s.schoolName}
                    dataKey={s.schoolName}
                    stroke={COMPARISON_COLORS[i % COMPARISON_COLORS.length]}
                    fill={COMPARISON_COLORS[i % COMPARISON_COLORS.length]}
                    fillOpacity={0.15}
                  />
                ))}
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="mt-6">
          <h3 className="font-semibold text-sm mb-3">Ranking das Escolas</h3>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">#</TableHead>
                  <TableHead>Escola</TableHead>
                  <TableHead className="text-center">Índice</TableHead>
                  {dimensionLabels.map(l => (
                    <TableHead key={l} className="text-center text-xs">{l}</TableHead>
                  ))}
                  <TableHead className="text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map((s, i) => (
                  <TableRow key={s.schoolId}>
                    <TableCell className="font-bold">{i + 1}º</TableCell>
                    <TableCell className="font-medium">{s.schoolName}</TableCell>
                    <TableCell className="text-center">
                      <span className="font-bold text-lg" style={{ color: getScoreColor(s.overall) }}>
                        {Math.round(s.overall)}
                      </span>
                    </TableCell>
                    {s.dimensions.map(d => (
                      <TableCell key={d.label} className="text-center text-sm">
                        <span style={{ color: getScoreColor(d.score) }}>{d.score.toFixed(0)}%</span>
                      </TableCell>
                    ))}
                    <TableCell className="text-center">
                      <span className="px-2 py-1 rounded-full text-xs font-medium text-white"
                        style={{ backgroundColor: getScoreColor(s.overall) }}>
                        {getScoreLabel(s.overall)}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
