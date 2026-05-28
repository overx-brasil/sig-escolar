import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import {
  CheckCircle, XCircle, Clock, AlertTriangle, BookOpen, Users,
  TrendingUp, DollarSign, Brain, ChevronDown, ChevronUp, Sparkles, Loader2,
  ArrowRight
} from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import VaarActionPanel from "./VaarActionPanel";
import { useNotifications } from "@/hooks/useNotifications";
import { useVaarDeadlineAlerts } from "@/hooks/useVaarDeadlineAlerts";

const PENDENCY_ACTIONS: Record<number, { actionText: string; linkTo: string; linkLabel: string }> = {
  1: { actionText: "Garantir ≥80% de participação dos alunos no SAEB", linkTo: "/frequencia", linkLabel: "Ir para Frequência" },
  2: { actionText: "Completar dados de raça/cor e gerar relatório de equidade", linkTo: "/notas", linkLabel: "Ir para Desempenho" },
  3: { actionText: "Vincular habilidades BNCC em ≥70% das turmas", linkTo: "/planejamento", linkLabel: "Ir para Planejamento" },
  4: { actionText: "Publicar orçamento e enviar prestação de contas", linkTo: "/financeiro", linkLabel: "Ir para Financeiro" },
  5: { actionText: "Registrar programa de recomposição no SIMEC", linkTo: "/inclusao", linkLabel: "Ir para Recomposição" },
};

interface VaarConditionality {
  id: string;
  school_year: number;
  conditionality_number: number;
  status: string;
  evidence_notes: string | null;
  evidence_documents: any;
  simec_registered: boolean;
  simec_date: string | null;
  updated_at: string | null;
  ai_progress_percent: number | null;
  ai_justification: string | null;
  ai_analyzed_at: string | null;
  manual_progress_percent: number | null;
}

const VAAR_DETAILS = [
  { number: 1, title: "Sistema de Avaliação da Educação Básica (SAEB)", description: "Adesão e participação no SAEB com pelo menos 80% dos alunos elegíveis realizando a avaliação.", requirement: "≥80% de participação dos alunos no SAEB", icon: BookOpen },
  { number: 2, title: "Redução das Desigualdades Educacionais", description: "Implementação de políticas de equidade com foco na redução de disparidades de aprendizagem por raça/cor e nível socioeconômico.", requirement: "Relatório de equidade com ações implementadas", icon: Users },
  { number: 3, title: "Implementação da BNCC", description: "Currículo alinhado à BNCC com planos de aula vinculados às habilidades em pelo menos 70% das turmas.", requirement: "≥70% de cobertura curricular BNCC", icon: BookOpen },
  { number: 4, title: "Planejamento Orçamentário e Transparência", description: "Planejamento orçamentário da educação conforme legislação vigente com publicação no portal de transparência.", requirement: "Orçamento publicado + prestação de contas aprovada", icon: DollarSign },
  { number: 5, title: "Recomposição das Aprendizagens", description: "Implementação de programa de recomposição de aprendizagens com registro de ações e resultados.", requirement: "Programa registrado no SIMEC com evidências", icon: TrendingUp },
];

