import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { GraduationCap, Users, Search, School, ChevronRight, ExternalLink, Download, FileText } from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";

const PIE_COLORS = ["hsl(142, 71%, 45%)", "hsl(var(--destructive))", "hsl(var(--warning))"];

type EntityType = "students" | "teachers";

interface SchoolStat {
  schoolId: string;
  schoolName: string;
  atualizado: number;
  desatualizado: number;
  pendente: number;
  total: number;
}

interface EntityRecord {
  id: string;
  name: string;
  cpf: string | null;
  status: string;
}

function statusBadge(status: string) {
  if (status === "atualizado") return <Badge className="bg-green-600 text-white">Atualizado</Badge>;
  if (status === "desatualizado") return <Badge variant="destructive">Desatualizado</Badge>;
  return <Badge variant="secondary">Pendente</Badge>;
}

function formatCpf(cpf: string | null) {
  if (!cpf) return "—";
  const d = cpf.replace(/\D/g, "");
  if (d.length !== 11) return cpf;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function MecStudentDrilldown() {
  const navigate = useNavigate();
  const [pieFilter, setPieFilter] = useState<string | null>(null);
  const [selectedSchool, setSelectedSchool] = useState<SchoolStat | null>(null);
  const [detailSearch, setDetailSearch] = useState("");

  const { data: students } = useQuery({
    queryKey: ["mec-students-drilldown"],
    queryFn: async () => {
      const { data } = await supabase
        .from("students")
        .select("id, full_name, cpf, mec_sync_status, school_id");
      return data || [];
    },
  });

  const { data: schools } = useQuery({
    queryKey: ["schools-names"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name");
      return data || [];
    },
  });

  const schoolMap = useMemo(() => {
    const m: Record<string, string> = {};
    schools?.forEach(s => { m[s.id] = s.name; });
    return m;
  }, [schools]);

  const totals = useMemo(() => {
    if (!students) return { atualizado: 0, desatualizado: 0, pendente: 0 };
    return {
      atualizado: students.filter(s => s.mec_sync_status === "atualizado").length,
      desatualizado: students.filter(s => s.mec_sync_status === "desatualizado").length,
      pendente: students.filter(s => !s.mec_sync_status || s.mec_sync_status === "pendente").length,
    };
  }, [students]);

  const pieData = [
    { name: "Atualizado", value: totals.atualizado },
    { name: "Desatualizado", value: totals.desatualizado },
    { name: "Pendente", value: totals.pendente },
  ];

  const schoolStats = useMemo<SchoolStat[]>(() => {
    if (!students) return [];
    const map: Record<string, SchoolStat> = {};
    students.forEach(s => {
      const sid = s.school_id || "unknown";
      if (!map[sid]) map[sid] = { schoolId: sid, schoolName: schoolMap[sid] || "Sem escola", atualizado: 0, desatualizado: 0, pendente: 0, total: 0 };
      const st = s.mec_sync_status;
      if (st === "atualizado") map[sid].atualizado++;
      else if (st === "desatualizado") map[sid].desatualizado++;
      else map[sid].pendente++;
      map[sid].total++;
    });
    return Object.values(map).sort((a, b) => (b.pendente + b.desatualizado) - (a.pendente + a.desatualizado));
  }, [students, schoolMap]);

  const filteredSchools = useMemo(() => {
    if (!pieFilter) return schoolStats;
    const key = pieFilter.toLowerCase() as "atualizado" | "desatualizado" | "pendente";
    return schoolStats.filter(s => s[key] > 0);
  }, [schoolStats, pieFilter]);

  const detailRecords = useMemo<EntityRecord[]>(() => {
    if (!selectedSchool || !students) return [];
    return students
      .filter(s => s.school_id === selectedSchool.schoolId && s.mec_sync_status !== "atualizado")
      .map(s => ({ id: s.id, name: s.full_name, cpf: s.cpf, status: s.mec_sync_status || "pendente" }))
      .filter(r => !detailSearch || r.name?.toLowerCase().includes(detailSearch.toLowerCase()));
  }, [selectedSchool, students, detailSearch]);

  const handlePieClick = (_: any, index: number) => {
    const name = pieData[index]?.name?.toLowerCase() || null;
    setPieFilter(prev => prev === name ? null : name);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <GraduationCap className="h-5 w-5" /> Alunos — Status MEC
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {(() => {
          const total = totals.atualizado + totals.desatualizado + totals.pendente;
          const conformPct = total > 0 ? Math.round((totals.atualizado / total) * 100) : 0;
          return total > 0 ? (
            <div className="flex items-center gap-4 p-3 rounded-lg bg-muted/50">
              <div className="text-center min-w-[60px]">
                <p className="text-2xl font-bold text-foreground">{total.toLocaleString("pt-BR")}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
              <div className="flex-1">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">{totals.atualizado.toLocaleString("pt-BR")} em conformidade</span>
                  <span className="font-semibold text-foreground">{conformPct}%</span>
                </div>
                <Progress value={conformPct} className="h-3" />
              </div>
            </div>
          ) : null;
        })()}
        {pieData.some(d => d.value > 0) ? (
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value" label={({ name, value }) => `${name}: ${value}`} onClick={handlePieClick} className="cursor-pointer">
                {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
              </Pie>
              <RechartsTooltip />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-center text-muted-foreground py-8">Sem dados de alunos</p>
        )}

        {pieFilter && (
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="capitalize">{pieFilter}</Badge>
            <button onClick={() => setPieFilter(null)} className="text-xs text-muted-foreground underline hover:text-foreground">Limpar filtro</button>
          </div>
        )}

        {schoolStats.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-semibold flex items-center gap-1"><School className="h-4 w-4" /> Detalhamento por Escola</h4>
              <div className="flex gap-1">
                <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => {
                  const headers = ["Escola", "Atualizados", "Desatualizados", "Pendentes", "Total", "Conformidade (%)"];
                  const rows = filteredSchools.map(s => [s.schoolName, s.atualizado, s.desatualizado, s.pendente, s.total, s.total > 0 ? Math.round((s.atualizado / s.total) * 100) : 0]);
                  exportToCsv("status_mec_alunos_escolas.csv", headers, rows);
                }}><Download className="h-3 w-3" />CSV</Button>
                <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => {
                  const headers = ["Escola", "Atual.", "Desat.", "Pend.", "Total", "Conf. (%)"];
                  const rows = filteredSchools.map(s => [s.schoolName, s.atualizado, s.desatualizado, s.pendente, s.total, s.total > 0 ? `${Math.round((s.atualizado / s.total) * 100)}%` : "0%"]);
                  exportToPdf({ title: "Status MEC — Alunos por Escola", headers, rows, filename: "status_mec_alunos_escolas.pdf", orientation: "landscape" });
                }}><FileText className="h-3 w-3" />PDF</Button>
              </div>
            </div>
             <div className="overflow-x-auto">
               <Table>
                 <TableHeader>
                   <TableRow>
                     <TableHead>Escola</TableHead>
                     <TableHead className="text-center w-20">Atual.</TableHead>
                     <TableHead className="text-center w-20">Desat.</TableHead>
                     <TableHead className="text-center w-20">Pend.</TableHead>
                     <TableHead className="w-32">Progresso</TableHead>
                     <TableHead className="w-8" />
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   {filteredSchools.map(s => (
                     <TableRow key={s.schoolId} className="cursor-pointer hover:bg-muted/70" onClick={() => { setSelectedSchool(s); setDetailSearch(""); }}>
                       <TableCell className="text-sm font-medium max-w-[200px] truncate">{s.schoolName}</TableCell>
                       <TableCell className="text-center text-sm text-green-600 font-medium">{s.atualizado}</TableCell>
                       <TableCell className="text-center text-sm text-destructive font-medium">{s.desatualizado}</TableCell>
                       <TableCell className="text-center text-sm text-amber-600 font-medium">{s.pendente}</TableCell>
                       <TableCell>
                         <Progress value={s.total > 0 ? (s.atualizado / s.total) * 100 : 0} className="h-2" />
                       </TableCell>
                       <TableCell><ChevronRight className="h-4 w-4 text-muted-foreground" /></TableCell>
                     </TableRow>
                   ))}
                 </TableBody>
               </Table>
             </div>
           </div>
         )}
       </CardContent>

       <Dialog open={!!selectedSchool} onOpenChange={() => setSelectedSchool(null)}>
         <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
           <DialogHeader>
             <DialogTitle>Alunos com pendência — {selectedSchool?.schoolName}</DialogTitle>
            <DialogDescription>
              {detailRecords.length} aluno(s) com status desatualizado ou pendente
            </DialogDescription>
          </DialogHeader>
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar por nome..." value={detailSearch} onChange={e => setDetailSearch(e.target.value)} className="pl-9" />
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>CPF</TableHead>
                <TableHead>Status MEC</TableHead>
                <TableHead className="w-10">Ação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {detailRecords.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-6">Nenhum registro encontrado</TableCell></TableRow>
              ) : detailRecords.map((r, i) => (
                <TableRow key={i}>
                  <TableCell className="text-sm">{r.name}</TableCell>
                  <TableCell className="text-sm font-mono">{formatCpf(r.cpf)}</TableCell>
                  <TableCell>{statusBadge(r.status)}</TableCell>
                  <TableCell>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(`/alunos?edit=${r.id}`)}>
                            <ExternalLink className="h-4 w-4 text-primary" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Editar cadastro do aluno</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export function MecTeacherDrilldown() {
  const navigate = useNavigate();
  const [pieFilter, setPieFilter] = useState<string | null>(null);
  const [selectedSchool, setSelectedSchool] = useState<SchoolStat | null>(null);
  const [detailSearch, setDetailSearch] = useState("");

  const { data: teachers } = useQuery({
    queryKey: ["mec-teachers-drilldown"],
    queryFn: async () => {
      const { data } = await supabase
        .from("teachers")
        .select("id, full_name, cpf, mec_sync_status, teacher_schools(school_id)");
      return data || [];
    },
  });

  const { data: schools } = useQuery({
    queryKey: ["schools-names"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name");
      return data || [];
    },
  });

  const schoolMap = useMemo(() => {
    const m: Record<string, string> = {};
    schools?.forEach(s => { m[s.id] = s.name; });
    return m;
  }, [schools]);

  const totals = useMemo(() => {
    if (!teachers) return { atualizado: 0, desatualizado: 0, pendente: 0 };
    return {
      atualizado: teachers.filter(t => t.mec_sync_status === "atualizado").length,
      desatualizado: teachers.filter(t => t.mec_sync_status === "desatualizado").length,
      pendente: teachers.filter(t => !t.mec_sync_status || t.mec_sync_status === "pendente").length,
    };
  }, [teachers]);

  const pieData = [
    { name: "Atualizado", value: totals.atualizado },
    { name: "Desatualizado", value: totals.desatualizado },
    { name: "Pendente", value: totals.pendente },
  ];

  const schoolStats = useMemo<SchoolStat[]>(() => {
    if (!teachers) return [];
    const map: Record<string, SchoolStat> = {};
    teachers.forEach(t => {
      const teacherSchools = (t.teacher_schools as any[]) || [];
      const schoolIds = teacherSchools.length > 0 ? teacherSchools.map((ts: any) => ts.school_id) : ["unknown"];
      schoolIds.forEach((sid: string) => {
        if (!map[sid]) map[sid] = { schoolId: sid, schoolName: schoolMap[sid] || "Sem escola", atualizado: 0, desatualizado: 0, pendente: 0, total: 0 };
        const st = t.mec_sync_status;
        if (st === "atualizado") map[sid].atualizado++;
        else if (st === "desatualizado") map[sid].desatualizado++;
        else map[sid].pendente++;
        map[sid].total++;
      });
    });
    return Object.values(map).sort((a, b) => (b.pendente + b.desatualizado) - (a.pendente + a.desatualizado));
  }, [teachers, schoolMap]);

  const filteredSchools = useMemo(() => {
    if (!pieFilter) return schoolStats;
    const key = pieFilter.toLowerCase() as "atualizado" | "desatualizado" | "pendente";
    return schoolStats.filter(s => s[key] > 0);
  }, [schoolStats, pieFilter]);

  const detailRecords = useMemo<EntityRecord[]>(() => {
    if (!selectedSchool || !teachers) return [];
    return teachers
      .filter(t => {
        const teacherSchools = (t.teacher_schools as any[]) || [];
        const inSchool = teacherSchools.some((ts: any) => ts.school_id === selectedSchool.schoolId) || (teacherSchools.length === 0 && selectedSchool.schoolId === "unknown");
        return inSchool && t.mec_sync_status !== "atualizado";
      })
      .map(t => ({ id: t.id, name: t.full_name, cpf: t.cpf, status: t.mec_sync_status || "pendente" }))
      .filter(r => !detailSearch || r.name?.toLowerCase().includes(detailSearch.toLowerCase()));
  }, [selectedSchool, teachers, detailSearch]);

  const handlePieClick = (_: any, index: number) => {
    const name = pieData[index]?.name?.toLowerCase() || null;
    setPieFilter(prev => prev === name ? null : name);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Users className="h-5 w-5" /> Professores — Status MEC
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {(() => {
          const total = totals.atualizado + totals.desatualizado + totals.pendente;
          const conformPct = total > 0 ? Math.round((totals.atualizado / total) * 100) : 0;
          return total > 0 ? (
            <div className="flex items-center gap-4 p-3 rounded-lg bg-muted/50">
              <div className="text-center min-w-[60px]">
                <p className="text-2xl font-bold text-foreground">{total.toLocaleString("pt-BR")}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
              <div className="flex-1">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">{totals.atualizado.toLocaleString("pt-BR")} em conformidade</span>
                  <span className="font-semibold text-foreground">{conformPct}%</span>
                </div>
                <Progress value={conformPct} className="h-3" />
              </div>
            </div>
          ) : null;
        })()}
        {pieData.some(d => d.value > 0) ? (
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value" label={({ name, value }) => `${name}: ${value}`} onClick={handlePieClick} className="cursor-pointer">
                {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
              </Pie>
              <RechartsTooltip />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-center text-muted-foreground py-8">Sem dados de professores</p>
        )}

        {pieFilter && (
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="capitalize">{pieFilter}</Badge>
            <button onClick={() => setPieFilter(null)} className="text-xs text-muted-foreground underline hover:text-foreground">Limpar filtro</button>
          </div>
        )}

        {schoolStats.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-semibold flex items-center gap-1"><School className="h-4 w-4" /> Detalhamento por Escola</h4>
              <div className="flex gap-1">
                <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => {
                  const headers = ["Escola", "Atualizados", "Desatualizados", "Pendentes", "Total", "Conformidade (%)"];
                  const rows = filteredSchools.map(s => [s.schoolName, s.atualizado, s.desatualizado, s.pendente, s.total, s.total > 0 ? Math.round((s.atualizado / s.total) * 100) : 0]);
                  exportToCsv("status_mec_professores_escolas.csv", headers, rows);
                }}><Download className="h-3 w-3" />CSV</Button>
                <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => {
                  const headers = ["Escola", "Atual.", "Desat.", "Pend.", "Total", "Conf. (%)"];
                  const rows = filteredSchools.map(s => [s.schoolName, s.atualizado, s.desatualizado, s.pendente, s.total, s.total > 0 ? `${Math.round((s.atualizado / s.total) * 100)}%` : "0%"]);
                  exportToPdf({ title: "Status MEC — Professores por Escola", headers, rows, filename: "status_mec_professores_escolas.pdf", orientation: "landscape" });
                }}><FileText className="h-3 w-3" />PDF</Button>
              </div>
            </div>
             <div className="overflow-x-auto">
               <Table>
                 <TableHeader>
                   <TableRow>
                     <TableHead>Escola</TableHead>
                     <TableHead className="text-center w-20">Atual.</TableHead>
                     <TableHead className="text-center w-20">Desat.</TableHead>
                     <TableHead className="text-center w-20">Pend.</TableHead>
                     <TableHead className="w-32">Progresso</TableHead>
                     <TableHead className="w-8" />
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   {filteredSchools.map(s => (
                     <TableRow key={s.schoolId} className="cursor-pointer hover:bg-muted/70" onClick={() => { setSelectedSchool(s); setDetailSearch(""); }}>
                       <TableCell className="text-sm font-medium max-w-[200px] truncate">{s.schoolName}</TableCell>
                       <TableCell className="text-center text-sm text-green-600 font-medium">{s.atualizado}</TableCell>
                       <TableCell className="text-center text-sm text-destructive font-medium">{s.desatualizado}</TableCell>
                       <TableCell className="text-center text-sm text-amber-600 font-medium">{s.pendente}</TableCell>
                       <TableCell>
                         <Progress value={s.total > 0 ? (s.atualizado / s.total) * 100 : 0} className="h-2" />
                       </TableCell>
                       <TableCell><ChevronRight className="h-4 w-4 text-muted-foreground" /></TableCell>
                     </TableRow>
                   ))}
                 </TableBody>
               </Table>
             </div>
           </div>
         )}
       </CardContent>

       <Dialog open={!!selectedSchool} onOpenChange={() => setSelectedSchool(null)}>
         <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
           <DialogHeader>
             <DialogTitle>Professores com pendência — {selectedSchool?.schoolName}</DialogTitle>
            <DialogDescription>
              {detailRecords.length} professor(es) com status desatualizado ou pendente
            </DialogDescription>
          </DialogHeader>
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar por nome..." value={detailSearch} onChange={e => setDetailSearch(e.target.value)} className="pl-9" />
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>CPF</TableHead>
                <TableHead>Status MEC</TableHead>
                <TableHead className="w-10">Ação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {detailRecords.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-6">Nenhum registro encontrado</TableCell></TableRow>
              ) : detailRecords.map((r, i) => (
                <TableRow key={i}>
                  <TableCell className="text-sm">{r.name}</TableCell>
                  <TableCell className="text-sm font-mono">{formatCpf(r.cpf)}</TableCell>
                  <TableCell>{statusBadge(r.status)}</TableCell>
                  <TableCell>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(`/professores?edit=${r.id}`)}>
                            <ExternalLink className="h-4 w-4 text-primary" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Editar cadastro do professor</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
