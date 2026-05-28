/**
 * check-compliance-alerts
 * 
 * Scheduled Edge Function that detects overdue mental health law compliance
 * obligations and creates notifications for school directors and the Secretariat.
 * 
 * Runs daily via pg_cron. Checks for:
 * 1. Obligations with status 'nao_iniciado' that haven't been updated in 30+ days
 * 2. Schools with NO compliance records at all (never registered)
 */

import { createServiceClient } from "../_shared/response.ts";
import { corsHeaders } from "../_shared/response.ts";

const OVERDUE_DAYS = 30;

const LAW_LABELS: Record<string, string> = {
  "13935_2019": "Lei 13.935/2019",
  "14819_2024": "Lei 14.819/2024",
  "pl4057_2023": "PL 4057/2023",
  "14254_2021": "Lei 14.254/2021",
};

const LAW_OBLIGATIONS: Record<string, string[]> = {
  "13935_2019": ["has_psychologist", "implementation_deadline", "individual_collective_care"],
  "14819_2024": ["psychosocial_promotion", "intersectoral_articulation", "professional_training", "mental_health_monitoring"],
  "pl4057_2023": ["mandatory_psychologist_400", "multiprofessional_teams", "indicator_monitoring", "mental_health_seal"],
  "14254_2021": ["early_identification", "specialized_referral", "school_therapeutic_support", "teacher_training", "school_health_articulation"],
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const startMs = Date.now();
  const traceId = crypto.randomUUID();

  try {
    const supabase = createServiceClient();
    const cutoffDate = new Date(Date.now() - OVERDUE_DAYS * 24 * 60 * 60 * 1000).toISOString();

    // 1. Get all active schools
    const { data: schools, error: schoolsErr } = await supabase
      .from("schools")
      .select("id, name")
      .eq("is_active", true);

    if (schoolsErr) throw schoolsErr;
    if (!schools || schools.length === 0) {
      return new Response(JSON.stringify({ traceId, message: "No active schools", ms: Date.now() - startMs }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Get all compliance records
    const { data: compliance, error: compErr } = await supabase
      .from("mental_health_law_compliance")
      .select("school_id, law_key, obligation_key, status, updated_at, created_at");

    if (compErr) throw compErr;

    // 3. Get directors (to send notifications)
    const { data: directors, error: dirErr } = await supabase
      .from("profiles")
      .select("id, school_id, role")
      .in("role", ["diretor", "coordenador_pedagogico"])
      .not("school_id", "is", null);

    if (dirErr) throw dirErr;

    // 4. Get secretaria users
    const { data: secretariaUsers, error: secErr } = await supabase
      .from("profiles")
      .select("id, role")
      .in("role", ["secretaria_educacao", "desenvolvedor"]);

    if (secErr) throw secErr;

    const notifications: {
      user_id: string;
      title: string;
      message: string;
      type: string;
      module: string;
      metadata: Record<string, unknown>;
    }[] = [];

    const overdueSchools: string[] = [];

    for (const school of schools) {
      const schoolCompliance = (compliance ?? []).filter((c) => c.school_id === school.id);
      const overdueItems: string[] = [];

      for (const [lawKey, obligations] of Object.entries(LAW_OBLIGATIONS)) {
        for (const obKey of obligations) {
          const record = schoolCompliance.find(
            (c) => c.law_key === lawKey && c.obligation_key === obKey
          );

          const isOverdue =
            !record ||
            (record.status === "nao_iniciado" &&
              new Date(record.updated_at ?? record.created_at ?? "2000-01-01") < new Date(cutoffDate));

          if (isOverdue) {
            overdueItems.push(`${LAW_LABELS[lawKey] ?? lawKey}`);
          }
        }
      }

      if (overdueItems.length > 0) {
        overdueSchools.push(school.name);
        const uniqueLaws = [...new Set(overdueItems)];
        const message = `A escola ${school.name} possui ${overdueItems.length} obrigação(ões) pendente(s) há mais de ${OVERDUE_DAYS} dias nas leis: ${uniqueLaws.join(", ")}. Acesse Saúde Mental → Legislação para atualizar.`;

        // Notify school directors
        const schoolDirectors = (directors ?? []).filter((d) => d.school_id === school.id);
        for (const director of schoolDirectors) {
          notifications.push({
            user_id: director.id,
            title: "⚠️ Conformidade Legal Pendente",
            message,
            type: "warning",
            module: "saude_mental",
            metadata: {
              school_id: school.id,
              overdue_count: overdueItems.length,
              laws: uniqueLaws,
            },
          });
        }
      }
    }

    // Notify secretaria with consolidated summary
    if (overdueSchools.length > 0 && secretariaUsers && secretariaUsers.length > 0) {
      const summaryMessage = `${overdueSchools.length} escola(s) possuem obrigações de saúde mental pendentes há mais de ${OVERDUE_DAYS} dias: ${overdueSchools.slice(0, 5).join(", ")}${overdueSchools.length > 5 ? ` e mais ${overdueSchools.length - 5}` : ""}. Acesse Saúde Mental → Legislação para monitorar.`;

      for (const user of secretariaUsers) {
        notifications.push({
          user_id: user.id,
          title: "📊 Alerta de Conformidade da Rede",
          message: summaryMessage,
          type: "warning",
          module: "saude_mental",
          metadata: {
            overdue_schools_count: overdueSchools.length,
            overdue_schools: overdueSchools.slice(0, 20),
          },
        });
      }
    }

    // 5. Deduplicate: don't send if same notification already exists today
    const today = new Date().toISOString().split("T")[0];
    const { data: existingToday } = await supabase
      .from("notifications")
      .select("user_id, module")
      .eq("module", "saude_mental")
      .eq("type", "warning")
      .gte("created_at", today + "T00:00:00Z");

    const alreadyNotified = new Set(
      (existingToday ?? []).map((n) => n.user_id)
    );

    const newNotifications = notifications.filter(
      (n) => !alreadyNotified.has(n.user_id)
    );

    // 6. Insert notifications
    if (newNotifications.length > 0) {
      const { error: insertErr } = await supabase
        .from("notifications")
        .insert(newNotifications);

      if (insertErr) throw insertErr;
    }

    const result = {
      traceId,
      ts: new Date().toISOString(),
      ms: Date.now() - startMs,
      schools_checked: schools.length,
      overdue_schools: overdueSchools.length,
      notifications_created: newNotifications.length,
      notifications_skipped_dedup: notifications.length - newNotifications.length,
    };

    console.log(JSON.stringify(result));

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const errorResult = {
      traceId,
      ts: new Date().toISOString(),
      ms: Date.now() - startMs,
      error: err instanceof Error ? err.message : String(err),
    };
    console.error(JSON.stringify(errorResult));
    return new Response(JSON.stringify(errorResult), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
