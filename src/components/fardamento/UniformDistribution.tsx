import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Package, Search, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export function UniformDistribution() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [schoolId, setSchoolId] = useState(profile?.school_id || "");
  const [classId, setClassId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [itemId, setItemId] = useState("");
  const [size, setSize] = useState("");

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: classes = [] } = useQuery({
    queryKey: ["classes-for-school", schoolId],
    queryFn: async () => {
      if (!schoolId) return [];
      const { data, error } = await supabase.from("classes").select("id, name, grade, shift").eq("school_id", schoolId).eq("is_active", true).order("name");
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  const { data: students = [] } = useQuery({
    queryKey: ["students-for-distribution", schoolId, classId],
    queryFn: async () => {
      if (!schoolId) return [];
      let query = supabase.from("students").select("id, full_name, enrollment_number").eq("school_id", schoolId).eq("is_active", true).order("full_name");
      if (classId && classId !== "all") {
        const { data: enrollments } = await supabase.from("enrollments").select("student_id").eq("class_id", classId).eq("status", "Matriculado");
        const studentIds = (enrollments || []).map((e: any) => e.student_id);
        if (studentIds.length === 0) return [];
        query = query.in("id", studentIds);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  const { data: items = [] } = useQuery({
    queryKey: ["uniform-items"],
    queryFn: async () => {
      const { data, error } = await supabase.from("uniform_items").select("*").eq("is_active", true).order("name");
      if (error) throw error;
      return data;
    },
  });

  // Prior distributions for duplicate detection
  const { data: priorDistributions = [] } = useQuery({
    queryKey: ["prior-distributions", schoolId, itemId],
    queryFn: async () => {
      if (!schoolId || !itemId) return [];
      const { data, error } = await supabase.from("uniform_distributions")
        .select("student_id, size, distribution_date")
        .eq("school_id", schoolId)
        .eq("item_id", itemId)
        .eq("academic_year", new Date().getFullYear());
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId && !!itemId,
  });

  const alreadyReceivedSet = new Set(priorDistributions.map((d: any) => d.student_id));

  const distributeMutation = useMutation({
    mutationFn: async () => {
      const records = Array.from(selectedStudents).map(studentId => ({
        student_id: studentId,
        school_id: schoolId,
        item_id: itemId,
        size,
        quantity: 1,
        distribution_date: new Date().toISOString().split("T")[0],
        academic_year: new Date().getFullYear(),
      }));
      const { error } = await supabase.from("uniform_distributions").insert(records);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["uniform-distributions"] });
      queryClient.invalidateQueries({ queryKey: ["prior-distributions"] });
      toast.success(`Fardamento entregue para ${selectedStudents.size} aluno(s)!`);
      setSelectedStudents(new Set());
    },
    onError: (e) => toast.error("Erro: " + e.message),
  });

  const filteredStudents = students.filter((s: any) =>
    s.full_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleStudent = (id: string) => {
    setSelectedStudents(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedStudents.size === filteredStudents.length) {
      setSelectedStudents(new Set());
    } else {
      setSelectedStudents(new Set(filteredStudents.map((s: any) => s.id)));
    }
  };

  const duplicatesSelected = Array.from(selectedStudents).filter(id => alreadyReceivedSet.has(id));

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Distribuição de Fardamento</h2>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label className="text-xs">Escola *</Label>
          <Select value={schoolId} onValueChange={v => { setSchoolId(v); setClassId(""); setSelectedStudents(new Set()); }}>
            <SelectTrigger className="h-12"><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>{schools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Turma (opcional)</Label>
          <Select value={classId} onValueChange={setClassId}>
            <SelectTrigger className="h-12"><SelectValue placeholder="Todas" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as turmas</SelectItem>
              {classes.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name} - {c.grade} ({c.shift})</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Item a Entregar *</Label>
          <Select value={itemId} onValueChange={setItemId}>
            <SelectTrigger className="h-12"><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>{items.map((i: any) => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Tamanho *</Label>
          <Input value={size} onChange={e => setSize(e.target.value)} className="h-12" placeholder="M" />
        </div>
      </div>

      {/* Duplicate warning */}
      {duplicatesSelected.length > 0 && (
        <Card className="border-amber-500/50 bg-amber-50/50">
          <CardContent className="py-3 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
            <div className="text-sm">
              <span className="font-medium text-amber-800">{duplicatesSelected.length} aluno(s) selecionado(s) já receberam este item em {new Date().getFullYear()}.</span>
              <span className="text-amber-700 ml-1">A entrega será registrada mesmo assim (duplicata).</span>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar aluno por nome..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 h-12" />
      </div>

      {schoolId && filteredStudents.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{selectedStudents.size} de {filteredStudents.length} selecionados</span>
            <Button variant="outline" size="sm" onClick={toggleAll}>
              {selectedStudents.size === filteredStudents.length ? "Desmarcar Todos" : "Selecionar Todos"}
            </Button>
          </div>

          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10"></TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Matrícula</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.map((s: any) => {
                  const alreadyReceived = alreadyReceivedSet.has(s.id);
                  return (
                    <TableRow key={s.id} className={`cursor-pointer ${alreadyReceived ? "bg-amber-50/50" : ""}`} onClick={() => toggleStudent(s.id)}>
                      <TableCell>
                        <Checkbox checked={selectedStudents.has(s.id)} onCheckedChange={() => toggleStudent(s.id)} />
                      </TableCell>
                      <TableCell className="font-medium">{s.full_name}</TableCell>
                      <TableCell>{s.enrollment_number || "—"}</TableCell>
                      <TableCell>
                        {alreadyReceived ? (
                          <Badge variant="secondary" className="text-xs">Já recebeu</Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">Pendente</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <Button className="w-full sm:w-auto h-12" disabled={selectedStudents.size === 0 || !itemId || !size || distributeMutation.isPending}
            onClick={() => distributeMutation.mutate()}>
            <Package className="h-4 w-4 mr-2" />
            {distributeMutation.isPending ? "Entregando..." : `Entregar Kit (${selectedStudents.size} alunos)`}
          </Button>
        </>
      )}

      {schoolId && filteredStudents.length === 0 && (
        <Card><CardContent className="py-8 text-center text-muted-foreground">Nenhum aluno encontrado.</CardContent></Card>
      )}
    </div>
  );
}
