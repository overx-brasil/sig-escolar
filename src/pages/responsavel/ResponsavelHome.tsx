import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { AlertTriangle, BookOpen, CalendarDays, Users, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { PageTransition } from "@/components/ui/page-transition";

interface ChildInfo { id: string; full_name: string; className: string; }

interface ParentStudentData {
  children: ChildInfo[];
  student: { full_name: string; className: string; schoolName: string } | null;
  grades: { name: string; grade: number }[];
  attendance: { frequency: number; monthAbsences: number; total: number };
  communications: { data: string; titulo: string }[];
  events: { data: string; titulo: string }[];
  inclusion: any;
  message?: string;
}

export default function ResponsavelHome() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);

  const { data, isLoading } = useQuery<ParentStudentData>({
    queryKey: ["parent-student-data", "self", selectedChildId],
    queryFn: async () => {
      const bodyPayload: any = {};
      if (selectedChildId) bodyPayload.student_id = selectedChildId;
      const { data, error } = await supabase.functions.invoke("get-parent-student-data", { body: bodyPayload });
      if (error) {
        return {
          children: [], student: null, grades: [], attendance: { frequency: 0, monthAbsences: 0, total: 0 },
          communications: [], events: [], inclusion: null, message: error.message,
        } satisfies ParentStudentData;
      }
      return data as ParentStudentData;
    },
    enabled: !!session,
  });

  const children = data?.children || [];
  const student = data?.student;
  const grades = data?.grades || [];
  const att = data?.attendance;
  const comunicados = data?.communications || [];
  const eventos = data?.events || [];
  const avgGrade = grades.length > 0 ? (grades.reduce((s, g) => s + g.grade, 0) / grades.length) : 0;

  if (isLoading) {
    return (
      <div className="p-4 space-y-4 max-w-lg mx-auto">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <PageTransition>
    <div className="p-4 space-y-4 max-w-lg mx-auto">
      {/* Child Selector */}
      {children.length > 1 && (
        <Card>
          <CardContent className="pt-4">
            <Label className="text-sm font-medium flex items-center gap-2 mb-2">
              <Users className="h-4 w-4 text-primary" /> Selecionar filho(a)
            </Label>
            <Select
              value={selectedChildId || children[0]?.id || ""}
              onValueChange={(id) => setSelectedChildId(id)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o aluno" />
              </SelectTrigger>
              <SelectContent>
                {children.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.full_name} — {c.className}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      )}

      {/* Student header */}
      <div className="flex items-center gap-4 px-1">
        <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-lg font-bold shrink-0">
          {student ? student.full_name.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase() : "??"}
        </div>
        <div className="min-w-0">
          <h1 className="text-base font-semibold truncate">{student?.full_name || "Aluno não vinculado"}</h1>
          <p className="text-sm text-muted-foreground truncate">
            {student ? `${student.className} • ${student.schoolName}` : (data?.message || "Vincule seu e-mail ao cadastro")}
          </p>
        </div>
      </div>

      {/* Critical alert */}
      {att && att.monthAbsences >= 5 && (
        <Card className="border-2 border-destructive bg-destructive/5">
          <CardContent className="pt-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-destructive">{att.monthAbsences} faltas neste mês</p>
              <p className="text-xs text-muted-foreground mt-1">Entre em contato com a escola.</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate("/responsavel/notas")}>
          <CardContent className="pt-4 text-center">
            <BookOpen className="h-6 w-6 text-primary mx-auto mb-1" />
            <p className="text-2xl font-bold">{avgGrade > 0 ? avgGrade.toFixed(1) : "—"}</p>
            <p className="text-xs text-muted-foreground">Média Geral</p>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate("/responsavel/frequencia")}>
          <CardContent className="pt-4 text-center">
            <TrendingUp className="h-6 w-6 text-primary mx-auto mb-1" />
            <p className={cn("text-2xl font-bold", (att?.frequency ?? 0) >= 75 ? "text-success" : "text-destructive")}>
              {att?.frequency ?? 0}%
            </p>
            <p className="text-xs text-muted-foreground">Frequência</p>
          </CardContent>
        </Card>
      </div>

      {/* Communications */}
      <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate("/responsavel/comunicados")}>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-primary" /> Últimos Comunicados
          </CardTitle>
        </CardHeader>
        <CardContent>
          {comunicados.length > 0 ? (
            <ul className="space-y-2">
              {comunicados.slice(0, 3).map((c, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <Badge variant="outline" className="text-[10px] shrink-0">{c.data}</Badge>
                  <span className="truncate">{c.titulo}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum comunicado recente.</p>
          )}
        </CardContent>
      </Card>

      {/* Events */}
      {eventos.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" /> Próximos Eventos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {eventos.slice(0, 3).map((e, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <Badge variant="secondary" className="text-[10px] shrink-0">{e.data}</Badge>
                  <span className="truncate">{e.titulo}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Inclusion quick badge */}
      {data?.inclusion?.hasDisability && (
        <Card className="border border-primary/30 bg-primary/5 cursor-pointer" onClick={() => navigate("/responsavel/notas")}>
          <CardContent className="pt-4 flex items-center gap-3">
            <Badge className="bg-primary/10 text-primary border-primary/30">PcD</Badge>
            <span className="text-sm">{data.inclusion.diagnosis}</span>
            {data.inclusion.pei ? (
              <Badge variant="outline" className="ml-auto text-success border-success/30 text-[10px]">PEI ativo</Badge>
            ) : (
              <Badge variant="outline" className="ml-auto text-destructive border-destructive/30 text-[10px]">Sem PEI</Badge>
            )}
          </CardContent>
        </Card>
      )}
    </div>
    </PageTransition>
  );
}
