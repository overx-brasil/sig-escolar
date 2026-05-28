import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { School, Users, Download, FileText } from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";

export default function TeachersBySchoolTab({ schools }: { schools: { id: string; name: string }[] }) {
  const [selectedSchool, setSelectedSchool] = useState("");

  // Count teachers per school
  const { data: schoolCounts } = useQuery({
    queryKey: ["teacher-counts-by-school"],
    queryFn: async () => {
      const { data } = await supabase
        .from("teacher_schools")
        .select("school_id, schools(name)");
      const counts: Record<string, { name: string; count: number }> = {};
      (data || []).forEach((r: any) => {
        const sid = r.school_id;
        if (!counts[sid]) counts[sid] = { name: r.schools?.name || "", count: 0 };
        counts[sid].count++;
      });
      return counts;
    },
  });

  // Pre-select first school
  useEffect(() => {
    if (!selectedSchool && schools.length > 0) {
      setSelectedSchool(schools[0].id);
    }
  }, [schools, selectedSchool]);

  const isAll = selectedSchool === "__all__";

  const { data: allocations, isLoading } = useQuery({
    queryKey: ["teachers-by-school", selectedSchool],
    enabled: !!selectedSchool,
    queryFn: async () => {
      let query = supabase
        .from("teacher_schools")
        .select("*, teachers(id, full_name, cpf, role_type, employment_type, weekly_hours, functional_status, education_degree, email, phone), schools(name)")
        .order("teacher_id");
      if (!isAll) query = query.eq("school_id", selectedSchool);
      const { data, error } = await query;
      if (error) console.error("teacher_schools query error:", error);
      return data || [];
    },
  });

  const { data: classSchedules } = useQuery({
    queryKey: ["class-schedule-by-school", selectedSchool],
    enabled: !!selectedSchool,
    queryFn: async () => {
      let query = supabase
        .from("class_schedule")
        .select("teacher_id, class_id, classes!inner(school_id)");
      if (!isAll) query = query.eq("classes.school_id", selectedSchool);
      const { data } = await query;
      return data || [];
    },
  });

  const getClassCount = (teacherId: string) => {
    return new Set(classSchedules?.filter(cs => cs.teacher_id === teacherId).map(cs => cs.class_id)).size;
  };

  const handleExportCsv = () => {
    if (!allocations?.length) return;
    const headers = ["Nome", "Escola", "Função", "Vínculo", "CH Contratual", "CH Alocada", "Turmas", "Status", "E-mail"];
    const rows = allocations.map((a: any) => [
      a.teachers?.full_name, a.schools?.name, a.teachers?.role_type, a.teachers?.employment_type,
      a.teachers?.weekly_hours, a.allocated_hours, getClassCount(a.teacher_id),
      a.teachers?.functional_status, a.teachers?.email,
    ]);
    const label = isAll ? "todas_escolas" : (schools.find(s => s.id === selectedSchool)?.name || "escola");
    exportToCsv(`professores_${label}.csv`, headers, rows);
  };

  const handleExportPdf = () => {
    if (!allocations?.length) return;
    const headers = ["Nome", "Escola", "Função", "Vínculo", "CH", "Alocada", "Turmas", "Status"];
    const rows = allocations.map((a: any) => [
      a.teachers?.full_name, a.schools?.name, a.teachers?.role_type, a.teachers?.employment_type,
      a.teachers?.weekly_hours, a.allocated_hours, getClassCount(a.teacher_id),
      a.teachers?.functional_status,
    ]);
    const label = isAll ? "Todas as Escolas" : (schools.find(s => s.id === selectedSchool)?.name || "Escola");
    exportToPdf({ title: `Professores — ${label}`, headers, rows, filename: `professores_${label}.pdf` });
  };

  const totalAllocHours = allocations?.reduce((s, a) => s + (a.allocated_hours || 0), 0) || 0;
  const totalContractHours = allocations?.reduce((s, a: any) => s + (a.teachers?.weekly_hours || 0), 0) || 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2"><School className="h-5 w-5" />Professores por Escola</span>
          {allocations && allocations.length > 0 && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleExportCsv}><Download className="h-4 w-4 mr-1" />CSV</Button>
              <Button variant="outline" size="sm" onClick={handleExportPdf}><FileText className="h-4 w-4 mr-1" />PDF</Button>
            </div>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* School cards grid */}
        {schoolCounts && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {schools.map(s => {
              const count = schoolCounts[s.id]?.count || 0;
              const active = selectedSchool === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setSelectedSchool(s.id)}
                  className={`rounded-lg border p-2 text-left text-xs transition-colors hover:bg-accent ${active ? "border-primary bg-primary/10 font-semibold" : "border-border"}`}
                >
                  <div className="truncate">{s.name}</div>
                  <div className="flex items-center gap-1 mt-1 text-muted-foreground">
                    <Users className="h-3 w-3" />
                    <span>{count}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <Select value={selectedSchool} onValueChange={setSelectedSchool}>
          <SelectTrigger className="h-10 max-w-sm"><SelectValue placeholder="Selecione a escola" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">📋 Todas as escolas</SelectItem>
            {schools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>

        {selectedSchool && isLoading && (
          <div className="space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
        )}

        {selectedSchool && !isLoading && allocations && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="flex items-center gap-2 text-sm">
                <Badge variant="secondary">{allocations.length} professores</Badge>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">CH Total Contratual</p>
                <p className="text-sm font-semibold">{totalContractHours}h</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">CH Total Alocada</p>
                <div className="flex items-center gap-2">
                  <Progress value={totalContractHours > 0 ? (totalAllocHours / totalContractHours) * 100 : 0} className="h-2 flex-1" />
                  <span className="text-sm font-semibold">{totalAllocHours}h</span>
                </div>
              </div>
            </div>

            <div className="rounded-md border overflow-auto max-h-[500px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    {isAll && <TableHead>Escola</TableHead>}
                    <TableHead>Função</TableHead>
                    <TableHead>Vínculo</TableHead>
                    <TableHead>CH Contratual</TableHead>
                    <TableHead>CH Alocada</TableHead>
                    <TableHead>Turmas</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allocations.length === 0 && (
                    <TableRow><TableCell colSpan={isAll ? 8 : 7} className="text-center py-8 text-muted-foreground">Nenhum professor alocado.</TableCell></TableRow>
                  )}
                  {allocations.map((a: any) => {
                    const excess = a.allocated_hours > (a.teachers?.weekly_hours || 40);
                    return (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium">{a.teachers?.full_name}</TableCell>
                        {isAll && <TableCell className="text-xs">{a.schools?.name}</TableCell>}
                        <TableCell>{a.teachers?.role_type || "—"}</TableCell>
                        <TableCell>{a.teachers?.employment_type || "—"}</TableCell>
                        <TableCell>{a.teachers?.weekly_hours || 0}h</TableCell>
                        <TableCell>
                          <span className={excess ? "text-destructive font-bold" : ""}>{a.allocated_hours}h</span>
                          {excess && <Badge variant="destructive" className="ml-1 text-xs">!</Badge>}
                        </TableCell>
                        <TableCell>{getClassCount(a.teacher_id)}</TableCell>
                        <TableCell>
                          <Badge variant={a.teachers?.functional_status === "Ativo" ? "default" : "secondary"}>
                            {a.teachers?.functional_status || "—"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
