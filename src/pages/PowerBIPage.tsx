import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertTriangle, CheckCircle, XCircle, RefreshCw, ExternalLink, School, Users, GraduationCap, BookOpen, LayoutDashboard, BarChart3, PieChart as PieIcon, ShieldCheck, Sparkles, Download, ArrowRight } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell } from "recharts";
import { useNavigate } from "react-router-dom";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { PageTransition } from "@/components/ui/page-transition";
import { cn } from "@/lib/utils";

interface SchoolCompliance {
  id: string;
  name: string;
  studentsTotal: number;
  studentsComplete: number;
  teachersTotal: number;
  teachersComplete: number;
  classesTotal: number;
  classesComplete: number;
  selfComplete: boolean;
}

interface MissingField {
  field: string;
  label: string;
  count: number;
  category: string;
}

const POWERBI_URL =
  "https://app.powerbi.com/view?r=eyJrIjoiN2ViNDBjNDEtMTM0OC00ZmFhLWIyZWYtZjI1YjU0NzQzMTJhIiwidCI6IjI2ZjczODk3LWM4YWMtNGIxZS05NzhmLWVhNGMwNzc0MzRiZiJ9";

const PIE_COLORS = ["#6C5CE7", "#FDA7DF", "#A29BFE"];

function validateSchool(s: any): string[] {
  const missing: string[] = [];
  if (!s.code_inep || s.code_inep.length !== 8) missing.push("code_inep");
  if (!s.address) missing.push("address");
  if (!s.cep) missing.push("cep");
  if (!s.phone) missing.push("phone");
  return missing;
}

function validateStudent(s: any): string[] {
  const missing: string[] = [];
  if (!s.full_name) missing.push("full_name");
  if (!s.birth_date) missing.push("birth_date");
  if (!s.gender) missing.push("gender");
  if (!s.race_color) missing.push("race_color");
  if (!s.mother_name) missing.push("mother_name");
  if (!s.cpf) missing.push("cpf");
  return missing;
}

function validateTeacher(t: any): string[] {
  const missing: string[] = [];
  if (!t.full_name) missing.push("full_name");
  if (!t.cpf) missing.push("cpf");
  if (!t.education_degree) missing.push("education_degree");
  return missing;
}

function validateClass(c: any): string[] {
  const missing: string[] = [];
  if (!c.name) missing.push("name");
  if (!c.education_level) missing.push("education_level");
  if (!c.shift) missing.push("shift");
  return missing;
}

const FIELD_LABELS: Record<string, string> = {
  code_inep: "Código INEP",
  address: "Endereço",
  cep: "CEP",
  phone: "Telefone",
  full_name: "Nome completo",
  birth_date: "Data de nascimento",
  gender: "Sexo",
  race_color: "Raça/Cor",
  mother_name: "Nome da mãe",
  cpf: "CPF",
  education_degree: "Formação",
  name: "Nome da turma",
  education_level: "Nível de ensino",
  shift: "Turno",
};

