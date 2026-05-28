import { z } from "https://esm.sh/zod@3.23.8";
import { corsHeaders, jsonResponse, errorResponse, handleCors, createServiceClient } from "../_shared/response.ts";

const BodySchema = z.object({
  student_id: z.string().uuid(),
  status: z.string(),
  date: z.string(),
  class_id: z.string().uuid(),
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

  const { traceId, log } = trace("notify-parent-attendance");
  log("start");

  try {
    const supabase = createServiceClient();

    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      log("validation_error", { errors: parsed.error.flatten().fieldErrors });
      return errorResponse(JSON.stringify(parsed.error.flatten().fieldErrors), 400);
    }

    const { student_id, status, date, class_id } = parsed.data;

    const { data: student, error: studentErr } = await supabase
      .from("students")
      .select("id, full_name, guardian_name, guardian_phone, guardian_email")
      .eq("id", student_id)
      .single();

    if (studentErr || !student) {
      log("student_not_found", { student_id });
      return errorResponse("Aluno não encontrado", 404);
    }

    const { data: parentLinks } = await supabase
      .from("parent_student_access")
      .select("parent_id, profiles(id, full_name, email)")
      .eq("student_id", student_id)
      .eq("verified", true);

    const parentIds: string[] = (parentLinks || []).map((l: any) => l.profiles?.id).filter(Boolean);

    const [year, month, day] = date.split("-");
    const formattedDate = `${day}/${month}/${year}`;
    const statusLabel = status === "Falta" ? "não compareceu à aula" : "está presente na aula";
    const notificationType = status === "Falta" ? "alerta" : "info";

    const notifications = parentIds.map((parentId) => ({
      user_id: parentId,
      title: status === "Falta" ? `Falta registrada — ${student.full_name}` : `Presença registrada — ${student.full_name}`,
      message: `${student.full_name} ${statusLabel} hoje (${formattedDate}).`,
      type: notificationType,
      module: "chamada",
      is_read: false,
      metadata: { student_id, class_id, date, status },
    }));

    if (notifications.length > 0) {
      const { error: notifErr } = await supabase.from("notifications").insert(notifications);
      if (notifErr) log("notification_insert_error", { msg: notifErr.message });
    }

    if (status === "Falta" && student.guardian_phone) {
      const guardianName = student.guardian_name || "Responsável";
      const whatsappMessage = `Prezado(a) ${guardianName}, informamos que ${student.full_name} não compareceu à aula hoje, ${formattedDate}. Em caso de dúvidas, entre em contato com a escola.`;

      const { error: queueErr } = await supabase.from("whatsapp_message_queue").insert({
        phone: student.guardian_phone, message: whatsappMessage,
        template: "attendance_absence", status: "pending",
        related_module: "chamada",
        metadata: { student_id, student_name: student.full_name, class_id, date },
      });
      if (queueErr) log("whatsapp_queue_error", { msg: queueErr.message });
    }

    log("ok", { parents_notified: parentIds.length, whatsapp: status === "Falta" && !!student.guardian_phone });
    return jsonResponse({
      notified: true,
      parents_notified: parentIds.length,
      whatsapp_queued: status === "Falta" && !!student.guardian_phone,
      traceId,
    });
  } catch (err) {
    log("error", { msg: (err as Error).message });
    return errorResponse("Erro interno", 500);
  }
});
