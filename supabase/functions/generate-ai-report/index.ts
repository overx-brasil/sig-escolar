import { z } from "https://esm.sh/zod@3.23.8";
import { sendLatitudeTrace } from "../_shared/latitude.ts";
import { corsHeaders, jsonResponse, errorResponse, handleCors, createServiceClient } from "../_shared/response.ts";

const REPORT_PROMPTS: Record<string, string> = {
  parecer_descritivo_bimestral: `Gere um parecer descritivo pedagógico bimestral. Divida em: Aspectos Cognitivos, Socioemocionais, Psicomotores e Recomendações. Cite conquistas e avanços. Mencione adaptações que funcionam. Sugira próximos passos. NÃO use linguagem capacitista. Máximo 500 palavras. Formato: texto corrido em parágrafos.`,
  relatorio_desenvolvimento_pcd: `Gere um relatório completo de desenvolvimento do aluno PcD. Inclua: evolução do PEI, progresso das metas, frequência no AEE, adaptações curriculares em uso, recomendações para o próximo período. Linguagem técnica pedagógica. Máximo 600 palavras.`,
  parecer_aee: `Gere um parecer do professor de AEE. Inclua: objetivos trabalhados, estratégias utilizadas (ABA, TEACCH, CAA, DUA conforme aplicável), resposta do aluno, frequência, evolução, recomendações. Máximo 400 palavras.`,
  relatorio_adaptacao_curricular: `Gere relatório sobre eficácia das adaptações curriculares. Para cada disciplina, descreva: tipo de adaptação, resultado observado, sugestão de ajuste. Máximo 400 palavras.`,
  laudo_encaminhamento_saude: `Gere documento de encaminhamento para UBS/CAPS. Inclua: dados do aluno, observações pedagógicas que motivam o encaminhamento, comportamentos observados, sugestão de avaliação. Linguagem formal. Máximo 300 palavras.`,
  relatorio_busca_ativa: `Gere relatório de busca ativa. Inclua: histórico de faltas, ações realizadas (visitas, telefonemas), resultado, situação atual, recomendações. Máximo 400 palavras.`,
  parecer_conselho_classe: `Gere síntese para conselho de classe. Inclua: rendimento geral, frequência, pontos de atenção, alunos em risco, deliberações sugeridas. Máximo 400 palavras.`,
  relatorio_socioemocional: `Gere mapa socioemocional. Inclua: comportamento em sala, interação com pares, sinais de alerta (ansiedade, isolamento), pontos fortes, recomendações. Linguagem sensível. Máximo 400 palavras.`,
  relatorio_altas_habilidades: `Gere relatório de indicação para Altas Habilidades/Superdotação. Inclua: evidências observadas, rendimento acima da média, criatividade, motivação intrínseca, recomendações de enriquecimento curricular. Máximo 400 palavras.`,
};

const BodySchema = z.object({
  test: z.literal(true).optional(),
  report_type: z.string().min(1).optional(),
  student_id: z.string().uuid().optional(),
  input_data: z.record(z.unknown()).optional(),
  student_name: z.string().optional(),
  school_name: z.string().optional(),
}).refine(
  (data) => data.test === true || (data.student_id && data.report_type),
  { message: "student_id e report_type são obrigatórios" }
);

function trace(fn: string) {
  const traceId = crypto.randomUUID();
  const t0 = Date.now();
  const log = (event: string, extra: Record<string, unknown> = {}) =>
    console.log(JSON.stringify({ fn, traceId, event, ms: Date.now() - t0, ts: new Date().toISOString(), ...extra }));
  return { traceId, log };
}

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  const { traceId, log } = trace("generate-ai-report");
  log("start");

  try {
    const body = await req.json();
    const parsed = BodySchema.safeParse(body);
    if (!parsed.success) {
      log("validation_error", { errors: parsed.error.flatten() });
      return errorResponse(JSON.stringify(parsed.error.flatten().fieldErrors), 400);
    }

    if (parsed.data.test) {
      log("health_check");
      return jsonResponse({ status: "ok", traceId });
    }

    const { student_id, report_type, input_data, student_name, school_name } = parsed.data;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY não configurada");

    const supabaseAdmin = createServiceClient();
    const typePrompt = REPORT_PROMPTS[report_type!] || "Gere um parecer pedagógico completo. Máximo 500 palavras.";

    const systemPrompt = `Você é um especialista em pedagogia e educação inclusiva brasileira. Gera laudos e pareceres pedagógicos profissionais seguindo a legislação (Lei 13.146/2015, Decreto 12.773/2025, Lei 12.764/2012). Use linguagem profissional, empática e baseada em evidências. Foque nas potencialidades do aluno. NÃO use termos capacitistas.`;

    const userPrompt = `${typePrompt}

DADOS DO ALUNO:
- Nome: ${student_name || "Aluno"}
- Escola: ${school_name || ""}
- Diagnóstico: ${(input_data as any)?.diagnosis || (input_data as any)?.disability_type || "não informado"}
- Nível TEA: ${(input_data as any)?.tea_level || "N/A"}
- Frequência: ${(input_data as any)?.frequency_pct ?? "N/A"}%
- PEI ativo: ${(input_data as any)?.pei_active ? "Sim" : "Não"}
- Total de metas: ${(input_data as any)?.goals_total || 0}
- Metas alcançadas: ${(input_data as any)?.goals_achieved || 0}
- Sessões AEE: ${(input_data as any)?.aee_sessions || 0} (presentes: ${(input_data as any)?.aee_present || 0})
- Notas registradas: ${(input_data as any)?.grades_count || 0}`;

    log("ai_request", { report_type, model: "google/gemini-3-flash-preview" });

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!aiResponse.ok) {
      const status = aiResponse.status;
      if (status === 429) return errorResponse("Limite de requisições atingido. Tente novamente em alguns minutos.", 429);
      if (status === 402) return errorResponse("Créditos insuficientes. Adicione créditos na plataforma.", 402);
      const errText = await aiResponse.text();
      log("ai_error", { status, body: errText.slice(0, 200) });
      throw new Error("Erro ao gerar parecer com IA");
    }

    const aiData = await aiResponse.json();
    const aiDraft = aiData.choices?.[0]?.message?.content || "Não foi possível gerar o parecer.";

    const { data: inserted, error: insertError } = await supabaseAdmin.from("ai_generated_reports").insert({
      student_id,
      report_type,
      input_data,
      ai_draft: aiDraft,
      status: "rascunho",
    }).select("id").single();

    if (insertError) log("db_insert_error", { msg: insertError.message });

    log("ok", { report_id: inserted?.id });
    // Send trace to Latitude
    await sendLatitudeTrace({
      name: "generate-ai-report",
      model: "google/gemini-3-flash-preview",
      vendor: "google",
      inputTokens: aiData.usage?.prompt_tokens || 0,
      outputTokens: aiData.usage?.completion_tokens || 0,
      userId: student_id, // Associating with student as subject
      tags: ["relatorio", report_type!],
      metadata: {
        school_name,
        report_type
      }
    });

    return jsonResponse({ ai_draft: aiDraft, report_id: inserted?.id || null, traceId });
  } catch (e) {
    log("error", { msg: e instanceof Error ? e.message : "Erro interno" });
    return errorResponse(e instanceof Error ? e.message : "Erro interno", 500);
  }
});
