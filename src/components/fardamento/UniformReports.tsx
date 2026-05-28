import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { isMasterRole } from "@/lib/roleHelpers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Download, Users, Package, DollarSign, FileText, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { drawStandardHeader, drawStandardFooter } from "@/lib/pdfReportGenerator";

const PIE_COLORS = ["hsl(207, 60%, 27%)", "hsl(142, 60%, 40%)", "hsl(40, 70%, 48%)"];

export function UniformReports() {
  const { profile } = useAuth();
  const [schoolFilter, setSchoolFilter] = useState<string>(profile?.school_id || "all");
  const [reportTab, setReportTab] = useState("visao-geral");

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: distributions = [] } = useQuery({
    queryKey: ["uniform-distributions-report", schoolFilter],
    queryFn: async () => {
      let q = supabase.from("uniform_distributions").select("*, uniform_items(name, category), students(full_name)").order("distribution_date", { ascending: false });
      if (schoolFilter && schoolFilter !== "all") q = q.eq("school_id", schoolFilter);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  const { data: stock = [] } = useQuery({
    queryKey: ["uniform-stock-report", schoolFilter],
    queryFn: async () => {
      let q = supabase.from("uniform_stock").select("*, uniform_items(name, category)");
      if (schoolFilter && schoolFilter !== "all") q = q.eq("school_id", schoolFilter);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  const { data: allStudents = [] } = useQuery({
    queryKey: ["students-total-coverage", schoolFilter],
    queryFn: async () => {
      let q = supabase.from("students").select("id, full_name, school_id").eq("is_active", true);
      if (schoolFilter && schoolFilter !== "all") q = q.eq("school_id", schoolFilter);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  // Coverage metrics
  const studentsWithUniform = new Set(distributions.map((d: any) => d.student_id));
  const totalStudents = allStudents.length;
  const coveredStudents = allStudents.filter((s: any) => studentsWithUniform.has(s.id)).length;
  const coveragePct = totalStudents > 0 ? ((coveredStudents / totalStudents) * 100).toFixed(1) : "0";
  const uncoveredStudents = totalStudents - coveredStudents;

  // Coverage by school
  const coverageBySchool = schools.map(school => {
    const schoolStudents = allStudents.filter((s: any) => s.school_id === school.id);
    const schoolCovered = schoolStudents.filter((s: any) => studentsWithUniform.has(s.id)).length;
    const pct = schoolStudents.length > 0 ? ((schoolCovered / schoolStudents.length) * 100) : 0;
    return {
      escola: school.name.substring(0, 25),
      total: schoolStudents.length,
      atendidos: schoolCovered,
      pendentes: schoolStudents.length - schoolCovered,
      cobertura: Math.round(pct),
    };
  }).filter(s => s.total > 0).sort((a, b) => b.cobertura - a.cobertura);

  // Distribution by category
  const categoryCount: Record<string, number> = {};
  distributions.forEach((d: any) => {
    const cat = (d as any).uniform_items?.category || "Outro";
    categoryCount[cat] = (categoryCount[cat] || 0) + (d.quantity || 1);
  });
  const categoryData = Object.entries(categoryCount).map(([name, value]) => ({ name, value }));

  // Stock value
  const totalStockValue = stock.reduce((acc: number, s: any) => acc + (s.quantity * (Number(s.unit_cost) || 0)), 0);
  const totalStockQty = stock.reduce((acc: number, s: any) => acc + s.quantity, 0);
  const lowStockCount = stock.filter((s: any) => s.quantity <= s.min_stock).length;

  // Stock by size chart
  const sizeData: Record<string, Record<string, number>> = {};
  stock.forEach((s: any) => {
    const itemName = s.uniform_items?.name || "?";
    if (!sizeData[itemName]) sizeData[itemName] = {};
    sizeData[itemName][s.size] = (sizeData[itemName][s.size] || 0) + s.quantity;
  });
  const chartData = Object.entries(sizeData).flatMap(([item, sizes]) =>
    Object.entries(sizes).map(([size, qty]) => ({ item: `${item} ${size}`, quantidade: qty }))
  ).slice(0, 20);

  // Pie data for coverage
  const pieData = [
    { name: "Atendidos", value: coveredStudents },
    { name: "Pendentes", value: uncoveredStudents },
  ].filter(d => d.value > 0);

  const handleExportCSV = () => {
    exportToCsv("relatorio-fardamento.csv",
      ["Aluno", "Item", "Tamanho", "Qtd", "Data", "Ano Letivo"],
      distributions.map((d: any) => [
        d.students?.full_name, d.uniform_items?.name, d.size, d.quantity, d.distribution_date, d.academic_year,
      ])
    );
  };

  const handleExportPDF = () => {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    let y = drawStandardHeader(doc, {
      title: "Relatório de Fardamento Escolar",
      subtitle: `Cobertura: ${coveragePct}% dos alunos atendidos | ${distributions.length} entregas realizadas`,
      filename: "fardamento.pdf",
      orientation: "landscape",
    });

    const pw = doc.internal.pageSize.getWidth();

    // KPI cards
    const kpis = [
      { label: "Alunos Totais", value: String(totalStudents) },
      { label: "Atendidos", value: String(coveredStudents) },
      { label: "Cobertura", value: `${coveragePct}%` },
      { label: "Itens Entregues", value: String(distributions.reduce((a: number, d: any) => a + (d.quantity || 1), 0)) },
      { label: "Estoque Total", value: String(totalStockQty) },
      { label: "Valor Estoque", value: `R$ ${totalStockValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` },
    ];
    const kpiW = (pw - 28) / kpis.length;
    kpis.forEach((kpi, i) => {
      const x = 14 + i * kpiW;
      doc.setFillColor(245, 247, 250);
      doc.roundedRect(x, y, kpiW - 3, 16, 2, 2, "F");
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(27, 79, 114);
      doc.text(kpi.value, x + (kpiW - 3) / 2, y + 7, { align: "center" });
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 100, 100);
      doc.text(kpi.label, x + (kpiW - 3) / 2, y + 13, { align: "center" });
    });
    y += 22;

    // Coverage by school table
    if (coverageBySchool.length > 0) {
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(27, 79, 114);
      doc.text("Cobertura por Escola", 14, y);
      y += 3;

      autoTable(doc, {
        startY: y,
        head: [["Escola", "Total Alunos", "Atendidos", "Pendentes", "Cobertura %"]],
        body: coverageBySchool.map(s => [s.escola, s.total, s.atendidos, s.pendentes, `${s.cobertura}%`]),
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [27, 79, 114], textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: [245, 247, 250] },
        margin: { left: 14, right: 14 },
      });
      y = (doc as any).lastAutoTable.finalY + 8;
    }

    // Distributions table
    if (distributions.length > 0) {
      if (y > 160) { doc.addPage(); y = 20; }
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(27, 79, 114);
      doc.text("Historico de Distribuicoes (ultimas 50)", 14, y);
      y += 3;

      autoTable(doc, {
        startY: y,
        head: [["Aluno", "Item", "Categoria", "Tamanho", "Qtd", "Data"]],
        body: distributions.slice(0, 50).map((d: any) => [
          d.students?.full_name || "-",
          d.uniform_items?.name || "-",
          d.uniform_items?.category || "-",
          d.size,
          d.quantity,
          d.distribution_date,
        ]),
        styles: { fontSize: 7, cellPadding: 1.5 },
        headStyles: { fillColor: [27, 79, 114], textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: [245, 247, 250] },
        margin: { left: 14, right: 14 },
      });
    }

    drawStandardFooter(doc, profile?.full_name);
    doc.save("relatorio-fardamento-escolar.pdf");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-2 justify-between items-start">
        <h2 className="text-lg font-semibold">Relatórios de Fardamento</h2>
        <div className="flex gap-2 flex-wrap">
          <Select value={schoolFilter} onValueChange={setSchoolFilter}>
            <SelectTrigger className="h-12 w-56"><SelectValue placeholder="Todas" /></SelectTrigger>
            <SelectContent>
              {isMasterRole(profile?.role) && <SelectItem value="all">Todas as escolas</SelectItem>}
              {schools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" className="h-12" onClick={handleExportCSV}>
            <Download className="h-4 w-4 mr-2" />CSV
          </Button>
          <Button className="h-12" onClick={handleExportPDF}>
            <FileText className="h-4 w-4 mr-2" />PDF
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <Users className="h-7 w-7 text-primary shrink-0" />
            <div>
              <p className="text-xl font-bold">{totalStudents}</p>
              <p className="text-xs text-muted-foreground">Total Alunos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <CheckCircle className="h-7 w-7 text-green-600 shrink-0" />
            <div>
              <p className="text-xl font-bold">{coveredStudents}</p>
              <p className="text-xs text-muted-foreground">Atendidos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <XCircle className="h-7 w-7 text-destructive shrink-0" />
            <div>
              <p className="text-xl font-bold">{uncoveredStudents}</p>
              <p className="text-xs text-muted-foreground">Pendentes</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <Package className="h-7 w-7 text-primary shrink-0" />
            <div>
              <p className="text-xl font-bold">{distributions.length}</p>
              <p className="text-xs text-muted-foreground">Entregas</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <AlertTriangle className="h-7 w-7 text-amber-500 shrink-0" />
            <div>
              <p className="text-xl font-bold">{lowStockCount}</p>
              <p className="text-xs text-muted-foreground">Estoque Baixo</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <DollarSign className="h-7 w-7 text-primary shrink-0" />
            <div>
              <p className="text-xl font-bold">R$ {totalStockValue.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</p>
              <p className="text-xs text-muted-foreground">Valor Estoque</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cobertura badge */}
      <Card className={Number(coveragePct) >= 80 ? "border-green-500/30 bg-green-50/30" : Number(coveragePct) >= 50 ? "border-amber-500/30 bg-amber-50/30" : "border-destructive/30 bg-destructive/5"}>
        <CardContent className="py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`text-3xl font-bold ${Number(coveragePct) >= 80 ? "text-green-600" : Number(coveragePct) >= 50 ? "text-amber-600" : "text-destructive"}`}>
              {coveragePct}%
            </div>
            <div>
              <p className="font-medium">Cobertura de Fardamento</p>
              <p className="text-sm text-muted-foreground">{coveredStudents} de {totalStudents} alunos receberam pelo menos 1 item</p>
            </div>
          </div>
          <Badge variant={Number(coveragePct) >= 80 ? "default" : Number(coveragePct) >= 50 ? "secondary" : "destructive"}>
            {Number(coveragePct) >= 80 ? "Bom" : Number(coveragePct) >= 50 ? "Parcial" : "Crítico"}
          </Badge>
        </CardContent>
      </Card>

      <Tabs value={reportTab} onValueChange={setReportTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="visao-geral">Visão Geral</TabsTrigger>
          <TabsTrigger value="cobertura">Cobertura</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
        </TabsList>

        <TabsContent value="visao-geral" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {pieData.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-base">Cobertura de Alunos</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}>
                        {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
            {categoryData.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-base">Itens Entregues por Categoria</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={categoryData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" fontSize={11} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill="hsl(207, 60%, 27%)" radius={[4, 4, 0, 0]} name="Quantidade" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </div>
          {chartData.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Estoque por Item e Tamanho</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="item" fontSize={10} angle={-30} textAnchor="end" height={80} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="quantidade" fill="hsl(142, 60%, 40%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="cobertura" className="space-y-4">
          {coverageBySchool.length > 0 && (
            <>
              <Card>
                <CardHeader><CardTitle className="text-base">Cobertura por Escola</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={Math.max(200, coverageBySchool.length * 35)}>
                    <BarChart data={coverageBySchool} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" domain={[0, 100]} unit="%" />
                      <YAxis dataKey="escola" type="category" width={140} fontSize={10} />
                      <Tooltip formatter={(v: number) => `${v}%`} />
                      <Bar dataKey="cobertura" fill="hsl(207, 60%, 27%)" radius={[0, 4, 4, 0]} name="Cobertura %" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">Detalhamento por Escola</CardTitle></CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Escola</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                          <TableHead className="text-right">Atendidos</TableHead>
                          <TableHead className="text-right">Pendentes</TableHead>
                          <TableHead className="text-right">Cobertura</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {coverageBySchool.map((s, i) => (
                          <TableRow key={i}>
                            <TableCell className="font-medium">{s.escola}</TableCell>
                            <TableCell className="text-right">{s.total}</TableCell>
                            <TableCell className="text-right">{s.atendidos}</TableCell>
                            <TableCell className="text-right">{s.pendentes}</TableCell>
                            <TableCell className="text-right font-bold">{s.cobertura}%</TableCell>
                            <TableCell>
                              <Badge variant={s.cobertura >= 80 ? "default" : s.cobertura >= 50 ? "secondary" : "destructive"}>
                                {s.cobertura >= 80 ? "Bom" : s.cobertura >= 50 ? "Parcial" : "Crítico"}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="historico">
          <Card>
            <CardHeader><CardTitle className="text-base">Últimas Distribuições</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Aluno</TableHead>
                      <TableHead>Item</TableHead>
                      <TableHead>Tamanho</TableHead>
                      <TableHead>Qtd</TableHead>
                      <TableHead>Data</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {distributions.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Nenhuma distribuição registrada.</TableCell></TableRow>
                    ) : (
                      distributions.slice(0, 50).map((d: any) => (
                        <TableRow key={d.id}>
                          <TableCell className="font-medium">{d.students?.full_name}</TableCell>
                          <TableCell>{d.uniform_items?.name}</TableCell>
                          <TableCell><Badge variant="outline">{d.size}</Badge></TableCell>
                          <TableCell>{d.quantity}</TableCell>
                          <TableCell>{d.distribution_date}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
