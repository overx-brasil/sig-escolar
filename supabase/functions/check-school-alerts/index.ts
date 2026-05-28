import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const currentYear = new Date().getFullYear();
    const alerts: { user_id: string; title: string; message: string; type: string; module: string }[] = [];

    // 1. Check school goals at risk (current_value < 50% of target)
    const { data: goals } = await supabase
      .from("school_goals")
      .select("indicator, target_value, current_value, school_id, schools(name)")
      .eq("academic_year", currentYear);

    if (goals) {
      for (const goal of goals) {
        const pct = goal.target_value > 0 ? (goal.current_value / goal.target_value) * 100 : 0;
        if (pct < 50 && goal.target_value > 0) {
          const schoolName = (goal as any).schools?.name ?? "Escola";
          // Find directors of this school
          const { data: directors } = await supabase
            .from("profiles")
            .select("id")
            .eq("school_id", goal.school_id)
            .eq("role", "diretor")
            .eq("is_active", true);

          if (directors) {
            for (const dir of directors) {
              alerts.push({
                user_id: dir.id,
                title: `Meta em risco: ${goal.indicator}`,
                message: `${schoolName} — "${goal.indicator}" está em ${goal.current_value}/${goal.target_value} (${pct.toFixed(0)}% da meta).`,
                type: "warning",
                module: "metas",
              });
            }
          }
        }
      }
    }

    // 2. Check low attendance (classes with < 75% frequency in last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const dateStr = thirtyDaysAgo.toISOString().split("T")[0];

    const { data: recentAttendance } = await supabase
      .from("attendance")
      .select("class_id, status")
      .gte("date", dateStr);

    if (recentAttendance && recentAttendance.length > 0) {
      const byClass: Record<string, { total: number; present: number }> = {};
      for (const a of recentAttendance) {
        if (!byClass[a.class_id]) byClass[a.class_id] = { total: 0, present: 0 };
        byClass[a.class_id].total++;
        if (a.status === "Presente") byClass[a.class_id].present++;
      }

      const lowClasses = Object.entries(byClass)
        .filter(([, v]) => v.total >= 10 && (v.present / v.total) * 100 < 75)
        .map(([classId, v]) => ({ classId, pct: ((v.present / v.total) * 100).toFixed(0) }));

      if (lowClasses.length > 0) {
        // Get class details
        const classIds = lowClasses.map(c => c.classId);
        const { data: classes } = await supabase
          .from("classes")
          .select("id, name, school_id, schools(name)")
          .in("id", classIds.slice(0, 50));

        if (classes) {
          const schoolAlerts: Record<string, { schoolName: string; classes: string[] }> = {};
          for (const cls of classes) {
            const lc = lowClasses.find(c => c.classId === cls.id);
            const schoolId = cls.school_id;
            const schoolName = (cls as any).schools?.name ?? "Escola";
            if (!schoolAlerts[schoolId]) schoolAlerts[schoolId] = { schoolName, classes: [] };
            schoolAlerts[schoolId].classes.push(`${cls.name} (${lc?.pct}%)`);
          }

          for (const [schoolId, info] of Object.entries(schoolAlerts)) {
            const { data: directors } = await supabase
              .from("profiles")
              .select("id")
              .eq("school_id", schoolId)
              .eq("role", "diretor")
              .eq("is_active", true);

            if (directors) {
              for (const dir of directors) {
                alerts.push({
                  user_id: dir.id,
                  title: "Frequência baixa detectada",
                  message: `${info.schoolName} — Turmas com frequência < 75%: ${info.classes.slice(0, 5).join(", ")}${info.classes.length > 5 ? ` (+${info.classes.length - 5})` : ""}`,
                  type: "warning",
                  module: "frequencia",
                });
              }
            }
          }
        }
      }
    }

    // 3. Check overdue library books
    const today = new Date().toISOString().split("T")[0];
    const { data: overdueLoans } = await supabase
      .from("library_loans")
      .select("school_id, id")
      .eq("status", "Emprestado")
      .lt("due_date", today);

    if (overdueLoans && overdueLoans.length > 0) {
      const bySchool: Record<string, number> = {};
      for (const loan of overdueLoans) {
        if (loan.school_id) {
          bySchool[loan.school_id] = (bySchool[loan.school_id] || 0) + 1;
        }
      }

      for (const [schoolId, count] of Object.entries(bySchool)) {
        if (count >= 3) {
          const { data: directors } = await supabase
            .from("profiles")
            .select("id")
            .eq("school_id", schoolId)
            .in("role", ["diretor", "secretario_escolar"])
            .eq("is_active", true);

          if (directors) {
            for (const dir of directors) {
              alerts.push({
                user_id: dir.id,
                title: "Livros com devolução atrasada",
                message: `Há ${count} livro(s) com devolução atrasada na biblioteca.`,
                type: "info",
                module: "biblioteca",
              });
            }
          }
        }
      }
    }

    // 4. Send alerts to secretaria_educacao (all alerts summary)
    if (alerts.length > 0) {
      const { data: secretariaUsers } = await supabase
        .from("profiles")
        .select("id")
        .eq("role", "secretaria_educacao")
        .eq("is_active", true);

      if (secretariaUsers) {
        for (const user of secretariaUsers) {
          alerts.push({
            user_id: user.id,
            title: "Resumo semanal de alertas",
            message: `Foram identificados ${alerts.length} alertas esta semana: metas em risco, frequência baixa e/ou livros atrasados. Acesse os módulos para detalhes.`,
            type: "info",
            module: "alertas",
          });
        }
      }
    }

    // Deduplicate: avoid sending same alert if already sent today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const { data: existingToday } = await supabase
      .from("notifications")
      .select("user_id, title")
      .gte("created_at", todayStart.toISOString());

    const existingKeys = new Set(
      (existingToday ?? []).map(n => `${n.user_id}:${n.title}`)
    );

    const newAlerts = alerts.filter(
      a => !existingKeys.has(`${a.user_id}:${a.title}`)
    );

    // Insert notifications
    if (newAlerts.length > 0) {
      const { error: insertError } = await supabase
        .from("notifications")
        .insert(newAlerts);

      if (insertError) {
        console.error("Error inserting notifications:", insertError);
      }
    }

    return new Response(
      JSON.stringify({ sent: newAlerts.length, total_detected: alerts.length }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("check-school-alerts error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
