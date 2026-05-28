import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Configurable environment variables
const WHATSAPP_WEBHOOK_URL = Deno.env.get("WHATSAPP_WEBHOOK_URL") ?? ""; // Twilio/WhatsApp endpoint
const ALERT_RISK_LEVELS = ["CRÍTICO", "ALTO"]; // Levels that trigger notification
const RISK_SCORE_THRESHOLD = Number(Deno.env.get("RISK_SCORE_THRESHOLD") ?? "80"); // Threshold for critical level

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/** Sends a WhatsApp message via the configured webhook */
async function sendWhatsAppAlert(message: string) {
  if (!WHATSAPP_WEBHOOK_URL) return;
  try {
    await fetch(WHATSAPP_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: message }),
    });
  } catch (e) {
    console.error("Failed to send WhatsApp alert", e);
  }
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    console.log("[Predictive Engine] Starting dropout risk analysis...");

    // 1. Fetch risk factors from the materialized view
    const { data: riskFactors, error: fetchError } = await supabaseClient
      .from("v_student_risk_factors")
      .select("*")
      .gt("absence_percentage", 10); // consider only students with >10% absences

    if (fetchError) throw fetchError;

    const results = [];
    let alertsSent = 0;

    for (const student of (riskFactors || [])) {
      // ---- Heuristic ----
      // Weight 60% for absences, 30% for days without presence, 10% for low grades
      let riskScore = 0;
      riskScore += Math.min(student.absence_percentage * 1.5, 60);
      riskScore += Math.min(student.days_since_last_presence * 2, 30);
      if (student.current_avg_grade < 5) riskScore += 10;

      // Determine risk level based on thresholds (configurable)
      let riskLevel = "BAIXO";
      if (riskScore >= RISK_SCORE_THRESHOLD) riskLevel = "CRÍTICO";
      else if (riskScore > 60) riskLevel = "ALTO";
      else if (riskScore > 30) riskLevel = "MÉDIO";

      const aiInsight = riskLevel === "CRÍTICO"
        ? `ALERTA: O aluno ${student.full_name} apresenta um padrão de abandono iminente (${student.absence_percentage.toFixed(1)}% de faltas e ${student.days_since_last_presence} dias sem comparecer). Recomenda‑se visita domiciliar imediata.`
        : `Monitoramento: Oscilação detectada no engajamento escolar.`;

      // Persist analysis
      const { error: upsertError } = await supabaseClient
        .from("dropout_risk_analysis")
        .upsert({
          student_id: student.student_id,
          school_id: student.school_id,
          risk_score: riskScore,
          risk_level: riskLevel,
          factors: {
            absences_pct: student.absence_percentage,
            days_since_last: student.days_since_last_presence,
            avg_grade: student.current_avg_grade,
          },
          ai_insight: aiInsight,
        }, { onConflict: "student_id" });

      if (upsertError) console.error(`Error saving risk for ${student.student_id}:`, upsertError);

      // Send WhatsApp alert for critical/high risk
      if (ALERT_RISK_LEVELS.includes(riskLevel)) {
        const alertMsg = `⚠️ Alerta de evasão: ${student.full_name}\nEscola: ${student.school_name ?? "-"}\nNível: ${riskLevel}\nScore: ${riskScore}\n${aiInsight}`;
        await sendWhatsAppAlert(alertMsg);
        alertsSent++;
      }

      results.push({ student: student.full_name, score: riskScore, level: riskLevel });
    }

    return new Response(JSON.stringify({ message: "Analysis complete", results, alerts_sent: alertsSent }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
