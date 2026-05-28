import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileDown, Printer } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { exportToCsv } from "@/lib/exportCsv";

const PIE_COLORS = ["hsl(145,63%,42%)", "hsl(4,74%,57%)", "hsl(45,93%,47%)", "hsl(207,61%,45%)"];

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

interface ReportEnrollmentTabProps {
  enrollmentsByStatus: { name: string; value: number }[];
  totalEnrollments: number;
}

export default function ReportEnrollmentTab({ enrollmentsByStatus, totalEnrollments }: ReportEnrollmentTabProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Relatório de Matrículas</CardTitle>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => exportToCsv(
            "relatorio_matriculas.csv",
            ["Status", "Quantidade"],
            [...enrollmentsByStatus.map(i => [i.name, i.value]), ["Total", totalEnrollments]]
          )}>
            <FileDown className="h-4 w-4 mr-2" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => printContent("report-matriculas", "Relatório de Matrículas")}>
            <Printer className="h-4 w-4 mr-2" /> PDF
          </Button>
        </div>
      </CardHeader>
      <CardContent id="report-matriculas">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-semibold mb-3">Matrículas por Status</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={enrollmentsByStatus} cx="50%" cy="50%" outerRadius={80} dataKey="value"
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}>
                  {enrollmentsByStatus.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div>
            <h3 className="font-semibold mb-3">Resumo</h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Quantidade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {enrollmentsByStatus.map(item => (
                  <TableRow key={item.name}>
                    <TableCell>{item.name}</TableCell>
                    <TableCell className="text-right font-medium">{item.value}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="font-bold">
                  <TableCell>Total</TableCell>
                  <TableCell className="text-right">{totalEnrollments}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
