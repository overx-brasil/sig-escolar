import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import { drawRadarChart } from "@/lib/pdfReportGenerator";
import { FileText, MessageSquare, AlertTriangle, Accessibility, CalendarDays, Download, Users } from "lucide-react";

function notaColor(nota: number) {
  if (nota >= 7) return "bg-success text-success-foreground";
  if (nota >= 5) return "bg-warning text-warning-foreground";
  return "bg-destructive text-destructive-foreground";
}

function progressColor(status: string) {
  switch (status) {
    case "alcançada": return "bg-success";
    case "avançando": return "bg-primary";
    case "em_andamento": return "bg-warning";
    case "estagnada": return "bg-destructive";
    default: return "bg-muted";
  }
}

interface InclusionGoal { area: string; description: string; progressPct: number; status: string; timeframe: string; }
interface AEESession { date: string; objectives: string; observations: string; type: string; status: string; }
interface InclusionData {
  hasDisability: boolean; diagnosis: string; diagnosisCid: string | null; teaLevel: string | null;
  disabilityCategories: string[]; needsMediator: boolean; mediatorName: string | null; communicationLevel: string | null;
  pei: { id: string; status: string; approvedAt: string; familyObservations: string } | null;
  goals: InclusionGoal[]; aeeSessions: AEESession[];
}

interface ChildInfo { id: string; full_name: string; className: string; }

interface ParentStudentData {
  children: ChildInfo[];
  student: { full_name: string; className: string; schoolName: string } | null;
  grades: { name: string; grade: number }[];
  attendance: { frequency: number; monthAbsences: number; total: number };
  communications: { data: string; titulo: string }[];
  events: { data: string; titulo: string }[];
  inclusion: InclusionData | null;
  message?: string;
}

