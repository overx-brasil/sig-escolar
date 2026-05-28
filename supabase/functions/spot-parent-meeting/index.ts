import { z } from "https://esm.sh/zod@3.23.8";
import {
  corsHeaders,
  jsonResponse,
  errorResponse,
  handleCors,
  createServiceClient,
  validateAuth,
} from "../_shared/response.ts";

const BodySchema = z.object({
  worldId: z.string().min(1),
  reuniaoThreadId: z.string().min(1),
});

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  const traceId = crypto.randomUUID();
  const ts = new Date().toISOString();
  const t0 = performance.now();

  try {
    // Auth validation
    const auth = await validateAuth(req);
    if (auth.error) return auth.error;

    const svc = createServiceClient();

    // Validate role
    const { data: profile } = await svc
      .from("profiles")
      .select("role")
      .eq("id", auth.userId)
      .single();

    const allowedRoles = ["diretor", "secretaria_educacao", "desenvolvedor"];
    if (!profile || !allowedRoles.includes(profile.role)) {
      return errorResponse("Acesso negado — apenas diretores ou secretaria", 403);
    }

    // Parse body
    const body = await req.json().catch(() => ({}));
    const parsed = BodySchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Campos obrigatórios: worldId, reuniaoThreadId", 400);
    }

    const { worldId, reuniaoThreadId } = parsed.data;
    const SPOT_TOKEN = Deno.env.get("SPOT_TOKEN");
    if (!SPOT_TOKEN) return errorResponse("SPOT_TOKEN não configurado", 500);

    // 1. Fetch entities in the Spot world (users present)
    const worldRes = await fetch(
      `https://spotvirtual.com/api/world/${worldId}/entities`,
      { headers: { Authorization: `Bearer ${SPOT_TOKEN}` } },
    );

    if (!worldRes.ok) {
      const errText = await worldRes.text();
      console.error(`[spot-parent-meeting] World API error: ${worldRes.status} ${errText}`);
      return errorResponse(`Erro ao buscar entidades do world: ${worldRes.status}`, 502);
    }

    const worldData = await worldRes.json();
    const entities = worldData?.entities || worldData?.data?.entities || worldData || [];

    // Filter type === 1 (users) and extract spot_user_ids
    const userEntities = Array.isArray(entities)
      ? entities.filter((e: any) => e.type === 1 || e.type === "user")
      : [];

    const spotUserIds = userEntities
      .map((e: any) => e.userId || e.user_id || e.id)
      .filter(Boolean);

    if (spotUserIds.length === 0) {
      return jsonResponse({
        traceId, ts, ms: Math.round(performance.now() - t0),
        pais_notificados: 0, alunos_resumidos: 0, errors: 0,
        message: "Nenhum usuário encontrado no world",
      });
    }

    // 2. Cross-reference with spot_user_mappings to find parents
    const { data: parentMappings } = await svc
      .from("spot_user_mappings")
      .select("spot_user_id, parent_id")
      .in("spot_user_id", spotUserIds)
      .not("parent_id", "is", null);

    if (!parentMappings?.length) {
      return jsonResponse({
        traceId, ts, ms: Math.round(performance.now() - t0),
        pais_notificados: 0, alunos_resumidos: 0, errors: 0,
        message: "Nenhum pai/responsável identificado no world",
      });
    }

    const today = new Date().toISOString().split("T")[0];
    let paisNotificados = 0;
    let alunosResumidos = 0;
    let errors = 0;

    for (const mapping of parentMappings) {
      try {
        // 3. Find linked students via parent_student_access
        const { data: accessRows } = await svc
          .from("parent_student_access")
          .select("student_id")
          .eq("parent_id", mapping.parent_id)
          .eq("verified", true);

        if (!accessRows?.length) continue;

        let parentNotified = false;

        for (const access of accessRows) {
          // 4. Check dedup log
          const { data: logExists } = await svc
            .from("spot_parent_meeting_log")
            .select("id")
            .eq("parent_id", mapping.parent_id)
            .eq("student_id", access.student_id)
            .eq("world_id", worldId)
            .eq("meeting_date", today)
            .limit(1);

          if (logExists?.length) continue;

          // 5. Fetch student data
          const { data: student } = await svc
            .from("students")
            .select("full_name, school_id")
            .eq("id", access.student_id)
            .single();

          if (!student) continue;

          // Attendance stats (current month)
          const monthStart = new Date();
          monthStart.setDate(1);
          const { data: classIds } = await svc
            .from("classes")
            .select("id")
            .eq("school_id", student.school_id);

          let attendanceRate = "N/A";
          if (classIds?.length) {
            const { data: attendanceData } = await svc
              .from("attendance")
              .select("status")
              .eq("student_id", access.student_id)
              .in("class_id", classIds.map((c: any) => c.id))
              .gte("date", monthStart.toISOString().split("T")[0])
              .limit(200);

            if (attendanceData?.length) {
              const present = attendanceData.filter((a: any) => a.status === "Presente").length;
              attendanceRate = ((present / attendanceData.length) * 100).toFixed(1) + "%";
            }
          }

          // Grades average
          let avgGrade = "N/A";
          const { data: grades } = await svc
            .from("grades")
            .select("grade_value")
            .eq("student_id", access.student_id)
            .not("grade_value", "is", null)
            .limit(100);

          if (grades?.length) {
            const sum = grades.reduce((s: number, g: any) => s + Number(g.grade_value), 0);
            avgGrade = (sum / grades.length).toFixed(1);
          }

          // Risk (busca ativa cases)
          const { data: riskCases } = await svc
            .from("busca_ativa_cases")
            .select("status")
            .eq("student_id", access.student_id)
            .eq("status", "Aberto")
            .limit(1);

          const riskLevel = riskCases?.length
            ? "⚠️ ATENÇÃO — caso de busca ativa aberto"
            : "✅ Sem alertas";

          // 6. Format and post message
          const summary = `📋 Resumo do Aluno: ${student.full_name}\n` +
            `📊 Frequência (mês): ${attendanceRate}\n` +
            `📝 Média Geral: ${avgGrade}\n` +
            `${riskLevel}\n` +
            `—\n🤖 Enviado automaticamente pelo SIG Escolar`;

          const postRes = await fetch(
            `https://spotvirtual.com/api/thread/${reuniaoThreadId}/events`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${SPOT_TOKEN}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                type: "ChatMessage",
                payload: { message: summary },
              }),
            },
          );

          if (!postRes.ok) {
            console.error(`[spot-parent-meeting] Failed to post summary: ${postRes.status}`);
            await postRes.text();
            errors++;
            continue;
          }
          await postRes.text();

          // 7. Log to avoid duplicates
          await svc.from("spot_parent_meeting_log").insert({
            parent_id: mapping.parent_id,
            student_id: access.student_id,
            world_id: worldId,
            meeting_date: today,
            summary_text: summary,
          });

          alunosResumidos++;
          parentNotified = true;
        }

        if (parentNotified) paisNotificados++;
      } catch (parentErr) {
        console.error(`[spot-parent-meeting] Error for parent ${mapping.parent_id}:`, parentErr);
        errors++;
      }
    }

    const ms = Math.round(performance.now() - t0);
    return jsonResponse({
      traceId, ts, ms,
      pais_notificados: paisNotificados,
      alunos_resumidos: alunosResumidos,
      errors,
    });
  } catch (error) {
    console.error("[spot-parent-meeting] Fatal error:", error);
    return errorResponse("Erro interno na reunião de pais", 500);
  }
});
