import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { CheckCircle, XCircle, Download, Upload, Search, FileText, AlertTriangle, Loader2 } from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";

interface ValidationError {
  entity: string;
  id: string;
  name: string;
  field: string;
  message: string;
}

interface ValidationSummary {
  category: string;
  total: number;
  valid: number;
  errors: number;
}

export default function EducacensoTab() {
  const { profile } = useAuth();
  const [validating, setValidating] = useState(false);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [summary, setSummary] = useState<ValidationSummary[]>([]);
  const [hasValidated, setHasValidated] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<string[][]>([]);
  const [importTarget, setImportTarget] = useState("schools");
  const [importing, setImporting] = useState(false);

  const { data: exportHistory = [] } = useQuery({
    queryKey: ["educacenso-exports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("educacenso_exports")
        .select("*, profiles:exported_by(full_name)")
        .order("exported_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });

  const runValidation = async () => {
    setValidating(true);
    const allErrors: ValidationError[] = [];

    try {
      // Validate schools
      const { data: schools } = await supabase.from("schools").select("*").eq("is_active", true);
      const schoolErrors: ValidationError[] = [];
      (schools || []).forEach((s: any) => {
        if (!s.code_inep || s.code_inep.length !== 8) schoolErrors.push({ entity: "Escola", id: s.id, name: s.name, field: "code_inep", message: "Código INEP deve ter 8 dígitos" });
        if (!s.address) schoolErrors.push({ entity: "Escola", id: s.id, name: s.name, field: "address", message: "Endereço obrigatório" });
        if (!s.cep) schoolErrors.push({ entity: "Escola", id: s.id, name: s.name, field: "cep", message: "CEP obrigatório" });
        if (!s.phone) schoolErrors.push({ entity: "Escola", id: s.id, name: s.name, field: "phone", message: "Telefone obrigatório" });
      });

      // Validate students
      const { data: students } = await supabase.from("students").select("*").eq("is_active", true);
      const studentErrors: ValidationError[] = [];
      (students || []).forEach((s: any) => {
        if (!s.full_name) studentErrors.push({ entity: "Aluno", id: s.id, name: s.full_name || "—", field: "full_name", message: "Nome obrigatório" });
        if (!s.birth_date) studentErrors.push({ entity: "Aluno", id: s.id, name: s.full_name, field: "birth_date", message: "Data nascimento obrigatória" });
        if (!s.gender) studentErrors.push({ entity: "Aluno", id: s.id, name: s.full_name, field: "gender", message: "Sexo obrigatório" });
        if (!s.race_color) studentErrors.push({ entity: "Aluno", id: s.id, name: s.full_name, field: "race_color", message: "Raça/Cor obrigatória" });
        if (!s.mother_name) studentErrors.push({ entity: "Aluno", id: s.id, name: s.full_name, field: "mother_name", message: "Nome da mãe obrigatório" });
      });

      // Validate teachers
      const { data: teachers } = await supabase.from("teachers").select("*").eq("is_active", true);
      const teacherErrors: ValidationError[] = [];
      (teachers || []).forEach((t: any) => {
        if (!t.full_name) teacherErrors.push({ entity: "Professor", id: t.id, name: t.full_name || "—", field: "full_name", message: "Nome obrigatório" });
        if (!t.cpf) teacherErrors.push({ entity: "Professor", id: t.id, name: t.full_name, field: "cpf", message: "CPF obrigatório" });
        if (!t.education_degree) teacherErrors.push({ entity: "Professor", id: t.id, name: t.full_name, field: "education_degree", message: "Formação obrigatória" });
      });

      // Validate classes
      const { data: classes } = await supabase.from("classes").select("*").eq("is_active", true);
      const classErrors: ValidationError[] = [];
      (classes || []).forEach((c: any) => {
        if (!c.name) classErrors.push({ entity: "Turma", id: c.id, name: c.name || "—", field: "name", message: "Nome obrigatório" });
        if (!c.education_level) classErrors.push({ entity: "Turma", id: c.id, name: c.name, field: "education_level", message: "Nível de ensino obrigatório" });
        if (!c.shift) classErrors.push({ entity: "Turma", id: c.id, name: c.name, field: "shift", message: "Turno obrigatório" });
      });

      allErrors.push(...schoolErrors, ...studentErrors, ...teacherErrors, ...classErrors);
      setErrors(allErrors);
      setSummary([
        { category: "Escolas", total: schools?.length || 0, valid: (schools?.length || 0) - new Set(schoolErrors.map(e => e.id)).size, errors: new Set(schoolErrors.map(e => e.id)).size },
        { category: "Alunos", total: students?.length || 0, valid: (students?.length || 0) - new Set(studentErrors.map(e => e.id)).size, errors: new Set(studentErrors.map(e => e.id)).size },
        { category: "Professores", total: teachers?.length || 0, valid: (teachers?.length || 0) - new Set(teacherErrors.map(e => e.id)).size, errors: new Set(teacherErrors.map(e => e.id)).size },
        { category: "Turmas", total: classes?.length || 0, valid: (classes?.length || 0) - new Set(classErrors.map(e => e.id)).size, errors: new Set(classErrors.map(e => e.id)).size },
      ]);
      setHasValidated(true);
      toast.success(`Validação concluída: ${allErrors.length} pendências encontradas`);
    } catch (err: any) {
      toast.error("Erro na validação: " + err.message);
    } finally {
      setValidating(false);
    }
  };

  const totalErrors = summary.reduce((acc, s) => acc + s.errors, 0);
  const canExport = hasValidated && totalErrors === 0;

  const handleExport = async () => {
    setExporting(true);
    try {
      const { data: schools } = await supabase.from("schools").select("*").eq("is_active", true);
      const { data: students } = await supabase.from("students").select("*, enrollments(class_id, classes(school_id, name, grade, shift, education_level))").eq("is_active", true);
      const { data: teachers } = await supabase.from("teachers").select("*").eq("is_active", true);

      // Export schools CSV
      exportToCsv("educacenso_escolas.csv",
        ["tipo_registro", "codigo_inep", "nome", "endereco", "cep", "cidade", "uf", "telefone"],
        (schools || []).map((s: any) => ["00", s.code_inep, s.name, s.address, s.cep, s.city, s.state, s.phone])
      );

      // Export students CSV
      setTimeout(() => {
        exportToCsv("educacenso_alunos.csv",
          ["tipo_registro", "nome", "data_nascimento", "sexo", "raca_cor", "nome_mae", "nacionalidade", "cpf"],
          (students || []).map((s: any) => ["51", s.full_name, s.birth_date, s.gender, s.race_color, s.mother_name, s.nationality, s.cpf])
        );
      }, 500);

      // Export teachers CSV
      setTimeout(() => {
        exportToCsv("educacenso_professores.csv",
          ["tipo_registro", "nome", "cpf", "formacao", "carga_horaria"],
          (teachers || []).map((t: any) => ["30", t.full_name, t.cpf, t.education_degree, t.weekly_hours])
        );
      }, 1000);

      // Record export
      await supabase.from("educacenso_exports").insert({
        exported_by: profile?.id,
        total_schools: schools?.length || 0,
        total_students: students?.length || 0,
        total_teachers: teachers?.length || 0,
        errors_count: 0,
        status: "Concluído",
      });

      toast.success("3 arquivos exportados com sucesso!");
    } catch (err: any) {
      toast.error("Erro na exportação: " + err.message);
    } finally {
      setExporting(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const lines = text.split("\n").filter(l => l.trim()).slice(0, 11);
      const parsed = lines.map(l => l.includes("|") ? l.split("|") : l.includes("\t") ? l.split("\t") : l.split(";"));
      setImportPreview(parsed);
    };
    reader.readAsText(file, "UTF-8");
  };

  const handleImport = async () => {
    if (!importFile || importPreview.length < 2) return;
    setImporting(true);
    try {
      const reader = new FileReader();
      const text = await new Promise<string>((resolve) => {
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.readAsText(importFile, "UTF-8");
      });
      const lines = text.split("\n").filter(l => l.trim());
      const delimiter = lines[0].includes("|") ? "|" : lines[0].includes("\t") ? "\t" : ";";
      const rows = lines.map(l => l.split(delimiter).map(c => c.trim()));
      const headers = rows[0];
      const dataRows = rows.slice(1);
      let imported = 0, updated = 0, errCount = 0;

      if (importTarget === "schools") {
        for (const row of dataRows) {
          const nameIdx = headers.findIndex(h => /nome/i.test(h));
          const inepIdx = headers.findIndex(h => /inep/i.test(h));
          const name = nameIdx >= 0 ? row[nameIdx] : null;
          const inep = inepIdx >= 0 ? row[inepIdx] : null;
          if (!name) { errCount++; continue; }
          const { data: existing } = await supabase.from("schools").select("id").eq("code_inep", inep || "").maybeSingle();
          if (existing) {
            await supabase.from("schools").update({ name }).eq("id", existing.id);
            updated++;
          } else {
            await supabase.from("schools").insert({ name, code_inep: inep });
            imported++;
          }
        }
      } else if (importTarget === "students") {
        for (const row of dataRows) {
          const nameIdx = headers.findIndex(h => /nome/i.test(h));
          const cpfIdx = headers.findIndex(h => /cpf/i.test(h));
          const name = nameIdx >= 0 ? row[nameIdx] : null;
          const cpf = cpfIdx >= 0 ? row[cpfIdx] : null;
          if (!name) { errCount++; continue; }
          if (cpf) {
            const { data: existing } = await supabase.from("students").select("id").eq("cpf", cpf).maybeSingle();
            if (existing) {
              await supabase.from("students").update({ full_name: name }).eq("id", existing.id);
              updated++;
              continue;
            }
          }
          await supabase.from("students").insert({ full_name: name, cpf, school_id: profile?.school_id } as any);
          imported++;
        }
      }

      toast.success(`${imported} importados | ${updated} atualizados | ${errCount} erros`);
      setImportFile(null);
      setImportPreview([]);
    } catch (err: any) {
      toast.error("Erro: " + err.message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <Tabs defaultValue="validator">
      <TabsList className="mb-4">
        <TabsTrigger value="validator"><Search className="h-4 w-4 mr-1" />Validador</TabsTrigger>
        <TabsTrigger value="export"><Download className="h-4 w-4 mr-1" />Exportação</TabsTrigger>
        <TabsTrigger value="import"><Upload className="h-4 w-4 mr-1" />Importação</TabsTrigger>
      </TabsList>

      {/* VALIDADOR */}
      <TabsContent value="validator" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />Validador Educacenso
            </CardTitle>
            <CardDescription>Verifica campos obrigatórios antes da exportação</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Button onClick={runValidation} disabled={validating}>
                {validating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Search className="h-4 w-4 mr-2" />}
                Executar Validação
              </Button>
              {hasValidated && (
                <Badge variant={totalErrors === 0 ? "default" : "destructive"} className="text-sm py-1 px-3">
                  {totalErrors === 0 ? <><CheckCircle className="h-4 w-4 mr-1" />✅ Pronto para exportar</> : <><XCircle className="h-4 w-4 mr-1" />❌ {totalErrors} registros com pendências</>}
                </Badge>
              )}
            </div>

            {hasValidated && (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {summary.map(s => (
                    <Card key={s.category} className="p-3">
                      <p className="text-sm font-medium text-muted-foreground">{s.category}</p>
                      <p className="text-2xl font-bold">{s.total}</p>
                      <div className="flex gap-2 mt-1">
                        <span className="text-xs text-green-600">✅ {s.valid}</span>
                        {s.errors > 0 && <span className="text-xs text-destructive">❌ {s.errors}</span>}
                      </div>
                    </Card>
                  ))}
                </div>

                {errors.length > 0 && (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Entidade</TableHead>
                        <TableHead>Nome</TableHead>
                        <TableHead>Campo</TableHead>
                        <TableHead>Pendência</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {errors.slice(0, 50).map((e, i) => (
                        <TableRow key={i}>
                          <TableCell><Badge variant="outline">{e.entity}</Badge></TableCell>
                          <TableCell className="font-medium">{e.name}</TableCell>
                          <TableCell className="font-mono text-sm">{e.field}</TableCell>
                          <TableCell className="text-sm text-muted-foreground flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3 text-amber-500" />{e.message}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
                {errors.length > 50 && <p className="text-sm text-muted-foreground text-center">... e mais {errors.length - 50} pendências</p>}
              </>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* EXPORTAÇÃO */}
      <TabsContent value="export" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Download className="h-5 w-5" />Exportação Educacenso</CardTitle>
            <CardDescription>Gera arquivos CSV no formato padrão do Educacenso</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Button onClick={handleExport} disabled={!canExport || exporting}>
                {exporting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                Exportar 3 Arquivos CSV
              </Button>
              {!canExport && (
                <p className="text-sm text-muted-foreground">
                  {!hasValidated ? "Execute a validação primeiro" : "Corrija as pendências antes de exportar"}
                </p>
              )}
            </div>

            {exportHistory.length > 0 && (
              <>
                <h4 className="font-medium mt-4">Histórico de Exportações</h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Exportado por</TableHead>
                      <TableHead>Escolas</TableHead>
                      <TableHead>Alunos</TableHead>
                      <TableHead>Professores</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {exportHistory.map((e: any) => (
                      <TableRow key={e.id}>
                        <TableCell>{new Date(e.exported_at).toLocaleDateString("pt-BR")}</TableCell>
                        <TableCell>{e.profiles?.full_name || "—"}</TableCell>
                        <TableCell>{e.total_schools}</TableCell>
                        <TableCell>{e.total_students}</TableCell>
                        <TableCell>{e.total_teachers}</TableCell>
                        <TableCell><Badge variant="default">{e.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* IMPORTAÇÃO */}
      <TabsContent value="import" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Upload className="h-5 w-5" />Importação de Dados</CardTitle>
            <CardDescription>Importe arquivos CSV/TXT com dados do Educacenso</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4 flex-wrap">
              <Select value={importTarget} onValueChange={setImportTarget}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="schools">Escolas</SelectItem>
                  <SelectItem value="students">Alunos</SelectItem>
                </SelectContent>
              </Select>
              <input type="file" accept=".csv,.txt" onChange={handleFileSelect} className="text-sm" />
            </div>

            {importPreview.length > 0 && (
              <>
                <p className="text-sm text-muted-foreground">Preview ({importPreview.length - 1} linhas de dados):</p>
                <div className="overflow-auto max-h-64 border rounded">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {importPreview[0]?.map((h, i) => <TableHead key={i} className="text-xs">{h}</TableHead>)}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {importPreview.slice(1, 11).map((row, ri) => (
                        <TableRow key={ri}>
                          {row.map((cell, ci) => <TableCell key={ci} className="text-xs py-1">{cell}</TableCell>)}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <Button onClick={handleImport} disabled={importing}>
                  {importing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FileText className="h-4 w-4 mr-2" />}
                  Importar {importTarget === "schools" ? "Escolas" : "Alunos"}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
