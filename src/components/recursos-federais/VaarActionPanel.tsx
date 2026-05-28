import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import {
  ExternalLink, Users, BookOpen, DollarSign, TrendingUp, BarChart3,
  ClipboardCheck, Target, FileText
} from "lucide-react";

interface Props {
  conditionalityNumber: number;
}

interface ChecklistItem {
  id: string;
  action_key: string;
  action_label: string;
  completed: boolean;
  completed_at: string | null;
}

interface CondMetrics {
  label: string;
  value: string | number;
  icon: typeof Users;
  color?: string;
}

interface ActionLink {
  label: string;
  path: string;
  icon: typeof Users;
}

const COND_CONFIG: Record<number, { actions: ActionLink[]; metricsQuery: string }> = {
  1: {
    actions: [
      { label: "Verificar frequência dos alunos elegíveis", path: "/frequencia", icon: ClipboardCheck },
      { label: "Consultar relatório de alunos", path: "/relatorios", icon: FileText },
    ],
    metricsQuery: "saeb",
  },
  2: {
    actions: [
      { label: "Analisar desempenho por raça/cor", path: "/notas", icon: BarChart3 },
      { label: "Gerar relatório de equidade", path: "/relatorios", icon: FileText },
    ],
    metricsQuery: "equity",
  },
  3: {
    actions: [
      { label: "Criar planos de aula com habilidades BNCC", path: "/planejamento", icon: BookOpen },
      { label: "Consultar cobertura curricular", path: "/curriculo-computacao", icon: Target },
    ],
    metricsQuery: "bncc",
  },
  4: {
    actions: [
      { label: "Acessar painel financeiro", path: "/financeiro", icon: DollarSign },
      { label: "Verificar Portal de Transparência", path: "/transparencia", icon: ExternalLink },
      { label: "Gerar relatório de prestação de contas", path: "/contratos", icon: FileText },
    ],
    metricsQuery: "transparency",
  },
  5: {
    actions: [
      { label: "Identificar alunos em recuperação", path: "/notas", icon: TrendingUp },
      { label: "Gerenciar PEIs", path: "/inclusao", icon: Users },
      { label: "Registrar sessões AEE", path: "/inclusao", icon: ClipboardCheck },
    ],
    metricsQuery: "recovery",
  },
};

