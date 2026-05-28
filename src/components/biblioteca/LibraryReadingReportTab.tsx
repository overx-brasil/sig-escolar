import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { FileDown, FileText } from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";
import { useState } from "react";

export default function LibraryReadingReportTab({ schoolId }: { schoolId: string }) {
  const [selectedClass, setSelectedClass] = useState("");

  const { data: classes = [] } = useQuery({
    queryKey: ["library-classes", schoolId],
    queryFn: async () => {
      const { data } = await supabase
        .from("classes")
        .select("id, name, grade, shift")
        .eq("school_id", schoolId)
        .eq("is_active", true)
        .order("name");
      return data || [];
    },
    enabled: !!schoolId,
  });

  const { data: loans = [] } = useQuery({
    queryKey: ["library-loans-report", schoolId],
    queryFn: async () => {
      const { data } = await supabase
        .from("library_loans")
        .select("student_id, status, students(full_name)")
        .eq("school_id", schoolId);
      return data || [];
    },
    enabled: !!schoolId,
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: ["library-enrollments", schoolId, selectedClass],
    queryFn: async () => {
      let query = supabase
        .from("enrollments")
        .select("student_id, class_id, classes(name, school_id)")
        .eq("status", "Matriculado")
        .eq("classes.school_id", schoolId);
      if (selectedClass) query = query.eq("class_id", selectedClass);
      const { data } = await query;
      return (data || []).filter((e: any) => e.classes !== null);
    },
    enabled: !!schoolId,
  });

  // Build per-student reading counts
  const studentLoans: Record<string, number> = {};
  loans.forEach((l: any) => {
    studentLoans[l.student_id] = (studentLoans[l.student_id] || 0) + 1;
  });

  // Group by class
  const classGroups: Record<string, { className: string; students: { name: string; count: number }[] }> = {};
  enrollments.forEach((e: any) => {
    const cid = e.class_id;
    if (!classGroups[cid]) classGroups[cid] = { className: e.classes?.name || "?", students: [] };
    const name = loans.find((l: any) => l.student_id === e.student_id)?.students?.full_name || "Aluno";
    classGroups[cid].students.push({ name, count: studentLoans[e.student_id] || 0 });
  });

  // Sort students by count desc within each class
  Object.values(classGroups).forEach(g => g.students.sort((a, b) => b.count - a.count));

  const allRows = Object.values(classGroups).flatMap(g =>
    g.students.map(s => ({ className: g.className, name: s.name, count: s.count }))
  );

  const handleCsv = () => {
    exportToCsv("leitura_por_turma.csv", ["Turma", "Aluno", "Livros Lidos"], allRows.map(r => [r.className, r.name, r.count]));
  };

  const handlePdf = () => {
    exportToPdf({
      title: "Relatório de Leitura por Turma",
      headers: ["Turma", "Aluno", "Livros Lidos"],
      rows: allRows.map(r => [r.className, r.name, r.count]),
      filename: "leitura_por_turma.pdf",
      summary: [
        { label: "Total de Alunos", value: allRows.length },
        { label: "Leitores Ativos", value: allRows.filter(r => r.count > 0).length },
        { label: "Total de Leituras", value: allRows.reduce((s, r) => s + r.count, 0) },
      ],
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <Select value={selectedClass} onValueChange={setSelectedClass}>
          <SelectTrigger className="max-w-xs"><SelectValue placeholder="Todas as turmas" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Todas as turmas</SelectItem>
            {classes.map((c: any) => (
              <SelectItem key={c.id} value={c.id}>{c.name} — {c.shift}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {allRows.length > 0 && (
          <>
            <Button variant="outline" size="sm" onClick={handleCsv}><FileDown className="h-4 w-4 mr-1" />CSV</Button>
            <Button variant="outline" size="sm" onClick={handlePdf}><FileText className="h-4 w-4 mr-1" />PDF</Button>
          </>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Card>
          <CardContent className="pt-4 text-center">
            <p className="text-2xl font-bold">{allRows.length}</p>
            <p className="text-xs text-muted-foreground">Alunos</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <p className="text-2xl font-bold">{allRows.filter(r => r.count > 0).length}</p>
            <p className="text-xs text-muted-foreground">Leitores Ativos</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <p className="text-2xl font-bold">{allRows.reduce((s, r) => s + r.count, 0)}</p>
            <p className="text-xs text-muted-foreground">Total de Leituras</p>
          </CardContent>
        </Card>
      </div>

      {Object.entries(classGroups).length === 0 ? (
        <Card><CardContent className="py-8 text-center text-muted-foreground">Selecione uma turma ou aguarde os dados carregarem.</CardContent></Card>
      ) : (
        Object.entries(classGroups).map(([cid, g]) => (
          <Card key={cid}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                {g.className}
                <Badge variant="secondary">{g.students.length} alunos</Badge>
                <Badge variant="outline">{g.students.reduce((s, st) => s + st.count, 0)} leituras</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Aluno</TableHead>
                    <TableHead className="text-right">Livros Lidos</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {g.students.map((s, i) => (
                    <TableRow key={i}>
                      <TableCell>{s.name}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant={s.count === 0 ? "secondary" : s.count >= 5 ? "default" : "outline"}>
                          {s.count}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
