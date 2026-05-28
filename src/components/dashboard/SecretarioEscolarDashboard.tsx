import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useSchoolSelector } from "@/hooks/useSchoolSelector";
import { useSecretarioEscolarDashboard } from "@/hooks/useSecretarioEscolarDashboard";
import { SchoolSelector } from "@/components/professor/SchoolSelector";
import { useNavigate } from "react-router-dom";
import { ClipboardList, RefreshCw, FileText, AlertTriangle, Plus, BarChart3, ScrollText, ArrowRightLeft, School, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function SecretarioEscolarDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { isMaster, schools, selectedSchoolId, setSelectedSchoolId, effectiveSchoolId } = useSchoolSelector();

  const schoolId = effectiveSchoolId;
  const {
    pendingEnrollments,
    transferCount,
    incompleteStudents,
    attendanceProgress,
    upcomingEvents,
    isLoading,
  } = useSecretarioEscolarDashboard(schoolId);

  const schoolName = isMaster
    ? schools?.find((s) => s.id === selectedSchoolId)?.name || "Escola"
    : profile?.full_name?.split(" ")[0] || "Escola";

  const actionCards = [
    { icon: ClipboardList, label: "Matrículas Pendentes", count: pendingEnrollments, bg: "bg-warning/10", action: "Processar", url: "/matriculas" },
    { icon: RefreshCw, label: "Transferências", count: transferCount, bg: "bg-warning/10", action: "Ver", url: "/matriculas" },
    { icon: FileText, label: "Documentos", count: null, bg: "bg-primary/10", action: "Emitir", url: "/documentos" },
    { icon: AlertTriangle, label: "Dados Incompletos", count: incompleteStudents, bg: "bg-destructive/10", action: "Completar", url: "/alunos" },
  ];

  const shortcuts = [
    { icon: Plus, label: "Nova Matrícula", url: "/matriculas" },
    { icon: BarChart3, label: "Emitir Boletim", url: "/notas" },
    { icon: ScrollText, label: "Emitir Histórico", url: "/documentos" },
    { icon: ArrowRightLeft, label: "Nova Transferência", url: "/matriculas" },
  ];

  if (isMaster && !selectedSchoolId) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Fila de Trabalho</h1>
        <SchoolSelector schools={schools} value={selectedSchoolId} onChange={setSelectedSchoolId} />
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            <School className="h-12 w-12 mx-auto mb-3 opacity-40" />
            <p>Selecione uma escola para visualizar o painel do secretário escolar.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const attPct = attendanceProgress.total > 0
    ? Math.round((attendanceProgress.done / attendanceProgress.total) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Fila de Trabalho — {schoolName}</h1>

      {isMaster && (
        <SchoolSelector schools={schools} value={selectedSchoolId} onChange={setSelectedSchoolId} />
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {actionCards.map((c) => (
            <Card key={c.label} className={cn("border", c.bg)}>
              <CardContent className="p-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <c.icon className="h-6 w-6 text-muted-foreground" />
                  <div>
                    {c.count !== null ? (
                      <p className="text-[32px] font-bold leading-tight">{c.count}</p>
                    ) : (
                      <p className="text-sm font-medium text-muted-foreground">Ação rápida</p>
                    )}
                    <p className="text-sm text-muted-foreground">{c.label}</p>
                  </div>
                </div>
                <Button className="h-12 gap-2" onClick={() => navigate(c.url)}>{c.action}</Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader><CardTitle>Frequência do Dia</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-10" />
          ) : attendanceProgress.total === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma turma ativa encontrada.</p>
          ) : (
            <>
              <p className="text-sm mb-2">
                {attendanceProgress.done} de {attendanceProgress.total} turmas com frequência lançada hoje
              </p>
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${attPct}%` }} />
              </div>
              <p className="text-sm text-muted-foreground mt-1">{attPct}% concluído</p>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Próximos Eventos</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {isLoading ? (
            <Skeleton className="h-20" />
          ) : upcomingEvents.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum evento próximo encontrado.</p>
          ) : (
            upcomingEvents.map((ev) => (
              <div key={ev.id} className="flex items-center gap-3 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-muted-foreground shrink-0 w-14">
                  {format(new Date(ev.event_date + "T12:00:00"), "dd/MM", { locale: ptBR })}
                </span>
                <span>{ev.title}</span>
                {ev.is_holiday && (
                  <span className="text-xs bg-warning/20 text-warning px-2 py-0.5 rounded">Feriado</span>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {shortcuts.map((s) => (
          <Button
            key={s.label}
            variant="outline"
            className="h-14 gap-2 text-base justify-start"
            onClick={() => navigate(s.url)}
          >
            <s.icon className="h-5 w-5" />
            {s.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