export default function PowerBIPage() {
  const [iframeError, setIframeError] = useState(false);
  const navigate = useNavigate();

  const { data: schools = [], isLoading: loadingSchools, refetch: refetchSchools } = useQuery({
    queryKey: ["census-schools"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("*").eq("is_active", true);
      if (error) throw error;
      return data || [];
    },
  });

  const { data: students = [], isLoading: loadingStudents, refetch: refetchStudents } = useQuery({
    queryKey: ["census-students"],
    queryFn: async () => {
      let all: any[] = [];
      let from = 0;
      while (true) {
        const { data, error } = await supabase.from("students").select("*").eq("is_active", true).range(from, from + 999);
        if (error) throw error;
        if (!data || data.length === 0) break;
        all = all.concat(data);
        if (data.length < 1000) break;
        from += 1000;
      }
      return all;
    },
  });

  const { data: teachers = [], isLoading: loadingTeachers, refetch: refetchTeachers } = useQuery({
    queryKey: ["census-teachers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("teachers").select("*").eq("is_active", true).order("full_name");
      if (error) throw error;
      return data || [];
    },
  });

  const { data: teacherSchools = [], refetch: refetchTeacherSchools } = useQuery({
    queryKey: ["census-teacher-schools"],
    queryFn: async () => {
      const { data, error } = await supabase.from("teacher_schools").select("teacher_id, school_id");
      if (error) throw error;
      return data || [];
    },
  });

  const { data: classes = [], isLoading: loadingClasses, refetch: refetchClasses } = useQuery({
    queryKey: ["census-classes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("classes").select("*").eq("is_active", true).order("name");
      if (error) throw error;
      return data || [];
    },
  });

  const isLoading = loadingSchools || loadingStudents || loadingTeachers || loadingClasses;

  const refetchAll = () => {
    refetchSchools();
    refetchStudents();
    refetchTeachers();
    refetchTeacherSchools();
    refetchClasses();
  };

  const compliance = useMemo(() => {
    const schoolsValid = schools.filter((s) => validateSchool(s).length === 0).length;
    const studentsValid = students.filter((s) => validateStudent(s).length === 0).length;
    const teachersValid = teachers.filter((t) => validateTeacher(t).length === 0).length;
    const classesValid = classes.filter((c) => validateClass(c).length === 0).length;

    // Missing fields aggregation
    const fieldCounts: Record<string, MissingField> = {};
    const addMissing = (fields: string[], category: string) => {
      fields.forEach((f) => {
        const key = `${category}-${f}`;
        if (!fieldCounts[key]) {
          fieldCounts[key] = { field: f, label: FIELD_LABELS[f] || f, count: 0, category };
        }
        fieldCounts[key].count++;
      });
    };

    schools.forEach((s) => addMissing(validateSchool(s), "Escolas"));
    students.forEach((s) => addMissing(validateStudent(s), "Alunos"));
    teachers.forEach((t) => addMissing(validateTeacher(t), "Professores"));
    classes.forEach((c) => addMissing(validateClass(c), "Turmas"));

    const missingFields = Object.values(fieldCounts).sort((a, b) => b.count - a.count).slice(0, 10);

    // Per-school compliance
    const schoolCompliance: SchoolCompliance[] = schools.map((school) => {
      const schoolStudents = students.filter((s) => s.school_id === school.id);
      const schoolTeacherIds = teacherSchools.filter((ts) => ts.school_id === school.id).map((ts) => ts.teacher_id);
      const schoolTeachers = teachers.filter((t) => schoolTeacherIds.includes(t.id));
      const schoolClasses = classes.filter((c) => c.school_id === school.id);
      return {
        id: school.id,
        name: school.name,
        studentsTotal: schoolStudents.length,
        studentsComplete: schoolStudents.filter((s) => validateStudent(s).length === 0).length,
        teachersTotal: schoolTeachers.length,
        teachersComplete: schoolTeachers.filter((t) => validateTeacher(t).length === 0).length,
        classesTotal: schoolClasses.length,
        classesComplete: schoolClasses.filter((c) => validateClass(c).length === 0).length,
        selfComplete: validateSchool(school).length === 0,
      };
    });

    // Pie data
    const totalRecords = schools.length + students.length + teachers.length + classes.length;
    const totalComplete = schoolsValid + studentsValid + teachersValid + classesValid;
    const totalIncomplete = totalRecords - totalComplete;

    return {
      schools: { total: schools.length, valid: schoolsValid },
      students: { total: students.length, valid: studentsValid },
      teachers: { total: teachers.length, valid: teachersValid },
      classes: { total: classes.length, valid: classesValid },
      missingFields,
      schoolCompliance,
      pieData: [
        { name: "Completo", value: totalComplete },
        { name: "Pendente", value: totalIncomplete },
      ].filter((d) => d.value > 0),
    };
  }, [schools, students, teachers, teacherSchools, classes]);

  const pct = (valid: number, total: number) => (total === 0 ? 100 : Math.round((valid / total) * 100));

  const statusBadge = (valid: number, total: number) => {
    const p = pct(valid, total);
    if (p >= 90) return <Badge className="bg-emerald-500 hover:bg-emerald-600 rounded-full text-[10px] uppercase font-black tracking-tighter">Conforme</Badge>;
    if (p >= 60) return <Badge className="bg-amber-500 hover:bg-amber-600 rounded-full text-[10px] uppercase font-black tracking-tighter">Parcial</Badge>;
    return <Badge variant="destructive" className="rounded-full text-[10px] uppercase font-black tracking-tighter shadow-sm">Pendente</Badge>;
  };

  const exportCompliancePdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Relatório de Conformidade — Censo Escolar", 14, 20);
    doc.setFontSize(10);
    doc.text(`Gerado em: ${new Date().toLocaleDateString("pt-BR")}`, 14, 28);

    doc.setFontSize(12);
    doc.text("Resumo Geral", 14, 40);
    autoTable(doc, {
      startY: 44,
      head: [["Categoria", "Total", "Conformes", "Pendentes", "% Conformidade"]],
      body: [
        ["Escolas", compliance.schools.total, compliance.schools.valid, compliance.schools.total - compliance.schools.valid, `${pct(compliance.schools.valid, compliance.schools.total)}%`],
        ["Alunos", compliance.students.total, compliance.students.valid, compliance.students.total - compliance.students.valid, `${pct(compliance.students.valid, compliance.students.total)}%`],
        ["Professores", compliance.teachers.total, compliance.teachers.valid, compliance.teachers.total - compliance.teachers.valid, `${pct(compliance.teachers.valid, compliance.teachers.total)}%`],
        ["Turmas", compliance.classes.total, compliance.classes.valid, compliance.classes.total - compliance.classes.valid, `${pct(compliance.classes.valid, compliance.classes.total)}%`],
      ],
    });

    let y = (doc as any).lastAutoTable?.finalY || 80;
    doc.setFontSize(12);
    doc.text("Campos Mais Incompletos", 14, y + 10);
    autoTable(doc, {
      startY: y + 14,
      head: [["Campo", "Categoria", "Registros pendentes"]],
      body: compliance.missingFields.map((f) => [f.label, f.category, f.count]),
    });

    y = (doc as any).lastAutoTable?.finalY || 140;
    doc.setFontSize(12);
    doc.text("Conformidade por Escola", 14, y + 10);
    autoTable(doc, {
      startY: y + 14,
      head: [["Escola", "Alunos OK", "Professores OK", "Turmas OK", "Escola OK"]],
      body: compliance.schoolCompliance.map((sc) => [
        sc.name,
        `${sc.studentsComplete}/${sc.studentsTotal}`,
        `${sc.teachersComplete}/${sc.teachersTotal}`,
        `${sc.classesComplete}/${sc.classesTotal}`,
        sc.selfComplete ? "Sim" : "Não",
      ]),
      styles: { fontSize: 8 },
    });

    doc.setFontSize(8);
    doc.text("SigEscolar — Confidencial", 14, doc.internal.pageSize.height - 10);
    doc.save("conformidade-censo-escolar.pdf");
  };

  const _barData = compliance.schoolCompliance.map((sc) => ({
    name: sc.name.length > 20 ? sc.name.substring(0, 20) + "…" : sc.name,
    conformidade: sc.studentsTotal === 0 ? 100 : Math.round((sc.studentsComplete / sc.studentsTotal) * 100),
  }));

  return (
    <PageTransition>
      <div className="space-y-6 animate-in fade-in duration-500">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-2">
               <ShieldCheck className="h-6 w-6 text-primary" /> Auditória do Censo Escolar
            </h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              Status de conformidade dos dados para o Educacenso
              <Badge variant="outline" className="bg-primary/5 text-primary border-primary/10 rounded-full px-2 py-0 h-5 text-[10px] font-bold uppercase tracking-tighter">
                Matriz de Validação 2024
              </Badge>
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="flex bg-muted/30 p-1 rounded-lg border border-border/50">
               <Button onClick={exportCompliancePdf} variant="ghost" size="icon" className="h-8 w-8 hover:bg-white hover:text-primary transition-all duration-200">
                  <Download className="h-4 w-4" />
               </Button>
               <Button onClick={refetchAll} variant="ghost" size="icon" disabled={isLoading} className="h-8 w-8 hover:bg-white hover:text-primary transition-all duration-200">
                  <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
               </Button>
            </div>
            <Button onClick={() => navigate("/configuracoes")} className="h-10 gap-2 bg-primary hover:bg-primary-dark shadow-sm hover:shadow-md transition-all duration-300 rounded-lg px-4">
              <ExternalLink className="h-4 w-4" />
              <span className="hidden sm:inline">Painel Educacenso</span>
            </Button>
          </div>
        </div>

        <Tabs defaultValue="conformidade" className="w-full">
          <div className="overflow-x-auto pb-2 scrollbar-hide">
            <TabsList className="h-11 p-1 bg-white/40 backdrop-blur-md border border-primary/10 rounded-xl inline-flex min-w-full sm:min-w-0">
              <TabsTrigger value="conformidade" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-4 text-xs font-bold transition-all gap-2">
                <ShieldCheck className="h-3.5 w-3.5" /> Conformidade de Dados
              </TabsTrigger>
              <TabsTrigger value="bi" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-4 text-xs font-bold transition-all gap-2">
                <LayoutDashboard className="h-3.5 w-3.5" /> BI Estratégico (Externo)
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="conformidade" className="space-y-6 mt-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { icon: School, label: "Escolas", ...compliance.schools, color: "text-indigo-600", bg: "bg-indigo-500/10" },
                { icon: Users, label: "Alunos", ...compliance.students, color: "text-emerald-600", bg: "bg-emerald-500/10" },
                { icon: GraduationCap, label: "Professores", ...compliance.teachers, color: "text-violet-600", bg: "bg-violet-500/10" },
                { icon: BookOpen, label: "Turmas", ...compliance.classes, color: "text-amber-600", bg: "bg-amber-500/10" },
              ].map((item) => (
                <Card key={item.label} className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-2xl p-4 group hover:bg-white transition-all">
                  <div className="flex items-center justify-between mb-4">
                    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110", item.bg, item.color)}>
                      <item.icon className="h-5 w-5" />
                    </div>
                    {statusBadge(item.valid, item.total)}
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest leading-none mb-1">{item.label}</p>
                    <div className="flex items-baseline gap-2">
                       <span className="text-2xl font-black text-foreground">{item.valid}</span>
                       <span className="text-xs text-muted-foreground font-bold">/ {item.total}</span>
                    </div>
                  </div>
                  <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-tighter">
                       <span className="text-muted-foreground">Progresso</span>
                       <span className={item.color}>{pct(item.valid, item.total)}%</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className={cn("h-full rounded-full transition-all duration-1000", item.color.replace('text-', 'bg-'))} style={{ width: `${pct(item.valid, item.total)}%` }} />
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-7 gap-6">
              {/* Missing fields bar */}
              <Card className="lg:col-span-4 border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-3xl overflow-hidden">
                <CardHeader className="bg-primary/5 border-b border-primary/5 py-4">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                     <BarChart3 className="h-4 w-4 text-primary" /> Atributos Críticos Pendentes
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  {compliance.missingFields.length === 0 ? (
                    <div className="flex flex-col items-center gap-4 py-12 text-emerald-600">
                      <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center">
                         <CheckCircle className="h-8 w-8" />
                      </div>
                      <span className="font-bold text-sm tracking-tight">Base de dados 100% íntegra!</span>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={320}>
                      <BarChart data={compliance.missingFields} layout="vertical" margin={{ left: 100, right: 30 }}>
                        <XAxis type="number" hide />
                        <YAxis dataKey="label" type="category" width={100} tick={{ fontSize: 10, fontWeight: 700, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                        <Tooltip cursor={{ fill: 'rgba(108, 92, 231, 0.05)' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} />
                        <Bar dataKey="count" fill="#6C5CE7" radius={[0, 10, 10, 0]} barSize={24} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* Status Pie */}
              <Card className="lg:col-span-3 border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-3xl overflow-hidden">
                <CardHeader className="bg-primary/5 border-b border-primary/5 py-4">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                     <PieIcon className="h-4 w-4 text-primary" /> Índice de Integridade
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-center pt-6">
                  {compliance.pieData.length === 0 ? (
                    <p className="text-muted-foreground text-xs font-bold py-20">Aguardando dados...</p>
                  ) : (
                    <div className="relative w-full">
                       <ResponsiveContainer width="100%" height={280}>
                        <PieChart>
                          <Pie 
                            data={compliance.pieData} 
                            cx="50%" 
                            cy="50%" 
                            innerRadius={70} 
                            outerRadius={95} 
                            paddingAngle={8}
                            dataKey="value" 
                            stroke="none"
                          >
                            {compliance.pieData.map((_, i) => (
                              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                         <p className="text-3xl font-black text-foreground">{pct(compliance.pieData[0]?.value || 0, (compliance.pieData[0]?.value || 0) + (compliance.pieData[1]?.value || 0))}%</p>
                         <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest leading-none">Íntegro</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* School details table */}
            <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-3xl overflow-hidden">
              <CardHeader className="bg-primary/5 border-b border-primary/5 py-4 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                   <School className="h-4 w-4 text-primary" /> Mapa de Calor por Escola
                </CardTitle>
                <Badge variant="outline" className="bg-white/50 border-primary/10 text-[10px] font-bold rounded-full">
                   {compliance.schoolCompliance.length} UNIDADES MONITORADAS
                </Badge>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table className="text-xs">
                    <TableHeader className="bg-muted/30">
                      <TableRow className="border-none">
                        <TableHead className="font-bold text-muted-foreground h-11">Unidade Escolar</TableHead>
                        <TableHead className="text-center font-bold text-muted-foreground">Cadastro Unidade</TableHead>
                        <TableHead className="text-center font-bold text-muted-foreground">Alunos (OK/Total)</TableHead>
                        <TableHead className="text-center font-bold text-muted-foreground">Equipe (OK/Total)</TableHead>
                        <TableHead className="text-center font-bold text-muted-foreground">Turmas (OK/Total)</TableHead>
                        <TableHead className="text-center font-bold text-muted-foreground">Status Final</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {compliance.schoolCompliance.map((sc) => {
                        const allOk =
                          sc.selfComplete &&
                          sc.studentsComplete === sc.studentsTotal &&
                          sc.teachersComplete === sc.teachersTotal &&
                          sc.classesComplete === sc.classesTotal;
                        return (
                          <TableRow key={sc.id} className="hover:bg-primary/[0.02] border-primary/5 transition-colors group">
                            <TableCell className="font-bold text-foreground py-4 flex items-center gap-2">
                               <div className="w-8 h-8 rounded-lg bg-primary/5 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all">
                                  <School className="h-4 w-4" />
                               </div>
                               {sc.name}
                            </TableCell>
                            <TableCell className="text-center">
                              <div className={cn("w-6 h-6 rounded-lg flex items-center justify-center mx-auto", 
                                sc.selfComplete ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600")}>
                                 {sc.selfComplete ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                              </div>
                            </TableCell>
                            <TableCell className="text-center font-medium">
                               <span className={sc.studentsComplete === sc.studentsTotal ? "text-emerald-600" : "text-amber-600"}>
                                  {sc.studentsComplete}
                               </span>
                               <span className="text-muted-foreground opacity-50 mx-1">/</span>
                               <span className="text-foreground">{sc.studentsTotal}</span>
                            </TableCell>
                            <TableCell className="text-center font-medium">
                               <span className={sc.teachersComplete === sc.teachersTotal ? "text-emerald-600" : "text-amber-600"}>
                                  {sc.teachersComplete}
                               </span>
                               <span className="text-muted-foreground opacity-50 mx-1">/</span>
                               <span className="text-foreground">{sc.teachersTotal}</span>
                            </TableCell>
                            <TableCell className="text-center font-medium">
                               <span className={sc.classesComplete === sc.classesTotal ? "text-emerald-600" : "text-amber-600"}>
                                  {sc.classesComplete}
                               </span>
                               <span className="text-muted-foreground opacity-50 mx-1">/</span>
                               <span className="text-foreground">{sc.classesTotal}</span>
                            </TableCell>
                            <TableCell className="text-center">
                              {allOk ? (
                                <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white border-none rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase shadow-sm">Auditada</Badge>
                              ) : (
                                <Badge variant="destructive" className="rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase shadow-sm">Crítico</Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            {/* AI Call to Action */}
            <div className="bg-gradient-to-r from-primary to-indigo-600 p-6 rounded-3xl text-white shadow-premium flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden relative group">
               <div className="absolute right-0 top-0 opacity-10 transform translate-x-1/4 -translate-y-1/4 group-hover:rotate-12 transition-transform duration-700">
                  <Sparkles className="w-64 h-64" />
               </div>
               <div className="space-y-2 relative z-10">
                  <h3 className="text-xl font-bold tracking-tight flex items-center gap-2">
                     <Sparkles className="h-5 w-5 text-amber-300" /> Assistência na Correção de Dados
                  </h3>
                  <p className="text-sm text-white/80 max-w-xl">
                     Nossa IA detectou inconsistências no padrão de preenchimento do Educacenso. Clique para iniciar a correção guiada e garantir a validação do Censo Escolar 2024.
                  </p>
               </div>
               <Button className="bg-white text-primary hover:bg-white/90 border-none rounded-2xl h-12 px-6 font-bold flex items-center gap-2 shadow-lg transition-all active:scale-95 group relative z-10">
                  Começar Correção <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
               </Button>
            </div>
          </TabsContent>

          <TabsContent value="bi" className="mt-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {iframeError ? (
              <Card className="border-dashed border-primary/20 bg-primary/[0.02] rounded-3xl overflow-hidden shadow-sm">
                <CardContent className="py-32 text-center text-muted-foreground flex flex-col items-center gap-4">
                  <div className="w-20 h-20 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-600">
                    <AlertTriangle className="h-10 w-10" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-foreground text-lg tracking-tight">Falha na Conexão Estratégica</p>
                    <p className="text-sm max-w-xs mx-auto">
                      O servidor do Power BI não respondeu no tempo esperado ou as permissões de acesso expiraram.
                    </p>
                  </div>
                  <Button variant="outline" onClick={() => window.location.reload()} className="mt-4 rounded-xl px-8 border-primary/10">
                     Tentar Novamente
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="w-full rounded-[2rem] border border-primary/10 overflow-hidden bg-white shadow-premium relative group" style={{ height: "calc(100vh - 220px)" }}>
                <iframe
                  title="Painel Power BI"
                  src={POWERBI_URL}
                  className="w-full h-full border-0"
                  allowFullScreen
                  onError={() => setIframeError(true)}
                />
                <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                   <Badge className="bg-primary/80 backdrop-blur-md border-none text-[10px] font-bold rounded-lg px-2 py-1 flex items-center gap-1.5 shadow-sm">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live Data
                   </Badge>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </PageTransition>
  );
}
