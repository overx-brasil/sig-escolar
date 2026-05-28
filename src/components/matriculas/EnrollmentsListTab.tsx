import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Users, Download, FileText, Calendar } from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { MOCK_CLASSES, MOCK_ENROLLMENTS, MOCK_STUDENTS } from "@/lib/mockData";
import { cadunicoService } from "@/services/gov/cadunicoService";
import { Loader2, BadgeDollarSign } from "lucide-react";
import { toast } from "sonner";

export default function EnrollmentsListTab({ schools }: { schools: { id: string; name: string }[] }) {
  const [filterSchool, setFilterSchool] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [filterStatus, setFilterStatus] = useState("Matriculado");
  const [nameSearch, setNameSearch] = useState("");
  const [checkingCadUnico, setCheckingCadUnico] = useState<string | null>(null);
  const [cadUnicoResults, setCadUnicoResults] = useState<Record<string, any>>({});

  useEffect(() => {
    if (schools.length === 1 && !filterSchool) {
      setFilterSchool(schools[0].id);
    }
  }, [schools, filterSchool]);

  const { data: classes } = useQuery({
    queryKey: ["list-classes", filterSchool],
    enabled: !!filterSchool,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("classes")
        .select("id, name, grade, shift")
        .eq("school_id", filterSchool)
        .eq("is_active", true)
        .order("name");
      
      if (error || !data || data.length === 0) {
        return MOCK_CLASSES.filter(c => c.school_id === filterSchool);
      }
      return data;
    },
  });

  const { data: enrollments, isLoading } = useQuery({
    queryKey: ["enrollments-list", filterSchool, filterClass, filterStatus, nameSearch],
    enabled: !!filterSchool,
    queryFn: async () => {
      let query = supabase
        .from("enrollments")
        .select("id, status, enrollment_date, academic_year, student_id, class_id, students(id, full_name, cpf), classes(id, name, grade, shift, school_id)")
        .order("created_at", { ascending: false })
        .limit(200);

      if (filterStatus && filterStatus !== "todos") {
        query = query.eq("status", filterStatus);
      }

      if (filterClass) {
        query = query.eq("class_id", filterClass);
      }

      const { data, error } = await query;

      if (error || !data || data.length === 0) {
        return MOCK_ENROLLMENTS
          .filter(e => e.school_id === filterSchool)
          .map(e => {
            const student = MOCK_STUDENTS.find(s => s.id === e.student_id);
            const klass = MOCK_CLASSES.find(c => c.id === e.class_id);
            if (!student || !klass) return null;
            return {
              ...e,
              students: student,
              classes: klass
            };
          })
          .filter(Boolean)
          .filter((e: any) => {
            const matchesStatus = filterStatus === "todos" || e.status === filterStatus;
            const matchesClass = !filterClass || filterClass === "todas" || e.class_id === filterClass;
            const matchesSearch = nameSearch.length < 2 || e.students?.full_name?.toLowerCase().includes(nameSearch.toLowerCase());
            return matchesStatus && matchesClass && matchesSearch;
          });
      }

      return data;
    },
  });

  const handleExportCsv = () => {
    if (!enrollments?.length) return;
    const headers = ["Aluno", "CPF", "Turma", "Série", "Turno", "Status", "Data Matrícula", "Ano Letivo"];
    const rows = enrollments.map((e: any) => [
      e.students?.full_name, e.students?.cpf, e.classes?.name, e.classes?.grade,
      e.classes?.shift, e.status, e.enrollment_date, e.academic_year,
    ]);
    exportToCsv("matriculas.csv", headers, rows);
  };

  const handleExportPdf = () => {
    if (!enrollments?.length) return;
    const headers = ["Aluno", "CPF", "Turma", "Série", "Turno", "Status", "Data"];
    const rows = enrollments.map((e: any) => [
      e.students?.full_name, e.students?.cpf, e.classes?.name, e.classes?.grade,
      e.classes?.shift, e.status, e.enrollment_date,
    ]);
    exportToPdf({ title: "Relatório de Matrículas", headers, rows, filename: "matriculas.pdf" });
  };

  const statusConfig: Record<string, { color: string }> = {
    Matriculado: { color: "bg-emerald-500/10 text-emerald-600 border-emerald-200" },
    Transferido: { color: "bg-amber-500/10 text-amber-600 border-amber-200" },
    Cancelado: { color: "bg-rose-500/10 text-rose-600 border-rose-200" },
    Evadido: { color: "bg-slate-500/10 text-slate-600 border-slate-200" },
  };

  const handleCheckCadUnico = async (studentId: string, cpf: string) => {
    if (!cpf) {
       toast.error("O aluno não possui CPF registrado para triagem.");
       return;
    }
    setCheckingCadUnico(studentId);
    try {
       const result = await cadunicoService.consult(cpf);
       if (result) {
          setCadUnicoResults(prev => ({ ...prev, [studentId]: result }));
          toast.success("Triagem socioeconômica realizada com sucesso!");
       } else {
          toast.warning("Registro não localizado no CadÚnico.");
       }
    } catch (e) {
       toast.error("Erro ao consultar CadÚnico");
    } finally {
       setCheckingCadUnico(null);
    }
  };

  return (
    <Card className="border-primary/5 shadow-premium overflow-hidden bg-white/70 backdrop-blur-md rounded-[2.5rem]">
      <CardHeader className="border-b border-primary/5 bg-white/30 p-8">
        <div className="flex items-center justify-between flex-wrap gap-6">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-[1.5rem] bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
               <Users className="h-8 w-8" />
            </div>
            <div>
               <CardTitle className="text-2xl font-black tracking-tighter text-indigo-950 uppercase">
                  Dossier de Matrículas
               </CardTitle>
               <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-1 flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5" /> Controle de Fluxo Acadêmico Sincronizado
               </p>
            </div>
          </div>
          {enrollments && enrollments.length > 0 && (
            <div className="flex bg-white/80 p-1.5 rounded-2xl border border-primary/10 shadow-sm gap-1">
              <Button variant="ghost" size="icon" onClick={handleExportPdf} className="h-10 w-10 hover:bg-primary/5 hover:text-primary rounded-xl transition-all" title="Exportar PDF">
                <FileText className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={handleExportCsv} className="h-10 w-10 hover:bg-primary/5 hover:text-primary rounded-xl transition-all" title="Exportar CSV">
                <Download className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-8 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white/50 backdrop-blur-xl p-6 rounded-[2.5rem] border border-primary/5 shadow-premium">
          <div className="lg:col-span-3 space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-primary/60 ml-2">Unidade Escolástica</Label>
            <Select value={filterSchool} onValueChange={(v) => { setFilterSchool(v); setFilterClass(""); }}>
              <SelectTrigger className="h-14 bg-white/80 border-primary/5 rounded-2xl font-black text-[11px] uppercase px-4 shadow-sm hover:shadow-md transition-all">
                <SelectValue placeholder="Selecione a escola" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                {schools.map((s) => (
                  <SelectItem key={s.id} value={s.id} className="text-xs font-bold">{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="lg:col-span-3 space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-primary/60 ml-2">Turma Base</Label>
            <Select value={filterClass} onValueChange={setFilterClass} disabled={!filterSchool}>
              <SelectTrigger className="h-14 bg-white/80 border-primary/5 rounded-2xl font-black text-[11px] uppercase px-4 shadow-sm hover:shadow-md transition-all">
                <SelectValue placeholder="Todas as turmas" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                <SelectItem value="todas" className="text-xs font-bold uppercase">Todas as turmas</SelectItem>
                {classes?.map((c) => (
                  <SelectItem key={c.id} value={c.id} className="text-xs font-bold">{c.name} — {c.grade}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="lg:col-span-2 space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-primary/60 ml-2">Situação Atual</Label>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="h-14 bg-white/80 border-primary/5 rounded-2xl font-black text-[11px] uppercase px-4 shadow-sm hover:shadow-md transition-all">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                <SelectItem value="todos" className="text-xs font-bold uppercase">Todos os status</SelectItem>
                <SelectItem value="Matriculado" className="text-xs font-bold uppercase text-emerald-600">Matriculado</SelectItem>
                <SelectItem value="Transferido" className="text-xs font-bold uppercase text-amber-600">Transferido</SelectItem>
                <SelectItem value="Cancelado" className="text-xs font-bold uppercase text-rose-600">Cancelado</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="lg:col-span-4 space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-primary/60 ml-2">Busca Nomástica</Label>
            <div className="relative group">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40 group-focus-within:text-primary transition-all" />
              <Input
                placeholder="Pesquisar por nome ou CPF..."
                value={nameSearch}
                onChange={(e) => setNameSearch(e.target.value)}
                className="pl-12 h-14 bg-white/80 border-primary/5 rounded-2xl font-bold text-xs shadow-sm hover:shadow-md transition-all"
              />
            </div>
          </div>
        </div>

        {!filterSchool && (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
             <div className="w-20 h-20 rounded-[2rem] bg-primary/5 flex items-center justify-center text-primary/30 border border-primary/5 animate-pulse-slow">
                <Users className="h-10 w-10" />
             </div>
             <div className="space-y-2">
                <p className="text-lg font-black text-indigo-950 uppercase tracking-tighter">Aguardando Seleção de Unidade</p>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto font-medium leading-relaxed italic">
                  {schools.length === 0 ? "Nenhuma escola vinculada ao seu perimetro de gestão." : "Por favor, selecione uma unidade escolástica para carregar o dossier de matrículas."}
                </p>
             </div>
          </div>
        )}

        {filterSchool && isLoading && (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}
          </div>
        )}
        {filterSchool && !isLoading && (
          <div className="space-y-6">
            <div className="flex items-center justify-between px-2">
              <Badge className="bg-primary/5 text-primary border-none rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] shadow-sm">
                {enrollments?.length || 0} OPERAÇÕES LOCALIZADAS NA BASE
              </Badge>
            </div>
            
            <div className="rounded-[2.5rem] border border-primary/5 overflow-hidden shadow-soft bg-white/40">
              <Table>
                <TableHeader>
                  <TableRow className="bg-primary/[0.02] border-b border-primary/5">
                    <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px]">Identidade discente</TableHead>
                    <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px]">Registro Civil / INEP</TableHead>
                    <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px]">Lotação de Turma</TableHead>
                    <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] text-center">Status / Triagem</TableHead>
                    <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] text-right">Data / Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enrollments?.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-24">
                        <div className="flex flex-col items-center gap-4 opacity-30">
                           <FileText className="h-12 w-12" />
                           <p className="font-black text-xs uppercase tracking-widest">Dossier vazio para este critério</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                  {enrollments?.map((e: any, idx: number) => (
                    <TableRow key={e.id} className="group hover:bg-primary/[0.03] transition-all border-b border-primary/5 cursor-pointer">
                      <TableCell className="p-6">
                         <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-primary/40 border border-primary/5 group-hover:bg-primary/5 transition-all shadow-sm">
                               <Users className="h-5 w-5" />
                            </div>
                            <span className="text-xs font-black text-foreground uppercase tracking-tight">{e.students?.full_name}</span>
                         </div>
                      </TableCell>
                      <TableCell className="p-6 text-[10px] font-mono font-black text-muted-foreground/60 tracking-widest uppercase">
                         {e.students?.cpf || "SEM REGISTRO"}
                      </TableCell>
                      <TableCell className="p-6">
                         <div className="flex flex-col">
                            <span className="text-xs font-black text-foreground uppercase tracking-tight">{e.classes?.name}</span>
                            <span className="text-[9px] font-black text-primary/40 uppercase tracking-widest">{e.classes?.grade}</span>
                         </div>
                      </TableCell>
                      <TableCell className="p-6 text-center">
                         <div className="flex flex-col items-center gap-2">
                           <Badge className={cn("rounded-full px-4 py-1 h-6 text-[9px] font-black uppercase tracking-tighter border-none shadow-sm w-fit", 
                              statusConfig[e.status]?.color || "bg-muted text-muted-foreground")}>
                             {e.status}
                           </Badge>
                           {cadUnicoResults[e.students?.id] && (
                             <Badge className={cn("rounded-full px-3 py-0.5 text-[8px] font-black uppercase tracking-widest border-none shadow-sm", 
                                cadUnicoResults[e.students?.id].beneficiario_bolsa_familia ? "bg-emerald-500/20 text-emerald-700" : "bg-blue-500/20 text-blue-700")}>
                               {cadUnicoResults[e.students?.id].faixa_renda_per_capita?.descricao || "CadÚnico Verificado"}
                             </Badge>
                           )}
                         </div>
                      </TableCell>
                      <TableCell className="p-6 text-right">
                         <div className="flex flex-col items-end gap-2">
                           <div className="flex items-center justify-end gap-2 text-muted-foreground font-black text-[10px] tracking-widest">
                              <Calendar className="h-3.5 w-3.5 opacity-30" />
                              {e.enrollment_date ? format(new Date(e.enrollment_date), "dd/MM/yyyy") : "—"}
                           </div>
                           <Button 
                             variant="outline" 
                             size="sm" 
                             className="h-7 text-[9px] font-black uppercase tracking-widest gap-1 border-primary/10 hover:bg-primary/5 hover:text-primary"
                             onClick={(ev) => {
                                ev.stopPropagation();
                                handleCheckCadUnico(e.students?.id, e.students?.cpf);
                             }}
                             disabled={checkingCadUnico === e.students?.id}
                           >
                              {checkingCadUnico === e.students?.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <BadgeDollarSign className="h-3 w-3 text-emerald-600" />}
                              CadÚnico
                           </Button>
                         </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
