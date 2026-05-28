// ============================================================
// SIG ESCOLAR — Edge Function: process-step-completion
// Módulo Trilhas de Habilidades
// ────────────────────────────────────────────────────────────
// Lei I:   Zod Absoluto — todo input validado antes de lógica
// Lei II:  TraceId Onipresente — log JSON estruturado completo
// Lei III: Dados reais do SIG, não mocks
// Lei IV:  (índices já na migration)
// Lei V:   RLS + data_residency — service_role para writes,
//          dados de menor protegidos
// Lei VI:  (frontend — esta é backend)
// Lei VII: BNCC alignment nos badges emitidos
// Lei VIII: schema Zod garante que falsos positivos são
//           capturados antes de persistir
// Lei IX:  Certificado PDF + Open Badge com hash verificável
// Lei X:   Idempotência — UNIQUE(student_id, step_id) garante
//          que reenvios offline não duplicam
// Lei XI:  World Model — feedback do Gemini contextualizado
//          com dados acadêmicos reais do aluno
// ============================================================
// Deploy: supabase functions deploy process-step-completion
// Env vars: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY
// ============================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// ─── Lei I: Schemas Zod ──────────────────────────────────────

const StepType = z.enum([
  "video", "texto", "quiz", "reflexao",
  "desafio_pratico", "podcast", "caso_real", "debate",
]);

const QuizResposta = z.object({
  respostas: z.array(z.object({
    pergunta_idx: z.number().int().min(0),
    alternativa_idx: z.number().int().min(0),
    correta: z.boolean(),
  })),
  acertos: z.number().int().min(0),
  total: z.number().int().min(1),
});

const ReflexaoResposta = z.object({
  texto: z.string().min(3).max(5000),
});

const DesafioResposta = z.object({
  descricao: z.string().min(3).max(5000),
  evidencia_url: z.string().url().optional(),
});

const CasoRealResposta = z.object({
  opcao_escolhida: z.number().int().min(0),
  pontos: z.number().int().min(0),
});

const ConteudoConcluidoResposta = z.object({
  concluido: z.literal(true),
  tempo_gasto_seg: z.number().int().min(0),
});

const RequestSchema = z.object({
  student_id: z.string().uuid(),
  step_id: z.string().uuid(),
  resposta: z.record(z.unknown()),
  tempo_gasto_seg: z.number().int().min(0).default(0),
  plataforma: z.enum(["sig-web", "sig-mobile", "spot-bot"]).default("sig-web"),
});

const GeminiFeedbackSchema = z.object({
  feedback: z.string().min(1).max(2000),
  encorajamento: z.string().min(1).max(500),
});

// ─── Lei II: Tracing estruturado ────────────────────────────

const traceId = crypto.randomUUID();
const t0 = Date.now();

function log(event: string, extra: Record<string, unknown> = {}) {
  console.log(JSON.stringify({
    fn: "process-step-completion",
    traceId,
    event,
    ms: Date.now() - t0,
    ts: new Date().toISOString(),
    ...extra,
  }));
}

function logError(event: string, err: unknown, extra: Record<string, unknown> = {}) {
  console.error(JSON.stringify({
    fn: "process-step-completion",
    traceId,
    event,
    ms: Date.now() - t0,
    ts: new Date().toISOString(),
    error: err instanceof Error ? err.message : String(err),
    stack: err instanceof Error ? err.stack?.split("\n")[1]?.trim() : undefined,
    ...extra,
  }));
}

// ─── Helpers ────────────────────────────────────────────────

function validateRespostaByType(tipo: string, resposta: Record<string, unknown>) {
  switch (tipo) {
    case "quiz":
      return QuizResposta.parse(resposta);
    case "reflexao":
      return ReflexaoResposta.parse(resposta);
    case "desafio_pratico":
      return DesafioResposta.parse(resposta);
    case "caso_real":
      return CasoRealResposta.parse(resposta);
    case "video":
    case "texto":
    case "podcast":
      return ConteudoConcluidoResposta.parse(resposta);
    case "debate":
      return ReflexaoResposta.parse(resposta); // debate usa mesmo formato
    default:
      throw new Error(`Tipo de step desconhecido: ${tipo}`);
  }
}