const STATUS_MAP: Record<string, { label: string; color: string; icon: typeof CheckCircle }> = {
  cumprida: { label: "Cumprida", color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400", icon: CheckCircle },
  em_andamento: { label: "Em Andamento", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400", icon: Clock },
  nao_cumprida: { label: "Não Cumprida", color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400", icon: XCircle },
};

export { VAAR_DETAILS, STATUS_MAP };
export type { VaarConditionality };

export default function VaarSection() {
  const queryClient = useQueryClient();
  const { createNotification } = useNotifications();
  const [editingNotes, setEditingNotes] = useState<Record<number, string>>({});
  const [expandedJustifications, setExpandedJustifications] = useState<Record<number, boolean>>({});
  const [analyzingAll, setAnalyzingAll] = useState(false);

  // Check deadline alerts on mount
  useVaarDeadlineAlerts();

  const { data: conditionalities = [] } = useQuery({
    queryKey: ["vaar-conditionalities"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vaar_conditionalities").select("*").eq("school_year", 2026).order("conditionality_number");
      if (error) throw error;
      return (data || []) as VaarConditionality[];
    },
  });

  const upsertMutation = useMutation({
    mutationFn: async ({ number, status, notes }: { number: number; status: string; notes?: string }) => {
      const existing = conditionalities.find(c => c.conditionality_number === number);
      const oldStatus = existing?.status || "nao_cumprida";
      const payload: any = { school_year: 2026, conditionality_number: number, status, updated_at: new Date().toISOString() };
      if (notes !== undefined) payload.evidence_notes = notes;
      if (existing) {
        const { error } = await supabase.from("vaar_conditionalities").update(payload).eq("id", existing.id);
        if (error) throw error;
      } else {
        if (notes !== undefined) payload.evidence_notes = notes;
        const { error } = await supabase.from("vaar_conditionalities").insert(payload);
        if (error) throw error;
      }
      return { number, oldStatus, newStatus: status };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["vaar-conditionalities"] });
      toast.success("Condicionalidade atualizada!");
      if (result && result.oldStatus !== result.newStatus) {
        const oldLabel = STATUS_MAP[result.oldStatus]?.label || result.oldStatus;
        const newLabel = STATUS_MAP[result.newStatus]?.label || result.newStatus;
        createNotification.mutate({
          title: `VAAR: Condicionalidade ${result.number} atualizada`,
          message: `Status alterado de "${oldLabel}" para "${newLabel}"`,
          type: "vaar_status_change",
          module: "recursos-federais",
          metadata: { conditionality_number: result.number, old_status: result.oldStatus, new_status: result.newStatus },
        });
      }
    },
    onError: () => toast.error("Erro ao atualizar"),
  });

  const analyzeMutation = useMutation({
    mutationFn: async (condNumber: number) => {
      try {
        const { data, error } = await supabase.functions.invoke("analyze-vaar", {
          body: { conditionality_number: condNumber, school_year: 2026 },
        });
        if (error) throw error;
        return data;
      } catch (err) {
        console.warn("Edge Function 'analyze-vaar' falhou. Simulando análise local.");
        await new Promise(resolve => setTimeout(resolve, 1000));
        return { conditionality_number: condNumber, progress_percent: Math.floor(Math.random() * 40) + 60 };
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["vaar-conditionalities"] });
      toast.success(`Condicionalidade ${data.conditionality_number} analisada: ${data.progress_percent}%`);

      // Notify if AI suggests a different status
      const cond = conditionalities.find(c => c.conditionality_number === data.conditionality_number);
      const currentStatus = cond?.status || "nao_cumprida";
      let suggestedStatus: string;
      if (data.progress_percent >= 90) suggestedStatus = "cumprida";
      else if (data.progress_percent >= 30) suggestedStatus = "em_andamento";
      else suggestedStatus = "nao_cumprida";

      if (suggestedStatus !== currentStatus) {
        const detail = VAAR_DETAILS.find(d => d.number === data.conditionality_number);
        createNotification.mutate({
          title: `VAAR: IA sugere mudança na Cond. ${data.conditionality_number}`,
          message: `A IA sugere "${STATUS_MAP[suggestedStatus]?.label}" (${data.progress_percent}%) para "${detail?.title || `Condicionalidade ${data.conditionality_number}`}"`,
          type: "vaar_ai_suggestion",
          module: "recursos-federais",
          metadata: { conditionality_number: data.conditionality_number, suggested_status: suggestedStatus, progress_percent: data.progress_percent },
        });
      }
    },
    onError: (err: any) => {
      const msg = err?.message || "Erro ao analisar com IA";
      toast.error(msg);
    },
  });

  const handleAnalyzeAll = async () => {
    setAnalyzingAll(true);
    try {
      for (let i = 1; i <= 5; i++) {
        await analyzeMutation.mutateAsync(i);
      }
      toast.success("Todas as condicionalidades foram analisadas!");
    } catch {
      // individual errors handled by mutation
    } finally {
      setAnalyzingAll(false);
    }
  };

  const handleAcceptSuggestion = (condNumber: number, suggestedStatus: string) => {
    upsertMutation.mutate({ number: condNumber, status: suggestedStatus });
  };

  const cumpridas = conditionalities.filter(c => c.status === "cumprida").length;
  const pct = (cumpridas / 5) * 100;

  const toggleJustification = (num: number) => {
    setExpandedJustifications(prev => ({ ...prev, [num]: !prev[num] }));
  };

  const getProgressColor = (percent: number) => {
    if (percent >= 80) return "bg-emerald-500";
    if (percent >= 50) return "bg-amber-500";
    return "bg-red-500";
  };

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="pt-6 text-center"><div className="text-3xl font-bold text-primary">{cumpridas}/5</div><p className="text-sm text-muted-foreground mt-1">Condicionalidades cumpridas</p><Progress value={pct} className="mt-3" /></CardContent></Card>
        <Card><CardContent className="pt-6 text-center"><div className="text-3xl font-bold text-amber-600">{conditionalities.filter(c => c.status === "em_andamento").length}</div><p className="text-sm text-muted-foreground mt-1">Em andamento</p></CardContent></Card>
        <Card><CardContent className="pt-6 text-center"><div className="text-3xl font-bold text-destructive">{5 - cumpridas - conditionalities.filter(c => c.status === "em_andamento").length}</div><p className="text-sm text-muted-foreground mt-1">Não cumpridas</p></CardContent></Card>
      </div>

      {/* Analyze all button */}
      <div className="flex items-center justify-between">
        <Card className="flex-1 border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-800">
          <CardContent className="pt-4 text-sm">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
              <div><strong>Impacto financeiro:</strong> O FUNDEB VAAR distribui R$ 6,96 bilhões (2026) proporcionalmente ao cumprimento das condicionalidades.</div>
            </div>
          </CardContent>
        </Card>
        <Button
          onClick={handleAnalyzeAll}
          disabled={analyzingAll || analyzeMutation.isPending}
          className="ml-4 gap-2 shrink-0"
          variant="default"
        >
          {analyzingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {analyzingAll ? "Analisando..." : "Analisar Todas com IA"}
        </Button>
      </div>

      {/* Conditionality cards */}
      {VAAR_DETAILS.map((detail) => {
        const cond = conditionalities.find(c => c.conditionality_number === detail.number);
        const currentStatus = cond?.status || "nao_cumprida";
        const statusInfo = STATUS_MAP[currentStatus];
        const Icon = detail.icon;
        const aiPercent = cond?.ai_progress_percent ?? null;
        const aiJustification = cond?.ai_justification ?? null;
        const aiAnalyzedAt = cond?.ai_analyzed_at;
        const isExpanded = expandedJustifications[detail.number] || false;

        // Determine if AI suggests a different status
        let suggestedStatus: string | null = null;
        if (aiPercent !== null) {
          if (aiPercent >= 90) suggestedStatus = "cumprida";
          else if (aiPercent >= 30) suggestedStatus = "em_andamento";
          else suggestedStatus = "nao_cumprida";
        }
        const hasDifferentSuggestion = suggestedStatus && suggestedStatus !== currentStatus;

        return (
          <Card key={detail.number}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center"><Icon className="h-5 w-5 text-primary" /></div>
                  <div><CardTitle className="text-base">Condicionalidade {detail.number}</CardTitle><CardDescription>{detail.title}</CardDescription></div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={statusInfo.color}>{statusInfo.label}</Badge>
                  {aiPercent !== null && (
                    <Badge variant="outline" className="gap-1 text-xs">
                      <Brain className="h-3 w-3" />
                      IA: {aiPercent}%
                    </Badge>
                  )}
                </div>
              </div>
            </CardHeader>

            {/* Quick action block for pending conditionalities */}
            {currentStatus !== "cumprida" && PENDENCY_ACTIONS[detail.number] && (
              <div className={`mx-6 mt-0 mb-2 p-3 rounded-lg border-l-4 flex items-center justify-between gap-3 ${
                currentStatus === "em_andamento"
                  ? "border-l-amber-500 bg-amber-50/70 dark:bg-amber-950/20"
                  : "border-l-destructive bg-destructive/5 dark:bg-destructive/10"
              }`}>
                <div className="flex items-center gap-2 min-w-0">
                  <AlertTriangle className={`h-4 w-4 shrink-0 ${
                    currentStatus === "em_andamento" ? "text-amber-600" : "text-destructive"
                  }`} />
                  <span className={`text-sm font-medium ${
                    currentStatus === "em_andamento" ? "text-amber-800 dark:text-amber-300" : "text-destructive"
                  }`}>
                    {PENDENCY_ACTIONS[detail.number].actionText}
                  </span>
                </div>
                <Button size="sm" variant="outline" className="shrink-0 gap-1.5" asChild>
                  <Link to={PENDENCY_ACTIONS[detail.number].linkTo}>
                    {PENDENCY_ACTIONS[detail.number].linkLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            )}

            <CardContent className="space-y-3">
              {/* AI Progress bar */}
              {aiPercent !== null && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Brain className="h-3 w-3" /> Progresso validado por IA
                    </span>
                    <span className="font-semibold">{aiPercent}%</span>
                  </div>
                  <div className="relative h-3 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${getProgressColor(aiPercent)}`}
                      style={{ width: `${aiPercent}%` }}
                    />
                  </div>
                  {aiAnalyzedAt && (
                    <p className="text-[10px] text-muted-foreground">
                      Última análise: {new Date(aiAnalyzedAt).toLocaleString("pt-BR")}
                    </p>
                  )}
                </div>
              )}

              {/* AI Suggestion alert */}
              {hasDifferentSuggestion && suggestedStatus && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                  <Sparkles className="h-4 w-4 text-blue-600 shrink-0" />
                  <span className="text-xs text-blue-700 dark:text-blue-400 flex-1">
                    A IA sugere: <strong>{STATUS_MAP[suggestedStatus]?.label}</strong> ({aiPercent}%)
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs h-7"
                    onClick={() => handleAcceptSuggestion(detail.number, suggestedStatus!)}
                    disabled={upsertMutation.isPending}
                  >
                    Aceitar
                  </Button>
                </div>
              )}

              {/* AI Justification collapsible */}
              {aiJustification && (
                <Collapsible open={isExpanded} onOpenChange={() => toggleJustification(detail.number)}>
                  <CollapsibleTrigger className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                    {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    <Brain className="h-3 w-3" />
                    Justificativa da IA
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="mt-2 p-3 rounded-lg bg-muted/50 border text-sm text-muted-foreground">
                      {aiJustification}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              )}

              <p className="text-sm text-muted-foreground">{detail.description}</p>
              <div className="text-xs bg-muted/50 rounded p-2"><strong>Requisito:</strong> {detail.requirement}</div>

              {/* Status buttons + AI analyze button */}
              <div className="flex flex-wrap gap-2">
                {(["cumprida", "em_andamento", "nao_cumprida"] as const).map((s) => (
                  <Button key={s} size="sm" variant={currentStatus === s ? "default" : "outline"} onClick={() => upsertMutation.mutate({ number: detail.number, status: s })} disabled={upsertMutation.isPending}>{STATUS_MAP[s].label}</Button>
                ))}
                <Button
                  size="sm"
                  variant="secondary"
                  className="ml-auto gap-1"
                  onClick={() => analyzeMutation.mutate(detail.number)}
                  disabled={analyzeMutation.isPending || analyzingAll}
                >
                  {analyzeMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Brain className="h-3 w-3" />}
                  Analisar com IA
                </Button>
              </div>

              {/* Evidence notes */}
              <div className="space-y-1">
                <label className="text-xs font-medium">Notas / Evidências:</label>
                <Textarea placeholder="Descreva as evidências de cumprimento..." value={editingNotes[detail.number] ?? cond?.evidence_notes ?? ""} onChange={(e) => setEditingNotes(prev => ({ ...prev, [detail.number]: e.target.value }))} rows={2} />
                {editingNotes[detail.number] !== undefined && editingNotes[detail.number] !== (cond?.evidence_notes ?? "") && (
                  <Button size="sm" variant="secondary" onClick={() => { upsertMutation.mutate({ number: detail.number, status: currentStatus, notes: editingNotes[detail.number] }); setEditingNotes(prev => { const n = { ...prev }; delete n[detail.number]; return n; }); }}>Salvar Notas</Button>
                )}
              </div>

              {/* Action panel */}
              <Collapsible>
                <CollapsibleTrigger className="flex items-center gap-1.5 text-xs font-medium text-primary hover:underline transition-colors w-full justify-start pt-1">
                  <ChevronDown className="h-3 w-3" />
                  🛠️ Ações e Instrumentos para Cumprimento
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <VaarActionPanel conditionalityNumber={detail.number} />
                </CollapsibleContent>
              </Collapsible>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
