import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { FileDown, Printer, Loader2, TrendingUp, TrendingDown, Minus } from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { exportToCsv } from "@/lib/exportCsv";

const INDICATORS = [
  { value: "all", label: "Todos os Indicadores" },
  { value: "frequencia", label: "Frequência" },
  { value: "aprovacao", label: "Aprovação" },
  { value: "evasao", label: "Evasão" },
  { value: "matriculas", label: "Matrículas" },
];

const YEAR_RANGE = 5;
const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: YEAR_RANGE }, (_, i) => currentYear - YEAR_RANGE + 1 + i);

const LINE_COLORS: Record<string, string> = {
  frequencia: "hsl(207,61%,45%)",
  aprovacao: "hsl(145,63%,42%)",
  evasao: "hsl(4,74%,57%)",
  matriculas: "hsl(45,93%,47%)",
};

interface HistoricalSeriesProps {
  schoolId?: string;
}

export default function HistoricalSeries({ schoolId }: HistoricalSeriesProps) {
  const [indicator, setIndicator] = useState("all");

  const { data, isLoading } = useQuery({
    queryKey: ["historical-series", schoolId],
    queryFn: async () => {
      // Fetch enrollments with class info for all years
      let enrollQuery = supabase
        .from("enrollments")
        .select("status, academic_year, class_id, classes(school_id)");
      if (schoolId) enrollQuery = enrollQuery.eq("classes.school_id", schoolId);
      const { data: enrollments } = await enrollQuery;

      // Fetch attendance with class info
      let attQuery = supabase
        .from("attendance")
        .select("status, date, class_id, classes(school_id, academic_year)");
      if (schoolId) attQuery = attQuery.eq("classes.school_id", schoolId);
      const { data: attendance } = await attQuery;

      // Fetch grades with class info
      let gradeQuery = supabase
        .from("grades")
        .select("final_status, class_id, classes(school_id, academic_year)");
      if (schoolId) gradeQuery = gradeQuery.eq("classes.school_id", schoolId);
      const { data: grades } = await gradeQuery;

      return { enrollments: enrollments ?? [], attendance: attendance ?? [], grades: grades ?? [] };
    },
  });

  const seriesData = useMemo(() => {
    if (!data) return [];

    return YEARS.map((year) => {
      // Enrollments for year
      const yearEnrollments = data.enrollments.filter(
        (e: any) => e.academic_year === year && e.classes
      );
      const totalEnrolled = yearEnrollments.length;
      const evaded = yearEnrollments.filter((e: any) =>
        ["Transferido", "Evadido", "Desistente"].includes(e.status ?? "")
      ).length;
      const evasionRate = totalEnrolled > 0 ? +((evaded / totalEnrolled) * 100).toFixed(1) : 0;

      // Attendance for year
      const yearAttendance = data.attendance.filter(
        (a: any) => a.classes?.academic_year === year
      );
      const totalAtt = yearAttendance.length;
      const present = yearAttendance.filter((a: any) => a.status === "Presente").length;
      const frequencia = totalAtt > 0 ? +((present / totalAtt) * 100).toFixed(1) : 0;

      // Grades for year (approval)
      const yearGrades = data.grades.filter(
        (g: any) => g.classes?.academic_year === year && g.final_status
      );
      const totalGrades = yearGrades.length;
      const approved = yearGrades.filter((g: any) => g.final_status === "Aprovado").length;
      const aprovacao = totalGrades > 0 ? +((approved / totalGrades) * 100).toFixed(1) : 0;

      return {
        ano: year,
        frequencia,
        aprovacao,
        evasao: evasionRate,
        matriculas: totalEnrolled,
      };
    });
  }, [data]);

  const visibleKeys = indicator === "all"
    ? ["frequencia", "aprovacao", "evasao", "matriculas"]
    : [indicator];

  const labels: Record<string, string> = {
    frequencia: "Frequência (%)",
    aprovacao: "Aprovação (%)",
    evasao: "Evasão (%)",
    matriculas: "Matrículas",
  };

  const getTrend = (key: string) => {
    if (seriesData.length < 2) return null;
    const last = seriesData[seriesData.length - 1][key as keyof typeof seriesData[0]] as number;
    const prev = seriesData[seriesData.length - 2][key as keyof typeof seriesData[0]] as number;
    if (last > prev) return "up";
    if (last < prev) return "down";
    return "stable";
  };

  const handleExportCsv = () => {
    const headers = ["Ano", ...visibleKeys.map((k) => labels[k])];
    const rows = seriesData.map((d) => [
      d.ano,
      ...visibleKeys.map((k) => d[k as keyof typeof d]),
    ]);
    exportToCsv("serie_historica.csv", headers, rows);
  };

  const handlePrint = () => {
    const rows = seriesData
      .map(
        (d) =>
          `<tr>${[d.ano, ...visibleKeys.map((k) => d[k as keyof typeof d])].map((v) => `<td style="padding:6px 12px;border:1px solid #ddd;text-align:center;">${v}</td>`).join("")}</tr>`
      )
      .join("");

    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Série Histórica</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 30px; color: #333; }
      h1 { font-size: 16px; margin-bottom: 4px; }
      h2 { font-size: 13px; color: #666; margin-bottom: 16px; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; }
      th { background: #1a3d5c; color: white; padding: 8px 12px; }
      @media print { button { display: none; } }
    </style></head><body>
      <h1>Prefeitura Municipal de Santa Quitéria — Secretaria de Educação</h1>
      <h2>Relatório Evolutivo (Série Histórica) — ${new Date().toLocaleDateString("pt-BR")}</h2>
      <table>
        <thead><tr>${["Ano", ...visibleKeys.map((k) => labels[k])].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <script>window.print();</script>
    </body></html>`);
    win.document.close();
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3">
          <CardTitle>Série Histórica — Relatório Evolutivo</CardTitle>
          <div className="flex gap-2 flex-wrap">
            <Select value={indicator} onValueChange={setIndicator}>
              <SelectTrigger className="w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INDICATORS.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <FileDown className="h-4 w-4 mr-2" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" /> PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Trend summary cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            {(["frequencia", "aprovacao", "evasao", "matriculas"] as const).map((key) => {
              const trend = getTrend(key);
              const lastVal = seriesData.length > 0 ? seriesData[seriesData.length - 1][key] : 0;
              const isGoodTrend =
                key === "evasao" ? trend === "down" : trend === "up";
              return (
                <div
                  key={key}
                  className="rounded-lg border p-3 text-center space-y-1"
                >
                  <p className="text-xs text-muted-foreground">{labels[key]}</p>
                  <p className="text-xl font-bold">
                    {key === "matriculas" ? lastVal : `${lastVal}%`}
                  </p>
                  <div className="flex items-center justify-center gap-1 text-xs">
                    {trend === "up" && (
                      <TrendingUp
                        className={`h-3.5 w-3.5 ${isGoodTrend ? "text-emerald-600" : "text-red-500"}`}
                      />
                    )}
                    {trend === "down" && (
                      <TrendingDown
                        className={`h-3.5 w-3.5 ${isGoodTrend ? "text-emerald-600" : "text-red-500"}`}
                      />
                    )}
                    {trend === "stable" && (
                      <Minus className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                    <span className="text-muted-foreground">
                      {currentYear}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Line chart */}
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={seriesData} margin={{ left: 10, right: 20, top: 5, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="ano" />
              <YAxis />
              <Tooltip />
              <Legend />
              {visibleKeys.map((key) => (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  name={labels[key]}
                  stroke={LINE_COLORS[key]}
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Data table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dados da Série Histórica</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ano</TableHead>
                  {visibleKeys.map((k) => (
                    <TableHead key={k} className="text-center">
                      {labels[k]}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {seriesData.map((d) => (
                  <TableRow key={d.ano}>
                    <TableCell className="font-medium">{d.ano}</TableCell>
                    {visibleKeys.map((k) => (
                      <TableCell key={k} className="text-center">
                        {k === "matriculas"
                          ? d[k as keyof typeof d]
                          : `${d[k as keyof typeof d]}%`}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