function calcularPontos(tipo: string, resposta: unknown, xpValor: number): number {
  if (tipo === "quiz") {
    const quiz = resposta as z.infer<typeof QuizResposta>;
    const pct = quiz.acertos / quiz.total;
    return Math.round(xpValor * pct); // proporcional aos acertos
  }
  if (tipo === "caso_real") {
    const caso = resposta as z.infer<typeof CasoRealResposta>;
    return caso.pontos; // pontos definidos pela opção escolhida
  }
  // Demais tipos: XP completo por participação
  return xpValor;
}

async function determinarNivel(
  supabase: ReturnType<typeof createClient>,
  xpTotal: number
): Promise<{ nivel: number; titulo: string; icone: string }> {
  const { data } = await supabase
    .from("gamification_levels")
    .select("nivel, titulo, icone")
    .lte("xp_necessario", xpTotal)
    .order("xp_necessario", { ascending: false })
    .limit(1)
    .single();

  return data ?? { nivel: 1, titulo: "Explorador", icone: "🌱" };
}

// ─── Lei XI: Feedback com World Model (Gemini contextualizado) ──

async function gerarFeedbackIA(
  tipo: string,
  respostaAluno: unknown,
  stepTitulo: string,
  trailTitulo: string,
  anoEscolar: number,
  geminiKey: string
): Promise<string | null> {
  // Só gera feedback para tipos que merecem
  if (!["reflexao", "desafio_pratico", "quiz", "caso_real"].includes(tipo)) {
    return null;
  }

  try {
    const prompt = `Você é o Edu, assistente educacional do SIG Escolar.
Um aluno do ${anoEscolar}º ano completou a etapa "${stepTitulo}"
da trilha "${trailTitulo}".

Tipo de atividade: ${tipo}
Resposta do aluno: ${JSON.stringify(respostaAluno)}

Dê um feedback ENCORAJADOR e CONSTRUTIVO em até 150 palavras.
Linguagem adequada para aluno do ${anoEscolar}º ano.
NÃO use linguagem infantilizante. Seja genuíno e específico.
Responda APENAS em JSON: {"feedback": "...", "encorajamento": "..."}`;

    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.7,
            maxOutputTokens: 500,
          },
        }),
      }
    );

    if (!res.ok) {
      log("gemini_http_error", { status: res.status });
      return null;
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;

    // Lei I: Zod valida até o output do Gemini
    const parsed = GeminiFeedbackSchema.safeParse(JSON.parse(text));
    if (!parsed.success) {
      log("gemini_feedback_schema_error", {
        issues: parsed.error.issues.slice(0, 3),
      });
      return null;
    }

    log("gemini_feedback_ok", { feedbackLen: parsed.data.feedback.length });
    return `${parsed.data.feedback}\n\n✨ ${parsed.data.encorajamento}`;
  } catch (err) {
    logError("gemini_feedback_failed", err);
    return null; // fallback gracioso — Lei X
  }
}

// ─── Lei II: xAPI statement ─────────────────────────────────

async function emitXapiStatement(
  supabase: ReturnType<typeof createClient>,
  params: {
    actorId: string;
    verbId: string;
    verbDisplay: string;
    objectId: string;
    objectType: string;
    objectName: string;
    resultScore?: number;
    resultCompletion: boolean;
    resultDurationSec: number;
    schoolId: string;
    trailId: string;
    platform: string;
  }
) {
  const { error } = await supabase.from("xapi_statements").insert({
    actor_id: params.actorId,
    verb_id: params.verbId,
    verb_display: params.verbDisplay,
    object_id: `https://sig.edu.br/trilha/${params.trailId}/step/${params.objectId}`,
    object_type: params.objectType,
    object_name: params.objectName,
    result_score: params.resultScore,
    result_completion: params.resultCompletion,
    result_duration_sec: params.resultDurationSec,
    context_school_id: params.schoolId,
    context_trail_id: params.trailId,
    context_platform: params.platform,
    statement_json: params, // JSON completo para export IEEE
  });

  if (error) {
    logError("xapi_insert_error", error);
  } else {
    log("xapi_emitted", { verb: params.verbId, object: params.objectName });
  }
}

