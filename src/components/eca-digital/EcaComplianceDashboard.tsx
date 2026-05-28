import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle, Clock, Shield, Eye, Users, FileText, Shuffle, Target } from "lucide-react";
import QueryStateHandler from "@/components/QueryStateHandler";
import { MetricCard } from "@/components/dashboard/MetricCard";

const CATEGORIES = [
  { key: "proporcionalidade", label: "Proporcionalidade", icon: Target, desc: "Art. 24, I — Mecanismos proporcionais ao risco" },
  { key: "acuracia", label: "Acurácia", icon: Target, desc: "Art. 24, II — Precisão na aferição de idade" },
  { key: "privacidade", label: "Privacidade", icon: Shield, desc: "Art. 24, III-VIII — Proteção de dados pessoais" },
  { key: "inclusao", label: "Inclusão", icon: Users, desc: "Art. 24, IX — Acessibilidade e não-discriminação" },
  { key: "transparencia", label: "Transparência", icon: Eye, desc: "Art. 24, X — Informação clara e acessível" },
  { key: "interoperabilidade", label: "Interoperabilidade", icon: Shuffle, desc: "Art. 24, XI — Compatibilidade entre sistemas" },
] as const;

export default function EcaComplianceDashboard() {
  const { data: items = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["eca-compliance-items"],
    queryFn: async () => {
      const { data, error } = await supabase.from("eca_compliance_items").select("*");
      if (error) throw error;
      return data || [];
    },
  });

  const totalItems = items.length;
  const conformeCount = items.filter(i => i.status === "conforme").length;
  const overallPct = totalItems > 0 ? Math.round((conformeCount / totalItems) * 100) : 0;
  const criticalPending = items.filter(i => i.status === "pendente" && i.risk_level === "alto");

  const getCategoryStats = (cat: string) => {
    const catItems = items.filter(i => i.category === cat);
    const conforme = catItems.filter(i => i.status === "conforme").length;
    const total = catItems.length;
    return { conforme, total, pct: total > 0 ? Math.round((conforme / total) * 100) : 0 };
  };

  return (
    <QueryStateHandler isLoading={isLoading} isError={isError} error={error} onRetry={() => refetch()} isEmpty={false}>
      <div className="space-y-6">
        <MetricCard 
          title="Conformidade Geral — ECA Digital"
          value={<div className="flex items-center gap-4 w-full mt-2"><Progress value={overallPct} className="h-2 flex-1" /><span className="text-2xl font-bold text-primary">{overallPct}%</span></div>}
          iconComponent={Shield}
          gradient="bg-indigo-500/10 text-indigo-500"
          footer={<p className="text-[10px] text-muted-foreground uppercase font-bold mt-2">{conformeCount} de {totalItems} requisitos em conformidade</p>}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map(cat => {
            const stats = getCategoryStats(cat.key);
            const _StatusIcon = stats.pct === 100 ? CheckCircle : stats.pct > 0 ? Clock : AlertTriangle;
            const _statusColor = stats.pct === 100 ? "text-emerald-600" : stats.pct > 0 ? "text-amber-600" : "text-destructive";
            return (
              <MetricCard 
                key={cat.key}
                title={cat.label}
                value={`${stats.pct}%`}
                iconComponent={cat.icon}
                gradient={stats.pct === 100 ? "bg-emerald-500/10 text-emerald-500" : stats.pct > 0 ? "bg-amber-500/10 text-amber-500" : "bg-destructive/10 text-destructive"}
                borderColor={stats.pct === 100 ? "border-l-emerald-500" : stats.pct > 0 ? "border-l-amber-500" : "border-l-destructive"}
                valueColor={stats.pct === 100 ? "text-emerald-600" : stats.pct > 0 ? "text-amber-600" : "text-destructive"}
                footer={
                  <div className="mt-1">
                    <Progress value={stats.pct} className="h-1.5 mb-2" />
                    <p className="text-[9px] text-muted-foreground uppercase tracking-wider">{cat.desc}</p>
                    <p className="text-[10px] mt-1 font-bold text-slate-700">{stats.conforme}/{stats.total} requisitos</p>
                  </div>
                }
              />
            );
          })}
        </div>

        {criticalPending.length > 0 && (
          <Card className="border-destructive/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-4 w-4" />
                Alertas Críticos ({criticalPending.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {criticalPending.map(item => (
                  <li key={item.id} className="text-sm flex items-start gap-2">
                    <Badge variant="destructive" className="text-[10px] shrink-0">ALTO</Badge>
                    <div>
                      <p className="font-medium">{item.requirement}</p>
                      <p className="text-xs text-muted-foreground">{item.module_name} — {item.base_legal || "Sem base legal"}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {totalItems === 0 && !isLoading && (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              <FileText className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="font-medium">Nenhum item de conformidade cadastrado</p>
              <p className="text-sm mt-1">Adicione os requisitos do ECA Digital para iniciar o acompanhamento.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </QueryStateHandler>
  );
}
