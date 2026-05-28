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

interface ReportTeachersTabProps {
  teachers: any[];
  activeTeachers: number;
}

export default function ReportTeachersTab({ teachers, activeTeachers }: ReportTeachersTabProps) {
  const byType: Record<string, number> = {};
  teachers?.forEach(t => { byType[t.employment_type || "Não informado"] = (byType[t.employment_type || "Não informado"] || 0) + 1; });
  const chartData = Object.entries(byType).map(([name, value]) => ({ name, value }));

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Relatório de Professores</CardTitle>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => exportToCsv(
            "relatorio_professores.csv",
            ["Nome", "Vínculo", "Ativo", "CH Semanal"],
            (teachers || []).map(t => [t.full_name, t.employment_type || "N/I", t.is_active ? "Sim" : "Não", t.weekly_hours || 0])
          )}>
            <FileDown className="h-4 w-4 mr-2" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => printContent("report-prof", "Relatório de Professores")}>
            <Printer className="h-4 w-4 mr-2" /> PDF
          </Button>
        </div>
      </CardHeader>
      <CardContent id="report-prof">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-semibold mb-3">Professores por Vínculo</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={chartData} cx="50%" cy="50%" outerRadius={80} dataKey="value"
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}>
                  {chartData.map((_, i) => (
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
                  <TableHead>Indicador</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow><TableCell>Total</TableCell><TableCell className="text-right">{teachers?.length || 0}</TableCell></TableRow>
                <TableRow><TableCell>Ativos</TableCell><TableCell className="text-right">{activeTeachers}</TableCell></TableRow>
                <TableRow><TableCell>CH Média</TableCell><TableCell className="text-right">{teachers && teachers.length > 0 ? Math.round(teachers.reduce((s, t) => s + (t.weekly_hours || 0), 0) / teachers.length) : 0}h</TableCell></TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
