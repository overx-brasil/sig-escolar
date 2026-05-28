import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { isMasterRole } from "@/lib/roleHelpers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, User, Download, Shirt } from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";

export function UniformStudentHistory() {
  const { profile } = useAuth();
  const [schoolFilter, setSchoolFilter] = useState<string>(profile?.school_id || "all");
  const [search, setSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-list"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      return data || [];
    },
  });

  const { data: students = [] } = useQuery({
    queryKey: ["students-uniform-history", schoolFilter],
    queryFn: async () => {
      let q = supabase.from("students").select("id, full_name, school_id, enrollment_number").eq("is_active", true).order("full_name");
      if (schoolFilter && schoolFilter !== "all") q = q.eq("school_id", schoolFilter);
      const { data } = await q;
      return data || [];
    },
  });

  const { data: distributions = [] } = useQuery({
    queryKey: ["student-distributions", selectedStudent],
    enabled: !!selectedStudent,
    queryFn: async () => {
      const { data } = await supabase
        .from("uniform_distributions")
        .select("*, uniform_items(name, category)")
        .eq("student_id", selectedStudent!)
        .order("distribution_date", { ascending: false });
      return data || [];
    },
  });

  const { data: exchanges = [] } = useQuery({
    queryKey: ["student-exchanges", selectedStudent],
    enabled: !!selectedStudent,
    queryFn: async () => {
      const { data } = await supabase
        .from("uniform_exchanges")
        .select("*, uniform_items(name, category)")
        .eq("student_id", selectedStudent!)
        .order("exchange_date", { ascending: false });
      return (data || []) as any[];
    },
  });

  const filtered = students.filter((s: any) =>
    s.full_name?.toLowerCase().includes(search.toLowerCase())
  );

  const selectedStudentData = students.find((s: any) => s.id === selectedStudent);

  const handleExport = () => {
    if (!selectedStudentData) return;
    exportToCsv(
      `historico-fardamento-${(selectedStudentData as any).full_name?.replace(/\s+/g, "-").toLowerCase()}.csv`,
      ["Item", "Categoria", "Tamanho", "Qtd", "Data", "Tipo"],
      [
        ...distributions.map((d: any) => [d.uniform_items?.name, d.uniform_items?.category, d.size, d.quantity, d.distribution_date, "Entrega"]),
        ...exchanges.map((e: any) => [e.uniform_items?.name, e.uniform_items?.category, `${e.old_size} → ${e.new_size}`, 1, e.exchange_date, e.exchange_type === "troca" ? "Troca" : "Devolução"]),
      ]
    );
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Histórico por Aluno</h2>

      <div className="flex flex-col sm:flex-row gap-3">
        <div>
          <Label className="text-xs">Escola</Label>
          <Select value={schoolFilter} onValueChange={v => { setSchoolFilter(v); setSelectedStudent(null); }}>
            <SelectTrigger className="h-12 w-56"><SelectValue placeholder="Todas" /></SelectTrigger>
            <SelectContent>
              {isMasterRole(profile?.role) && <SelectItem value="all">Todas as escolas</SelectItem>}
              {schools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex-1">
          <Label className="text-xs">Buscar aluno</Label>
          <div className="relative">
            <Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Nome do aluno..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-12" />
          </div>
        </div>
      </div>

      {!selectedStudent ? (
        <div className="grid gap-2 max-h-96 overflow-y-auto">
          {filtered.slice(0, 50).map((s: any) => (
            <Card key={s.id} className="cursor-pointer hover:bg-accent/50 transition-colors" onClick={() => setSelectedStudent(s.id)}>
              <CardContent className="py-3 flex items-center gap-3">
                <User className="h-5 w-5 text-primary shrink-0" />
                <div className="flex-1">
                  <p className="font-medium text-sm">{s.full_name}</p>
                  <p className="text-xs text-muted-foreground">Mat: {s.enrollment_number || "—"}</p>
                </div>
              </CardContent>
            </Card>
          ))}
          {filtered.length === 0 && (
            <Card><CardContent className="py-8 text-center text-muted-foreground">Nenhum aluno encontrado</CardContent></Card>
          )}
          {filtered.length > 50 && (
            <p className="text-xs text-muted-foreground text-center">Mostrando 50 de {filtered.length} — refine a busca</p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setSelectedStudent(null)}>← Voltar</Button>
              <h3 className="font-semibold">{(selectedStudentData as any)?.full_name}</h3>
            </div>
            <Button variant="outline" size="sm" onClick={handleExport} className="gap-1">
              <Download className="h-3 w-3" /> Exportar CSV
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Card>
              <CardContent className="pt-4 flex items-center gap-3">
                <Shirt className="h-6 w-6 text-primary" />
                <div>
                  <p className="text-xl font-bold">{distributions.length}</p>
                  <p className="text-xs text-muted-foreground">Itens Recebidos</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 flex items-center gap-3">
                <div className="h-6 w-6 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 text-xs font-bold">↔</div>
                <div>
                  <p className="text-xl font-bold">{exchanges.filter((e: any) => e.exchange_type === "troca").length}</p>
                  <p className="text-xs text-muted-foreground">Trocas</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 flex items-center gap-3">
                <div className="h-6 w-6 rounded-full bg-destructive/10 flex items-center justify-center text-destructive text-xs font-bold">↩</div>
                <div>
                  <p className="text-xl font-bold">{exchanges.filter((e: any) => e.exchange_type === "devolucao").length}</p>
                  <p className="text-xs text-muted-foreground">Devoluções</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {distributions.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Entregas</CardTitle></CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Tamanho</TableHead>
                      <TableHead>Qtd</TableHead>
                      <TableHead>Data</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {distributions.map((d: any) => (
                      <TableRow key={d.id}>
                        <TableCell className="font-medium">{d.uniform_items?.name}</TableCell>
                        <TableCell><Badge variant="secondary" className="text-xs">{d.uniform_items?.category}</Badge></TableCell>
                        <TableCell>{d.size}</TableCell>
                        <TableCell>{d.quantity}</TableCell>
                        <TableCell>{d.distribution_date}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {exchanges.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Trocas e Devoluções</CardTitle></CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>De → Para</TableHead>
                      <TableHead>Motivo</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {exchanges.map((e: any) => (
                      <TableRow key={e.id}>
                        <TableCell className="font-medium">{e.uniform_items?.name}</TableCell>
                        <TableCell>
                          <Badge variant={e.exchange_type === "troca" ? "secondary" : "destructive"} className="text-xs">
                            {e.exchange_type === "troca" ? "Troca" : "Devolução"}
                          </Badge>
                        </TableCell>
                        <TableCell>{e.old_size} → {e.new_size || "—"}</TableCell>
                        <TableCell className="text-sm">{e.reason || "—"}</TableCell>
                        <TableCell>{e.exchange_date}</TableCell>
                        <TableCell>
                          <Badge variant={e.status === "concluida" ? "default" : "secondary"} className="text-xs">
                            {e.status === "concluida" ? "Concluída" : "Pendente"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {distributions.length === 0 && exchanges.length === 0 && (
            <Card><CardContent className="py-8 text-center text-muted-foreground">Nenhum registro de fardamento para este aluno</CardContent></Card>
          )}
        </div>
      )}
    </div>
  );
}