export default function VaarActionPanel({ conditionalityNumber }: Props) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const config = COND_CONFIG[conditionalityNumber];

  // Fetch checklist items
  const { data: checklist = [], isLoading: loadingChecklist } = useQuery({
    queryKey: ["vaar-checklist", conditionalityNumber],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vaar_action_checklist")
        .select("id, action_key, action_label, completed, completed_at")
        .eq("conditionality_number", conditionalityNumber)
        .eq("school_year", 2026)
        .order("action_key");
      if (error) throw error;
      return (data || []) as ChecklistItem[];
    },
  });

  // Fetch real-time metrics
  const { data: metrics = [], isLoading: loadingMetrics } = useQuery({
    queryKey: ["vaar-metrics", conditionalityNumber],
    queryFn: () => fetchMetrics(conditionalityNumber),
    staleTime: 60_000,
  });

  // Toggle checklist item
  const toggleMutation = useMutation({
    mutationFn: async ({ id, completed }: { id: string; completed: boolean }) => {
      const payload: any = {
        completed,
        completed_at: completed ? new Date().toISOString() : null,
        completed_by: completed ? user?.id : null,
      };
      const { error } = await supabase
        .from("vaar_action_checklist")
        .update(payload)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vaar-checklist", conditionalityNumber] });
      toast.success("Checklist atualizado!");
    },
    onError: () => toast.error("Erro ao atualizar checklist"),
  });

  const completedCount = checklist.filter(c => c.completed).length;
  const totalCount = checklist.length;
  const checklistPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-4 pt-2">
      {/* Real-time metrics */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
          📊 Indicadores Automáticos
        </h4>
        {loadingMetrics ? (
          <div className="grid grid-cols-2 gap-2">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {metrics.map((m, i) => {
              const Icon = m.icon;
              return (
                <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 border">
                  <Icon className={`h-4 w-4 shrink-0 ${m.color || "text-primary"}`} />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground truncate">{m.label}</p>
                    <p className="text-sm font-semibold">{m.value}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Action links */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
          🔗 Ações na Plataforma
        </h4>
        <div className="flex flex-wrap gap-2">
          {config.actions.map((action) => {
            const Icon = action.icon;
            return (
              <Button key={action.path + action.label} variant="outline" size="sm" className="gap-1.5 text-xs" asChild>
                <Link to={action.path}>
                  <Icon className="h-3.5 w-3.5" />
                  {action.label}
                </Link>
              </Button>
            );
          })}
        </div>
      </div>

      {/* Checklist */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            ✅ Checklist de Comprovação
          </h4>
          <Badge variant="outline" className="text-xs">
            {completedCount}/{totalCount} ({checklistPercent}%)
          </Badge>
        </div>
        {totalCount > 0 && (
          <Progress value={checklistPercent} className="h-1.5 mb-2" />
        )}
        {loadingChecklist ? (
          <div className="space-y-2">
            <Skeleton className="h-8" />
            <Skeleton className="h-8" />
          </div>
        ) : (
          <div className="space-y-1.5">
            {checklist.map((item) => (
              <label
                key={item.id}
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors border border-transparent hover:border-border"
              >
                <Checkbox
                  checked={item.completed}
                  onCheckedChange={(checked) =>
                    toggleMutation.mutate({ id: item.id, completed: !!checked })
                  }
                  disabled={toggleMutation.isPending}
                />
                <span className={`text-sm flex-1 ${item.completed ? "line-through text-muted-foreground" : ""}`}>
                  {item.action_label}
                </span>
                {item.completed && item.completed_at && (
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {new Date(item.completed_at).toLocaleDateString("pt-BR")}
                  </span>
                )}
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

async function fetchMetrics(condNumber: number): Promise<CondMetrics[]> {
  const metrics: CondMetrics[] = [];

  switch (condNumber) {
    case 1: {
      const { count: totalActive } = await supabase
        .from("students")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true);
      const { count: attendanceRecords } = await supabase
        .from("attendance")
        .select("*", { count: "exact", head: true });
      metrics.push(
        { label: "Alunos ativos", value: totalActive || 0, icon: Users },
        { label: "Registros de frequência", value: attendanceRecords || 0, icon: ClipboardCheck },
      );
      break;
    }
    case 2: {
      const { data: students } = await supabase
        .from("students")
        .select("race_color")
        .eq("is_active", true);
      const distribution: Record<string, number> = {};
      (students || []).forEach((s: { race_color: string | null }) => {
        const key = s.race_color || "Não informado";
        distribution[key] = (distribution[key] || 0) + 1;
      });
      const total = students?.length || 0;
      const informed = total - (distribution["Não informado"] || 0);
      metrics.push(
        { label: "Alunos com raça/cor informada", value: `${informed}/${total}`, icon: Users },
        { label: "Grupos raciais cadastrados", value: Object.keys(distribution).length, icon: BarChart3 },
      );
      break;
    }
    case 3: {
      const { count: totalClasses } = await supabase
        .from("classes")
        .select("*", { count: "exact", head: true })
        .eq("academic_year", 2026);
      const { count: bnccSkills } = await supabase
        .from("bncc_skills")
        .select("*", { count: "exact", head: true });
      metrics.push(
        { label: "Turmas em 2026", value: totalClasses || 0, icon: BookOpen },
        { label: "Habilidades BNCC cadastradas", value: bnccSkills || 0, icon: Target },
      );
      break;
    }
    case 4: {
      const { data: programs } = await supabase
        .from("budget_programs")
        .select("total_budget, executed_amount")
        .eq("academic_year", 2026);
      const totalBudget = (programs || []).reduce((s, p) => s + (p.total_budget || 0), 0);
      const executed = (programs || []).reduce((s, p) => s + (p.executed_amount || 0), 0);
      const execPct = totalBudget > 0 ? Math.round((executed / totalBudget) * 100) : 0;
      metrics.push(
        { label: "Programas orçamentários", value: programs?.length || 0, icon: DollarSign },
        {
          label: "Execução orçamentária",
          value: `${execPct}%`,
          icon: BarChart3,
          color: execPct >= 70 ? "text-emerald-600" : execPct >= 40 ? "text-amber-600" : "text-red-600",
        },
      );
      break;
    }
    case 5: {
      const { count: peiCount } = await supabase
        .from("pei_plans")
        .select("*", { count: "exact", head: true });
      const { count: aeeCount } = await supabase
        .from("aee_sessions")
        .select("*", { count: "exact", head: true });
      metrics.push(
        { label: "PEIs ativos", value: peiCount || 0, icon: Users },
        { label: "Sessões AEE registradas", value: aeeCount || 0, icon: ClipboardCheck },
      );
      break;
    }
  }

  return metrics;
}
