import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileDown, Printer } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { exportToCsv } from "@/lib/exportCsv";

function printContent(elementId: string, title: string) {
  const content = document.getElementById(elementId);
  if (!content) return;
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`
    <html><head><title>${title}</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
      h1 { font-size: 18px; margin-bottom: 4px; }
      h2 { font-size: 14px; color: #666; margin-bottom: 16px; }
      table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
      th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }
      th { background: #f5f5f5; font-weight: 600; }
      @media print { button { display: none; } }
    </style></head><body>
    <h1>Prefeitura Municipal de Santa Quitéria — Secretaria de Educação</h1>
    <h2>${title} — ${new Date().toLocaleDateString("pt-BR")}</h2>
    ${content.innerHTML}
    <script>window.print();</script>
    </body></html>
  `);
  win.document.close();
}

interface ReportAttendanceTabProps {
  attendanceStats: any[];
  totalAttendance: number;
}

export default function ReportAttendanceTab({ attendanceStats, totalAttendance }: ReportAttendanceTabProps) {
  const statusCounts: Record<string, number> = {};
  attendanceStats?.forEach((a: any) => { statusCounts[a.status || "Presente"] = (statusCounts[a.status || "Presente"] || 0) + 1; });
  const chartData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Relatório de Frequência</CardTitle>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            exportToCsv("relatorio_frequencia.csv", ["Status", "Registros", "%"],
              chartData.map(item => [item.name, item.value, totalAttendance > 0 ? ((item.value / totalAttendance) * 100).toFixed(1) + "%" : "0%"])
            );
          }}>
            <FileDown className="h-4 w-4 mr-2" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => printContent("report-freq", "Relatório de Frequência")}>
            <Printer className="h-4 w-4 mr-2" /> PDF
          </Button>
        </div>
      </CardHeader>
      <CardContent id="report-freq">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-semibold mb-3">Frequência por Status</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="hsl(207,61%,45%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div>
            <h3 className="font-semibold mb-3">Resumo</h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Registros</TableHead>
                  <TableHead className="text-right">%</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {chartData.map(item => (
                  <TableRow key={item.name}>
                    <TableCell>{item.name}</TableCell>
                    <TableCell className="text-right">{item.value}</TableCell>
                    <TableCell className="text-right">{totalAttendance > 0 ? ((item.value / totalAttendance) * 100).toFixed(1) : 0}%</TableCell>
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