export default function PaisDashboard() {
  const { session, profile } = useAuth();
  const isDev = profile?.role === "desenvolvedor";
  const [simEmail, setSimEmail] = useState("pai@edugestao.com");
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [obsModal, setObsModal] = useState(false);
  const [obsText, setObsText] = useState("");
  const [savingObs, setSavingObs] = useState(false);

  const { data, isLoading, refetch } = useQuery<ParentStudentData>({
    queryKey: ["parent-student-data", isDev ? simEmail : "self", selectedChildId],
    queryFn: async () => {
      const bodyPayload: any = {};
      if (isDev) bodyPayload.guardian_email = simEmail;
      if (selectedChildId) bodyPayload.student_id = selectedChildId;

      const { data, error } = await supabase.functions.invoke("get-parent-student-data", { body: bodyPayload });
      if (error) {
        return {
          children: [], student: null, grades: [], attendance: { frequency: 0, monthAbsences: 0, total: 0 },
          communications: [], events: [], inclusion: null, message: error.message || "Não foi possível carregar os dados.",
        } satisfies ParentStudentData;
      }
      return data as ParentStudentData;
    },
    enabled: !!session,
  });

  const children = data?.children || [];
  const student = data?.student;
  const grades = data?.grades || [];
  const attendanceStats = data?.attendance;
  const comunicados = data?.communications || [];
  const eventos = data?.events || [];
  const inclusion = data?.inclusion;

  const studentInitials = student
    ? student.full_name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
    : "??";

  const handleSaveObservation = async () => {
    if (!obsText.trim() || !inclusion?.pei?.id) return;
    setSavingObs(true);
    try {
      const existing = inclusion.pei.familyObservations || "";
      const now = new Date().toLocaleDateString("pt-BR");
      const updated = `${existing}\n\n[${now}] ${obsText.trim()}`.trim();
      const { error } = await supabase
        .from("pei_plans")
        .update({ family_observations: updated } as any)
        .eq("id", inclusion.pei.id);
      if (error) throw error;
      toast.success("Observação enviada com sucesso!");
      setObsText("");
      setObsModal(false);
      refetch();
    } catch {
      toast.error("Erro ao enviar observação.");
    } finally {
      setSavingObs(false);
    }
  };

  // ═══ BOLETIM PDF ═══
  const handleDownloadBoletim = () => {
    if (!student || grades.length === 0) return;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const pw = doc.internal.pageSize.getWidth();
    let y = 20;

    // Header
    doc.setFillColor(27, 79, 114);
    doc.rect(0, 0, pw, 35, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Boletim Escolar", pw / 2, 15, { align: "center" });
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`${student.schoolName} — ${new Date().getFullYear()}`, pw / 2, 23, { align: "center" });
    doc.text(`${student.full_name} • ${student.className}`, pw / 2, 30, { align: "center" });
    doc.setTextColor(0, 0, 0);
    y = 45;

    // Tabela de notas
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Desempenho por Disciplina", 14, y);
    y += 8;

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    for (const g of grades) {
      const barW = 80;
      const barH = 6;
      const barX = 70;
      const pct = Math.min(g.grade / 10, 1);

      doc.text(g.name, 14, y + 4);
      // Background
      doc.setFillColor(230, 230, 230);
      doc.rect(barX, y, barW, barH, "F");
      // Fill
      const color = g.grade >= 7 ? [29, 185, 84] : g.grade >= 5 ? [201, 149, 43] : [231, 76, 60];
      doc.setFillColor(color[0], color[1], color[2]);
      doc.rect(barX, y, barW * pct, barH, "F");
      // Value
      doc.setFont("helvetica", "bold");
      doc.text(g.grade.toFixed(1), barX + barW + 4, y + 4.5);
      doc.setFont("helvetica", "normal");
      y += 10;
    }
    y += 5;

    // Radar chart
    if (grades.length >= 3) {
      const radarAxes = grades.map((g) => ({ label: g.name, value: g.grade, max: 10 }));
      y = drawRadarChart(doc, radarAxes, pw / 2, y + 25, 25, "Visão Geral", "#1B4F72");
      y += 5;
    }

    // Frequência
    if (attendanceStats) {
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Frequência", 14, y);
      y += 7;
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Frequência total: ${attendanceStats.frequency}%`, 14, y);
      y += 6;
      doc.text(`Faltas no mês atual: ${attendanceStats.monthAbsences}`, 14, y);
      y += 6;
      doc.text(`Total de registros: ${attendanceStats.total}`, 14, y);
      y += 10;
    }

    // Footer
    const now = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`Gerado em ${now} — SigEscolar • Documento confidencial`, pw / 2, doc.internal.pageSize.getHeight() - 8, { align: "center" });

    doc.save(`boletim-${student.full_name.replace(/\s+/g, "-").toLowerCase()}.pdf`);
    toast.success("Boletim PDF gerado com sucesso!");
  };

  // ═══ INCLUSÃO PDF (existente) ═══
  const handleGeneratePdf = () => {
    if (!student || !inclusion) return;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const pw = doc.internal.pageSize.getWidth();
    let y = 20;

    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Relatório de Acompanhamento Inclusivo", pw / 2, y, { align: "center" });
    y += 10;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Aluno(a): ${student.full_name}`, 14, y); y += 6;
    doc.text(`Turma: ${student.className} • Escola: ${student.schoolName}`, 14, y); y += 6;
    doc.text(`Diagnóstico: ${inclusion.diagnosis}${inclusion.diagnosisCid ? ` (CID: ${inclusion.diagnosisCid})` : ""}`, 14, y); y += 6;
    if (inclusion.teaLevel) { doc.text(`Nível TEA: ${inclusion.teaLevel}`, 14, y); y += 6; }
    y += 4;

    doc.setFontSize(12); doc.setFont("helvetica", "bold");
    doc.text("Plano Educacional Individualizado (PEI)", 14, y); y += 7;
    doc.setFontSize(10); doc.setFont("helvetica", "normal");
    if (inclusion.pei) {
      doc.text(`Status: ${inclusion.pei.status} • Aprovado em: ${inclusion.pei.approvedAt ? new Date(inclusion.pei.approvedAt).toLocaleDateString("pt-BR") : "—"}`, 14, y);
    } else {
      doc.text("PEI ainda não criado para este aluno.", 14, y);
    }
    y += 8;

    if (inclusion.goals.length > 0) {
      doc.setFontSize(12); doc.setFont("helvetica", "bold");
      doc.text("Metas e Progresso", 14, y); y += 7;
      doc.setFontSize(9); doc.setFont("helvetica", "normal");
      for (const g of inclusion.goals) {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.text(`• [${g.area}] ${g.description}`, 14, y, { maxWidth: pw - 28 }); y += 5;
        doc.text(`  Progresso: ${g.progressPct}% — ${g.status.replace("_", " ")}`, 14, y); y += 6;
      }
      y += 4;
    }

    if (inclusion.aeeSessions.length > 0) {
      doc.setFontSize(12); doc.setFont("helvetica", "bold");
      doc.text("Últimas Sessões AEE", 14, y); y += 7;
      doc.setFontSize(9); doc.setFont("helvetica", "normal");
      for (const s of inclusion.aeeSessions) {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.text(`${s.date} — ${s.objectives || ""}`, 14, y, { maxWidth: pw - 28 }); y += 5;
        if (s.observations) { doc.text(`  Obs: ${s.observations}`, 14, y, { maxWidth: pw - 28 }); y += 5; }
        y += 2;
      }
    }

    const now = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
    doc.setFontSize(8);
    doc.text(`Gerado em ${now} — SigEscolar`, pw / 2, doc.internal.pageSize.getHeight() - 8, { align: "center" });
    doc.save(`relatorio-inclusao-${student.full_name.replace(/\s+/g, "-").toLowerCase()}.pdf`);
    toast.success("Relatório PDF gerado!");
  };

  if (isLoading) {
    return (
      <div className="max-w-lg mx-auto space-y-4 p-4">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-4">
      {/* Dev simulation panel */}
      {isDev && (
        <Card className="border-dashed border-warning">
          <CardContent className="pt-4 space-y-2">
            <Label className="text-xs text-warning font-bold">🔧 Modo Dev — Simular pai/responsável</Label>
            <Input value={simEmail} onChange={(e) => setSimEmail(e.target.value)} placeholder="guardian_email do responsável" className="text-sm" />
          </CardContent>
        </Card>
      )}

      {/* ═══ SELETOR DE FILHOS ═══ */}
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

      {/* Cabeçalho do aluno */}
      <div className="flex items-center gap-4 p-4">
        <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xl font-bold">
          {studentInitials}
        </div>
        <div className="flex-1">
          <h1 className="text-lg">{student?.full_name || "Aluno não vinculado"}</h1>
          <p className="text-sm text-muted-foreground">
            {student ? `${student.className} • ${student.schoolName}` : (data?.message || "Vincule seu e-mail ao cadastro do aluno para ver os dados")}
          </p>
        </div>
      </div>

      {/* ═══ ALERTA FALTAS CRÍTICAS ═══ */}
      {attendanceStats && attendanceStats.monthAbsences >= 5 && (
        <Card className="border-2 border-destructive bg-destructive/5">
          <CardContent className="pt-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-destructive">Atenção: {attendanceStats.monthAbsences} faltas neste mês</p>
              <p className="text-xs text-muted-foreground mt-1">
                Frequência abaixo do esperado. Entre em contato com a escola para entender a situação.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Notas + Botão Boletim */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Notas</CardTitle>
            {grades.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleDownloadBoletim} className="gap-1">
                <Download className="h-4 w-4" /> Boletim
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {grades.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {grades.map((n) => (
                <Badge key={n.name} className={cn("text-sm py-1 px-3", notaColor(n.grade))}>
                  {n.name}: {n.grade.toFixed(1)}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhuma nota lançada ainda.</p>
          )}
        </CardContent>
      </Card>

      {/* Frequência */}
      <Card>
        <CardHeader><CardTitle className="text-lg">Frequência</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Frequência total</span>
              <span className={cn("font-bold", (attendanceStats?.frequency ?? 0) >= 75 ? "text-success" : "text-destructive")}>
                {attendanceStats?.frequency ?? 0}%
              </span>
            </div>
            <div className="h-3 bg-muted rounded-full overflow-hidden">
              <div
                className={cn("h-full rounded-full", (attendanceStats?.frequency ?? 0) >= 75 ? "bg-success" : "bg-destructive")}
                style={{ width: `${attendanceStats?.frequency ?? 0}%` }}
              />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">Faltas no mês: {attendanceStats?.monthAbsences ?? 0}</p>
        </CardContent>
      </Card>

      {/* ═══ SEÇÃO INCLUSIVA ═══ */}
      {inclusion?.hasDisability && (
        <Card className="border-2 border-primary/30 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Accessibility className="h-5 w-5 text-primary" />
              Acompanhamento Inclusivo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary" className="text-sm">{inclusion.diagnosis}</Badge>
              {inclusion.diagnosisCid && <Badge variant="outline" className="text-xs">CID: {inclusion.diagnosisCid}</Badge>}
              {inclusion.teaLevel && <Badge className="bg-blue-500/10 text-blue-700 border-blue-300 text-xs">{inclusion.teaLevel}</Badge>}
              {inclusion.needsMediator && <Badge variant="outline" className="text-xs">Mediador: {inclusion.mediatorName || "Sim"}</Badge>}
            </div>

            {inclusion.pei ? (
              <div className="p-3 bg-success/10 border border-success/30 rounded-lg">
                <p className="text-sm font-medium text-success">
                  ✅ PEI ativo desde {inclusion.pei.approvedAt ? new Date(inclusion.pei.approvedAt).toLocaleDateString("pt-BR") : "—"}
                </p>
              </div>
            ) : (
              <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                <p className="text-sm text-destructive">PEI ainda não criado — solicite à escola a elaboração do Plano Educacional Individualizado.</p>
              </div>
            )}

            {inclusion.goals.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Metas do PEI</p>
                {inclusion.goals.map((g, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground truncate max-w-[70%]">{g.area}</span>
                      <span className="font-medium">{g.progressPct}%</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className={cn("h-full rounded-full transition-all", progressColor(g.status))} style={{ width: `${g.progressPct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {inclusion.aeeSessions.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium flex items-center gap-1">
                  <CalendarDays className="h-4 w-4" /> Últimas Sessões AEE
                </p>
                {inclusion.aeeSessions.slice(0, 3).map((s, i) => (
                  <div key={i} className="flex gap-3 text-sm">
                    <span className="text-muted-foreground shrink-0 w-12">{s.date}</span>
                    <span className="truncate">{s.objectives || s.type || "Sessão registrada"}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={handleGeneratePdf} className="flex-1">
                <FileText className="h-4 w-4 mr-1" /> Ver Relatório
              </Button>
              {inclusion.pei && (
                <Button variant="outline" size="sm" onClick={() => { setObsText(""); setObsModal(true); }} className="flex-1">
                  <MessageSquare className="h-4 w-4 mr-1" /> Enviar Observação
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Próximos Eventos */}
      <Card>
        <CardHeader><CardTitle className="text-lg">Próximos Eventos</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {eventos.length > 0 ? eventos.map((e, i) => (
            <div key={i} className="flex items-center gap-3 text-sm">
              <span className="text-muted-foreground shrink-0 w-12">{e.data}</span>
              <span>{e.titulo}</span>
            </div>
          )) : (
            <p className="text-sm text-muted-foreground">Nenhum evento próximo.</p>
          )}
        </CardContent>
      </Card>

      {/* Comunicados */}
      <Card>
        <CardHeader><CardTitle className="text-lg">Comunicados</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {comunicados.length > 0 ? comunicados.map((c, i) => (
            <div key={i} className="flex items-center gap-3 text-sm">
              <span className="text-muted-foreground shrink-0 w-12">{c.data}</span>
              <span>{c.titulo}</span>
            </div>
          )) : (
            <p className="text-sm text-muted-foreground">Nenhum comunicado recente.</p>
          )}
        </CardContent>
      </Card>

      {/* Modal de Observação */}
      <Dialog open={obsModal} onOpenChange={setObsModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enviar Observação para o PEI</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Sua observação será registrada no Plano Educacional Individualizado do(a) {student?.full_name}.
          </p>
          <Textarea value={obsText} onChange={(e) => setObsText(e.target.value)}
            placeholder="Descreva suas observações sobre o desenvolvimento do(a) aluno(a) em casa, comportamentos, avanços ou preocupações..."
            rows={5}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setObsModal(false)}>Cancelar</Button>
            <Button onClick={handleSaveObservation} disabled={savingObs || !obsText.trim()}>
              {savingObs ? "Enviando..." : "Enviar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
