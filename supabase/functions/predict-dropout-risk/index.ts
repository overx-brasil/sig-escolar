import { z } from "https://esm.sh/zod@3.23.8";
import { corsHeaders, jsonResponse, errorResponse, handleCors, createServiceClient } from "../_shared/response.ts";

const BodySchema = z.object({
  school_id: z.string().uuid().optional().nullable(),
  test: z.literal(true).optional(),
});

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

  const { traceId, log } = trace("predict-dropout-risk");
  log("start");

  try {
    const supabase = createServiceClient();
    const lovableKey = Deno.env.get("LOVABLE_API_KEY")!;

    const body = await req.json().catch(() => ({}));
    const parsed = BodySchema.safeParse(body);
    if (!parsed.success) {
      log("validation_error", { errors: parsed.error.flatten().fieldErrors });
      return errorResponse(JSON.stringify(parsed.error.flatten().fieldErrors), 400);
    }

    if (parsed.data.test) {
      log("health_check");
      return jsonResponse({ status: "ok", traceId });
    }

    const { school_id } = parsed.data;

    // 1. Fetch all active students
    let studentsQuery = supabase
      .from("students")
      .select("id, full_name, birth_date, school_id, gender, zone, receives_bolsa_familia, has_disability, situation")
      .eq("is_active", true);
    if (school_id) studentsQuery = studentsQuery.eq("school_id", school_id);
    const { data: students, error: studentsErr } = await studentsQuery.limit(500);
    if (studentsErr) throw studentsErr;
    if (!students || students.length === 0) {
      log("ok", { students: 0 });
      return jsonResponse({ predictions: [], summary: { total: 0, high: 0, medium: 0, low: 0, ai_insight: "" } });
    }

    const studentIds = students.map((s) => s.id);
    log("students_loaded", { count: students.length });

    // 2. Fetch attendance last 60 days
    const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    const { data: attendance } = await supabase
      .from("attendance")
      .select("student_id, status")
      .in("student_id", studentIds)
      .gte("date", sixtyDaysAgo);

    // 3. Fetch grades current year
    const { data: grades } = await supabase
      .from("grades")
      .select("student_id, grade_value")
      .in("student_id", studentIds);

    // 4. Fetch enrollments
    const { data: enrollments } = await supabase
      .from("enrollments")
      .select("student_id, class_id, classes(name, grade, education_level)")
      .in("student_id", studentIds)
      .eq("status", "Matriculado");

    // 5. School names
    const schoolIds = [...new Set(students.map((s) => s.school_id))];
    const { data: schools } = await supabase.from("schools").select("id, name").in("id", schoolIds);
    const schoolMap = Object.fromEntries((schools || []).map((s) => [s.id, s.name]));

    // 6. Build profiles
    const profiles = students.map((student) => {
      const att = (attendance || []).filter((a) => a.student_id === student.id);
      const totalAtt = att.length;
      const presentCount = att.filter((a) => a.status === "Presente").length;
      const frequencyPct = totalAtt > 0 ? Math.round((presentCount / totalAtt) * 100) : null;

      const studentGrades = (grades || []).filter((g) => g.student_id === student.id);
      const avgGrade = studentGrades.length > 0
        ? studentGrades.reduce((sum, g) => sum + (g.grade_value || 0), 0) / studentGrades.length
        : null;

      const enrollment = (enrollments || []).find((e) => e.student_id === student.id);
      const className = (enrollment?.classes as any)?.name || null;
      const grade = (enrollment?.classes as any)?.grade || null;

      const birthYear = student.birth_date ? new Date(student.birth_date).getFullYear() : null;
      const currentYear = new Date().getFullYear();
      const age = birthYear ? currentYear - birthYear : null;
      const expectedAge = grade ? parseInt(grade.replace(/\D/g, "")) + 6 : null;
      const ageGradeDistortion = age && expectedAge ? age - expectedAge >= 2 : false;

      let riskScore = 0;
      const factors: string[] = [];

      if (frequencyPct !== null && frequencyPct < 75) {
        riskScore += 30;
        factors.push(`Frequência baixa (${frequencyPct}%)`);
      } else if (frequencyPct !== null && frequencyPct < 85) {
        riskScore += 15;
        factors.push(`Frequência moderada (${frequencyPct}%)`);
      }

      if (avgGrade !== null && avgGrade < 5) {
        riskScore += 20;
        factors.push(`Notas abaixo da média (${avgGrade.toFixed(1)})`);
      } else if (avgGrade !== null && avgGrade < 6) {
        riskScore += 10;
        factors.push(`Notas próximas ao limite (${avgGrade.toFixed(1)})`);
      }

      if (student.zone === "Rural") { riskScore += 10; factors.push("Zona rural"); }
      if (ageGradeDistortion) { riskScore += 15; factors.push("Distorção idade-série"); }
      if (student.receives_bolsa_familia) riskScore -= 5;

      riskScore = Math.max(0, Math.min(100, riskScore));
      const riskLevel = riskScore >= 50 ? "alto" : riskScore >= 25 ? "medio" : "baixo";

      return {
        student_id: student.id,
        student_name: student.full_name,
        school_name: schoolMap[student.school_id] || "—",
        class_name: className,
        frequency_pct: frequencyPct,
        avg_grade: avgGrade ? parseFloat(avgGrade.toFixed(1)) : null,
        risk_score: riskScore,
        risk_level: riskLevel,
        factors,
      };
    });

    // 7. AI insight for high-risk
    const highRisk = profiles.filter((p) => p.risk_level === "alto");
    let aiInsight = "";

    if (highRisk.length > 0) {
      const summaryData = {
        total_students: profiles.length,
        high_risk: highRisk.length,
        medium_risk: profiles.filter((p) => p.risk_level === "medio").length,
        low_risk: profiles.filter((p) => p.risk_level === "baixo").length,
        common_factors: getCommonFactors(highRisk),
      };

      try {
        const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: { Authorization: `Bearer ${lovableKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash-lite",
            messages: [
              { role: "system", content: "Você é um especialista em gestão educacional municipal brasileira. Gere um parágrafo curto (máx 3 frases) com insights acionáveis sobre o risco de evasão com base nos dados fornecidos. Seja direto e prático. Responda em português." },
              { role: "user", content: `Dados de risco de evasão: ${JSON.stringify(summaryData)}` },
            ],
            stream: false,
          }),
        });
        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          aiInsight = aiData.choices?.[0]?.message?.content || "";
        }
      } catch (e) {
        log("ai_insight_error", { msg: (e as Error).message });
      }
    }

    profiles.sort((a, b) => b.risk_score - a.risk_score);

    log("ok", { total: profiles.length, high: highRisk.length });
    return jsonResponse({
      predictions: profiles,
      summary: {
        total: profiles.length,
        high: highRisk.length,
        medium: profiles.filter((p) => p.risk_level === "medio").length,
        low: profiles.filter((p) => p.risk_level === "baixo").length,
        ai_insight: aiInsight,
      },
      traceId,
    });
  } catch (err) {
    log("error", { msg: err instanceof Error ? err.message : "Unknown error" });
    return errorResponse(err instanceof Error ? err.message : "Erro interno", 500);
  }
});

function getCommonFactors(students: any[]): Record<string, number> {
  const counts: Record<string, number> = {};
  students.forEach((s) => {
    s.factors.forEach((f: string) => {
      const key = f.replace(/\(.*\)/, "").trim();
      counts[key] = (counts[key] || 0) + 1;
    });
  });
  return counts;
}
