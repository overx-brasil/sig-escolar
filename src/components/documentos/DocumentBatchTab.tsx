import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Users, Download, Search, Loader2 } from "lucide-react";

interface DocType {
  value: string;
  label: string;
  icon: React.ElementType;
  desc: string;
}

interface DocumentBatchTabProps {
  docTypes: DocType[];
  docType: string;
  setDocType: (v: string) => void;
  search: string;
  setSearch: (v: string) => void;
  filteredStudents: any[];
  selectedStudents: string[];
  toggleBatchStudent: (id: string) => void;
  selectAllFiltered: () => void;
  generating: boolean;
  onGenerateBatch: () => void;
}

export default function DocumentBatchTab({
  docTypes, docType, setDocType, search, setSearch,
  filteredStudents, selectedStudents, toggleBatchStudent,
  selectAllFiltered, generating, onGenerateBatch,
}: DocumentBatchTabProps) {
  const selectedDocType = docTypes.find(d => d.value === docType);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" />Geração em Lote</CardTitle>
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

          <div className="p-3 bg-muted rounded-lg">
            <p className="text-sm font-medium">{selectedStudents.length} aluno(s) selecionado(s)</p>
            <p className="text-xs text-muted-foreground mt-1">
              {selectedDocType?.label} será gerado para cada aluno selecionado
            </p>
          </div>

          <Button onClick={onGenerateBatch} disabled={selectedStudents.length === 0 || generating} className="w-full">
            {generating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
            Gerar {selectedStudents.length} PDF(s)
          </Button>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Selecionar Alunos</CardTitle>
            <Button variant="outline" size="sm" onClick={selectAllFiltered}>
              {filteredStudents.every((s: any) => selectedStudents.includes(s.id)) ? "Desmarcar todos" : "Selecionar todos"}
            </Button>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar por nome, CPF ou matrícula..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10" />
                <TableHead>Nome</TableHead>
                <TableHead>Matrícula</TableHead>
                <TableHead>Data Nasc.</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStudents.slice(0, 50).map((s: any) => (
                <TableRow key={s.id} className={selectedStudents.includes(s.id) ? "bg-primary/5" : ""}>
                  <TableCell>
                    <Checkbox checked={selectedStudents.includes(s.id)} onCheckedChange={() => toggleBatchStudent(s.id)} />
                  </TableCell>
                  <TableCell className="font-medium">{s.full_name}</TableCell>
                  <TableCell>{s.enrollment_number || "—"}</TableCell>
                  <TableCell>{s.birth_date ? new Date(s.birth_date).toLocaleDateString("pt-BR") : "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
