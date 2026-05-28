import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const VAAR_DEADLINES_2026 = [
  { key: "saeb_adesao", label: "Adesão ao SAEB 2026", date: "2026-05-30", conditionality: 1 },
  { key: "saeb_aplicacao", label: "Aplicação do SAEB 2026", date: "2026-10-15", conditionality: 1 },
  { key: "equidade_relatorio", label: "Relatório de Equidade Educacional", date: "2026-09-30", conditionality: 2 },
  { key: "bncc_registro", label: "Registro de Cobertura BNCC no SIMEC", date: "2026-11-30", conditionality: 3 },
  { key: "orcamento_publicacao", label: "Publicação do Orçamento Educacional", date: "2026-06-30", conditionality: 4 },
  { key: "transparencia_prestacao", label: "Prestação de Contas - Transparência", date: "2026-12-15", conditionality: 5 },
  { key: "recomposicao_simec", label: "Registro de Recomposição no SIMEC", date: "2026-11-15", conditionality: 5 },
];

const ALERT_THRESHOLDS = [30, 15, 7];

export function useVaarDeadlineAlerts() {
  const { profile } = useAuth();
  const checkedRef = useRef(false);

  useEffect(() => {
    if (!profile?.id || checkedRef.current) return;
    checkedRef.current = true;

    const checkDeadlines = async () => {
      const now = new Date();
      const upcomingDeadlines: { key: string; label: string; daysRemaining: number; conditionality: number }[] = [];

      for (const deadline of VAAR_DEADLINES_2026) {
        const deadlineDate = new Date(deadline.date);
        const diffMs = deadlineDate.getTime() - now.getTime();
        const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

        if (diffDays > 0 && diffDays <= 30) {
          const threshold = ALERT_THRESHOLDS.find(t => diffDays <= t);
          if (threshold) {
            upcomingDeadlines.push({
              key: `${deadline.key}_${threshold}d`,
              label: deadline.label,
              daysRemaining: diffDays,
              conditionality: deadline.conditionality,
            });
          }
        }
      }

      if (upcomingDeadlines.length === 0) return;

      // Check for existing notifications in last 24h to avoid duplicates
      const since = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
      const { data: existing } = await supabase
        .from("notifications")
        .select("metadata")
        .eq("user_id", profile.id)
        .eq("type", "vaar_deadline")
        .gte("created_at", since);

      const existingKeys = new Set(
        (existing || []).map((n: any) => n.metadata?.deadline_key).filter(Boolean)
      );

      for (const dl of upcomingDeadlines) {
        if (existingKeys.has(dl.key)) continue;

        await supabase.from("notifications").insert({
          user_id: profile.id,
          title: `VAAR: Prazo próximo — Cond. ${dl.conditionality}`,
          message: `${dl.label} vence em ${dl.daysRemaining} dias (${VAAR_DEADLINES_2026.find(d => dl.key.startsWith(d.key))?.date}).`,
          type: "vaar_deadline",
          module: "recursos-federais",
          metadata: { deadline_key: dl.key, days_remaining: dl.daysRemaining, conditionality: dl.conditionality },
        });
      }
    };

    checkDeadlines();
  }, [profile?.id]);
}
