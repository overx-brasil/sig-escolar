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

interface ReportStudentsTabProps {
  students: any[];
  genderData: { name: string; value: number }[];
  totalStudents: number;
  activeStudents: any[];
}

export default function ReportStudentsTab({ students, genderData, totalStudents, activeStudents }: ReportStudentsTabProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Relatório de Alunos</CardTitle>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => exportToCsv(
            "relatorio_alunos.csv",
            ["Nome", "Gênero", "Ativo", "Deficiência"],
            (students || []).map(s => [s.full_name, s.gender || "N/I", s.is_active ? "Sim" : "Não", s.has_disability ? "Sim" : "Não"])
          )}>
            <FileDown className="h-4 w-4 mr-2" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => printContent("report-alunos", "Relatório de Alunos")}>
            <Printer className="h-4 w-4 mr-2" /> PDF
          </Button>
        </div>
      </CardHeader>
      <CardContent id="report-alunos">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-semibold mb-3">Distribuição por Gênero</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={genderData} cx="50%" cy="50%" outerRadius={80} dataKey="value"
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}>
                  {genderData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div>
            <h3 className="font-semibold mb-3">Indicadores</h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Indicador</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow><TableCell>Total de Alunos</TableCell><TableCell className="text-right">{totalStudents}</TableCell></TableRow>
                <TableRow><TableCell>Ativos</TableCell><TableCell className="text-right">{activeStudents.length}</TableCell></TableRow>
                <TableRow><TableCell>Com Deficiência</TableCell><TableCell className="text-right">{activeStudents.filter(s => s.has_disability).length}</TableCell></TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