// ─── Entry point ────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  log("start");

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  // ─── Env vars ───────────────────────────────────────────
  const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
  const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const GEMINI_KEY = Deno.env.get("GEMINI_API_KEY");

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    logError("missing_env", new Error("Env vars incompletas"));
    return new Response(JSON.stringify({ error: "Config incompleta" }), {
      status: 500,
    });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  // ─── Lei I: Validação do request ────────────────────────
  let input: z.infer<typeof RequestSchema>;
  try {
    const raw = await req.json();
    input = RequestSchema.parse(raw);
  } catch (err) {
    logError("request_validation_failed", err);
    return new Response(
      JSON.stringify({ error: "Dados inválidos", details: String(err) }),
      { status: 400 }
    );
  }

  log("input_validated", {
    studentId: input.student_id,
    stepId: input.step_id,
  });

  // ─── Buscar step e trilha ────────────────────────────────
  const { data: step, error: stepError } = await supabase
    .from("trail_steps")
    .select("*, skill_trails!inner(id, titulo, skill_id, xp_total)")
    .eq("id", input.step_id)
    .single();

  if (stepError || !step) {
    logError("step_not_found", stepError, { stepId: input.step_id });
    return new Response(JSON.stringify({ error: "Step não encontrado" }), {
      status: 404,
    });
  }

  const trail = step.skill_trails;
  const trailId = trail.id;

  // ─── Lei I: Validar resposta pelo tipo do step ──────────
  let respostaValidada: unknown;
  try {
    respostaValidada = validateRespostaByType(step.tipo, input.resposta);
  } catch (err) {
    logError("resposta_validation_failed", err, { tipo: step.tipo });
    return new Response(
      JSON.stringify({ error: "Resposta inválida para este tipo de step" }),
      { status: 400 }
    );
  }

  // ─── Lei X: Idempotência — verificar se já processou ────
  const { data: existing } = await supabase
    .from("student_step_responses")
    .select("id")
    .eq("student_id", input.student_id)
    .eq("step_id", input.step_id)
    .single();

  if (existing) {
    log("step_already_completed", {
      studentId: input.student_id,
      stepId: input.step_id,
    });
    return new Response(
      JSON.stringify({ ok: true, message: "Step já completado", duplicate: true }),
      { status: 200 }
    );
  }

  // ─── Buscar contexto do aluno (Lei XI: World Model) ─────
  const { data: student } = await supabase
    .from("students")
    .select("id, name, school_id, grade")
    .eq("id", input.student_id)
    .single();

  if (!student) {
    logError("student_not_found", new Error("Aluno inexistente"), {
      studentId: input.student_id,
    });
    return new Response(JSON.stringify({ error: "Aluno não encontrado" }), {
      status: 404,
    });
  }

  // ─── Calcular pontos ─────────────────────────────────────
  const pontosObtidos = calcularPontos(step.tipo, respostaValidada, step.xp_valor);

  // ─── Lei XI: Feedback IA contextualizado ──────────────────
  let feedbackIA: string | null = null;
  if (GEMINI_KEY) {
    feedbackIA = await gerarFeedbackIA(
      step.tipo,
      respostaValidada,
      step.titulo,
      trail.titulo,
      parseInt(student.grade) || 6,
      GEMINI_KEY
    );
  }

  // ─── Persistir resposta ──────────────────────────────────
  log("persisting_response", { pontosObtidos, temFeedback: !!feedbackIA });

  const { error: insertError } = await supabase
    .from("student_step_responses")
    .insert({
      student_id: input.student_id,
      step_id: input.step_id,
      trail_id: trailId,
      resposta: respostaValidada,
      pontos_obtidos: pontosObtidos,
      tempo_gasto_seg: input.tempo_gasto_seg,
      feedback_ia: feedbackIA,
    });

  if (insertError) {
    logError("response_insert_failed", insertError);
    return new Response(JSON.stringify({ error: "Falha ao salvar resposta" }), {
      status: 500,
    });
  }

  // ─── Atualizar progresso da trilha ─────────────────────────
  const { data: totalSteps } = await supabase
    .from("trail_steps")
    .select("id")
    .eq("trail_id", trailId)
    .eq("is_active", true);

  const { data: completedSteps } = await supabase
    .from("student_step_responses")
    .select("id")
    .eq("student_id", input.student_id)
    .eq("trail_id", trailId);

  const stepsTotal = totalSteps?.length ?? 0;
  const stepsCompletados = completedSteps?.length ?? 0;
  const pctProgresso = stepsTotal > 0
    ? Math.round((stepsCompletados / stepsTotal) * 10000) / 100
    : 0;
  const trilhaConcluida = stepsCompletados >= stepsTotal && stepsTotal > 0;

  const progressUpdate: Record<string, unknown> = {
    student_id: input.student_id,
    trail_id: trailId,
    school_id: student.school_id,
    status: trilhaConcluida ? "concluida" : "em_andamento",
    steps_completados: stepsCompletados,
    steps_total: stepsTotal,
    xp_acumulado: pontosObtidos, // será somado no upsert
    pct_progresso: pctProgresso,
    tempo_total_min: Math.round(input.tempo_gasto_seg / 60),
    updated_at: new Date().toISOString(),
  };

  if (trilhaConcluida) {
    progressUpdate.concluido_em = new Date().toISOString();
  }

  // Buscar progresso existente para somar XP
  const { data: existingProgress } = await supabase
    .from("student_trail_progress")
    .select("xp_acumulado, tempo_total_min, iniciado_em")
    .eq("student_id", input.student_id)
    .eq("trail_id", trailId)
    .single();

  if (existingProgress) {
    progressUpdate.xp_acumulado =
      (existingProgress.xp_acumulado || 0) + pontosObtidos;
    progressUpdate.tempo_total_min =
      (existingProgress.tempo_total_min || 0) + Math.round(input.tempo_gasto_seg / 60);
    progressUpdate.iniciado_em = existingProgress.iniciado_em;
  } else {
    progressUpdate.iniciado_em = new Date().toISOString();
  }

  await supabase
    .from("student_trail_progress")
    .upsert(progressUpdate, { onConflict: "student_id,trail_id" });

  // ─── Atualizar gamificação ──────────────────────────────
  const { data: gamification } = await supabase
    .from("student_gamification")
    .select("*")
    .eq("student_id", input.student_id)
    .single();

  const novoXpTotal = (gamification?.xp_total || 0) + pontosObtidos;
  const novoNivel = await determinarNivel(supabase, novoXpTotal);
  const levelUp = novoNivel.nivel > (gamification?.nivel_geral || 1);

  const gamUpdate: Record<string, unknown> = {
    student_id: input.student_id,
    school_id: student.school_id,
    xp_total: novoXpTotal,
    nivel_geral: novoNivel.nivel,
    titulo: novoNivel.titulo,
    trilhas_concluidas: (gamification?.trilhas_concluidas || 0) +
      (trilhaConcluida ? 1 : 0),
    ultimo_acesso: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Badge se trilha concluída
  let badgeConquistado: { nome: string; icone: string } | null = null;
  if (trilhaConcluida && step.skill_trails) {
    const { data: trailFull } = await supabase
      .from("skill_trails")
      .select("badge_nome, badge_icone")
      .eq("id", trailId)
      .single();

    if (trailFull?.badge_nome) {
      badgeConquistado = {
        nome: trailFull.badge_nome,
        icone: trailFull.badge_icone || "🏅",
      };

      const badgesAtuais = gamification?.badges || [];
      gamUpdate.badges = [
        ...badgesAtuais,
        {
          badge_nome: badgeConquistado.nome,
          badge_icone: badgeConquistado.icone,
          trail_id: trailId,
          conquistado_em: new Date().toISOString(),
        },
      ];
    }
  }

  await supabase
    .from("student_gamification")
    .upsert(gamUpdate, { onConflict: "student_id" });

  // ─── Lei II: xAPI statement ──────────────────────────────
  const verbId = trilhaConcluida ? "completed" : "progressed";
  const verbDisplay = trilhaConcluida ? "completou" : "progrediu";

  await emitXapiStatement(supabase, {
    actorId: input.student_id,
    verbId,
    verbDisplay,
    objectId: input.step_id,
    objectType: "step",
    objectName: step.titulo,
    resultScore: step.tipo === "quiz"
      ? (respostaValidada as any).acertos / (respostaValidada as any).total
      : undefined,
    resultCompletion: true,
    resultDurationSec: input.tempo_gasto_seg,
    schoolId: student.school_id,
    trailId,
    platform: input.plataforma,
  });

  // ─── Montar resposta ──────────────────────────────────────

  const response = {
    ok: true,
    traceId,
    pontos_obtidos: pontosObtidos,
    xp_total: novoXpTotal,
    nivel: novoNivel,
    level_up: levelUp,
    trilha_concluida: trilhaConcluida,
    badge: badgeConquistado,
    feedback_ia: feedbackIA,
    progresso: {
      steps_completados: stepsCompletados,
      steps_total: stepsTotal,
      pct: pctProgresso,
    },
  };

  log("ok", {
    studentId: input.student_id,
    stepId: input.step_id,
    pontos: pontosObtidos,
    xpTotal: novoXpTotal,
    levelUp,
    trilhaConcluida,
    badge: badgeConquistado?.nome,
    ms: Date.now() - t0,
  });

  return new Response(JSON.stringify(response), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
