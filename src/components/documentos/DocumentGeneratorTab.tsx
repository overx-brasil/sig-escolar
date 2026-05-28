import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { FileText, Download, Search, Loader2 } from "lucide-react";

interface DocType {
  value: string;
  label: string;
  icon: React.ElementType;
  desc: string;
}

interface DocumentGeneratorTabProps {
  docTypes: DocType[];
  docType: string;
  setDocType: (v: string) => void;
  search: string;
  setSearch: (v: string) => void;
  selectedStudent: any;
  setSelectedStudent: (s: any) => void;
  filteredStudents: any[];
  enrollments: any[];
  attendanceStats: any;
  needsAttendance: boolean;
  generating: boolean;
  onGenerate: () => void;
}

export default function DocumentGeneratorTab({
  docTypes, docType, setDocType, search, setSearch,
  selectedStudent, setSelectedStudent, filteredStudents,
  enrollments, attendanceStats, needsAttendance,
  generating, onGenerate,
}: DocumentGeneratorTabProps) {
  const selectedDocType = docTypes.find(d => d.value === docType);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" />Gerar Documento</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {docTypes.map(d => {
              const Icon = d.icon;
              return (
                <button key={d.value} onClick={() => setDocType(d.value)}
                  className={`p-2 rounded-lg border text-left transition-all ${
                    docType === d.value ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted"
                  }`}>
                  <Icon className={`h-4 w-4 mb-1 ${docType === d.value ? "text-primary" : "text-muted-foreground"}`} />
                  <p className="text-[10px] font-medium leading-tight">{d.label}</p>
                </button>
              );
            })}
          </div>

          {selectedDocType && <p className="text-xs text-muted-foreground">{selectedDocType.desc}</p>}

          {selectedStudent && (
            <div className="p-3 bg-muted rounded-lg space-y-1">
              <p className="font-medium text-sm">{selectedStudent.full_name}</p>
              <p className="text-xs text-muted-foreground">Matrícula: {selectedStudent.enrollment_number || "N/A"}</p>
              {enrollments[0] && (
                <p className="text-xs text-muted-foreground">Turma: {enrollments[0].classes?.name} — {enrollments[0].classes?.grade}</p>
              )}
              {needsAttendance && attendanceStats && (
                <Badge variant={attendanceStats.pct >= 75 ? "default" : "destructive"} className="text-xs mt-1">
                  Frequência: {attendanceStats.pct}%
                </Badge>
              )}
            </div>
          )}

          <Button onClick={onGenerate} disabled={!selectedStudent || generating} className="w-full">
            {generating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
            Gerar PDF
          </Button>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Selecionar Aluno</CardTitle>
          <div className="flex items-center gap-2 mt-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar por nome, CPF ou matrícula..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Matrícula</TableHead>
                <TableHead>Data Nasc.</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStudents.slice(0, 20).map((s: any) => (
                <TableRow key={s.id} className={selectedStudent?.id === s.id ? "bg-primary/5" : ""}>
                  <TableCell className="font-medium">{s.full_name}</TableCell>
                  <TableCell>{s.enrollment_number || "—"}</TableCell>
                  <TableCell>{s.birth_date ? new Date(s.birth_date).toLocaleDateString("pt-BR") : "—"}</TableCell>
                  <TableCell>
                    <Button variant={selectedStudent?.id === s.id ? "default" : "outline"} size="sm"
                      onClick={() => setSelectedStudent(selectedStudent?.id === s.id ? null : s)}>
                      {selectedStudent?.id === s.id ? "✓ Selecionado" : "Selecionar"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {filteredStudents.length === 0 && (
                <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-8">Nenhum aluno encontrado</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
