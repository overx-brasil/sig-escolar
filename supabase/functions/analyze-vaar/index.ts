import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const CONDITIONALITY_LABELS: Record<number, string> = {
  1: "Sistema de Avaliação da Educação Básica (SAEB) — ≥80% de participação dos alunos",
  2: "Redução das Desigualdades Educacionais — políticas de equidade implementadas",
  3: "Implementação da BNCC — ≥70% de cobertura curricular nas turmas",
  4: "Planejamento Orçamentário e Transparência — orçamento publicado e prestação de contas",
  5: "Recomposição das Aprendizagens — programa registrado com evidências",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { conditionality_number, school_year } = await req.json();

    if (!conditionality_number || conditionality_number < 1 || conditionality_number > 5) {
      return new Response(
        JSON.stringify({ error: "conditionality_number must be 1-5" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const year = school_year || 2026;

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");

    if (!lovableApiKey) {
      return new Response(
        JSON.stringify({ error: "LOVABLE_API_KEY not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch existing conditionality record
    const { data: existing } = await supabase
      .from("vaar_conditionalities")
      .select("*")
      .eq("conditionality_number", conditionality_number)
      .eq("school_year", year)
      .maybeSingle();

    const evidenceNotes = existing?.evidence_notes || "Sem evidências registradas.";

    // Collect real metrics from the database
    const metrics = await collectMetrics(supabase, conditionality_number);

    // Build prompt
    const prompt = buildPrompt(conditionality_number, metrics, evidenceNotes);

    // Call Lovable AI with tool calling for structured output
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content:
              "Você é um analista especialista em políticas educacionais brasileiras e no FUNDEB VAAR. Analise as métricas do sistema e as evidências textuais para avaliar o progresso de cada condicionalidade. Seja objetivo, cite números concretos, e dê uma justificativa clara.",
          },
          { role: "user", content: prompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "vaar_analysis_result",
              description: "Retorna a análise estruturada da condicionalidade VAAR",
              parameters: {
                type: "object",
                properties: {
                  progress_percent: {
                    type: "integer",
                    description: "Percentual de progresso de 0 a 100",
                  },
                  justification: {
                    type: "string",
                    description:
                      "Justificativa detalhada em português com dados concretos (2-4 frases)",
                  },
                  suggested_status: {
                    type: "string",
                    enum: ["cumprida", "em_andamento", "nao_cumprida"],
                    description: "Status sugerido pela análise",
                  },
                },
                required: ["progress_percent", "justification", "suggested_status"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "vaar_analysis_result" } },
      }),
    });

    if (!aiResponse.ok) {
      const status = aiResponse.status;
      const txt = await aiResponse.text();
      console.error("AI gateway error:", status, txt);

      if (status === 429) {
        return new Response(
          JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns minutos." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos de IA esgotados. Adicione créditos no workspace." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ error: "Erro ao analisar com IA" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const aiData = await aiResponse.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall) {
      return new Response(
        JSON.stringify({ error: "IA não retornou análise estruturada" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const result = JSON.parse(toolCall.function.arguments);

    // Clamp progress_percent
    const progressPercent = Math.max(0, Math.min(100, result.progress_percent));

    // Save to database
    const updatePayload = {
      ai_progress_percent: progressPercent,
      ai_justification: result.justification,
      ai_analyzed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (existing) {
      await supabase
        .from("vaar_conditionalities")
        .update(updatePayload)
        .eq("id", existing.id);
    } else {
      await supabase.from("vaar_conditionalities").insert({
        school_year: year,
        conditionality_number: conditionality_number,
        status: result.suggested_status,
        ...updatePayload,
      });
    }

    return new Response(
      JSON.stringify({
        conditionality_number,
        progress_percent: progressPercent,
        justification: result.justification,
        suggested_status: result.suggested_status,
        metrics,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("analyze-vaar error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Erro interno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function collectMetrics(
  supabase: ReturnType<typeof createClient>,
  condNumber: number
): Promise<Record<string, unknown>> {
  const metrics: Record<string, unknown> = {};

  // Always include checklist completion for this conditionality
  const { data: checklist } = await supabase
    .from("vaar_action_checklist")
    .select("action_key, action_label, completed")
    .eq("conditionality_number", condNumber)
    .eq("school_year", 2026);
  const checklistItems = checklist || [];
  const completedActions = checklistItems.filter((c: { completed: boolean }) => c.completed).length;
  metrics.checklist_total = checklistItems.length;
  metrics.checklist_completed = completedActions;
  metrics.checklist_percent = checklistItems.length > 0
    ? Math.round((completedActions / checklistItems.length) * 100)
    : 0;
  metrics.checklist_details = checklistItems.map((c: { action_label: string; completed: boolean }) =>
    `${c.completed ? "✅" : "⬜"} ${c.action_label}`
  );

  switch (condNumber) {
    case 1: {
      const { count: totalStudents } = await supabase
        .from("students")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true);
      metrics.total_active_students = totalStudents || 0;
      metrics.note = "Dados de participação SAEB dependem de importação dos microdados. Métrica baseada em alunos ativos.";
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
      metrics.race_distribution = distribution;
      metrics.total = students?.length || 0;
      break;
    }
    case 3: {
      const { count: totalClasses } = await supabase
        .from("classes")
        .select("*", { count: "exact", head: true })
        .eq("academic_year", 2026);
      const { count: bnccCount } = await supabase
        .from("bncc_skills")
        .select("*", { count: "exact", head: true });
      metrics.total_classes_2026 = totalClasses || 0;
      metrics.bncc_skills_registered = bnccCount || 0;
      break;
    }
    case 4: {
      const { data: programs } = await supabase
        .from("budget_programs")
        .select("name, total_budget, executed_amount, category")
        .eq("academic_year", 2026);
      const total = (programs || []).reduce((s: number, p: { total_budget: number }) => s + p.total_budget, 0);
      const executed = (programs || []).reduce((s: number, p: { executed_amount: number }) => s + p.executed_amount, 0);
      metrics.budget_programs_count = programs?.length || 0;
      metrics.total_budget = total;
      metrics.executed_amount = executed;
      metrics.execution_percent = total > 0 ? Math.round((executed / total) * 100) : 0;

      // Check if TCE reports have been generated
      const { count: tceReports } = await supabase
        .from("document_generation_log")
        .select("*", { count: "exact", head: true })
        .ilike("document_type", "%tce%");
      metrics.tce_reports_generated = tceReports || 0;
      break;
    }
    case 5: {
      const { count: peiCount } = await supabase
        .from("pei_plans")
        .select("*", { count: "exact", head: true });
      const { count: aeeCount } = await supabase
        .from("aee_sessions")
        .select("*", { count: "exact", head: true });
      metrics.pei_plans_count = peiCount || 0;
      metrics.aee_sessions_count = aeeCount || 0;
      break;
    }
  }

  return metrics;
}

function buildPrompt(
  condNumber: number,
  metrics: Record<string, unknown>,
  evidenceNotes: string
): string {
  const label = CONDITIONALITY_LABELS[condNumber];
  return `
Analise a Condicionalidade ${condNumber} do FUNDEB VAAR:
"${label}"

## Métricas coletadas automaticamente do sistema:
${JSON.stringify(metrics, null, 2)}

## Evidências textuais registradas pela secretaria:
"${evidenceNotes}"

Com base nas métricas e evidências:
1. Determine o percentual de progresso (0-100%) dessa condicionalidade
2. Forneça uma justificativa objetiva citando os números
3. Sugira o status: "cumprida" (≥90%), "em_andamento" (30-89%), ou "nao_cumprida" (<30%)

Use a função vaar_analysis_result para retornar sua análise.
`.trim();
}
