import { z } from "https://esm.sh/zod@3.23.8";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, jsonResponse, errorResponse, handleCors } from "../_shared/response.ts";

const CreateUserSchema = z.object({
  action: z.literal("reset_password").optional(),
  test: z.literal(true).optional(),
  user_id: z.string().uuid().optional(),
  full_name: z.string().min(1).max(255).optional(),
  email: z.string().email().optional(),
  phone: z.string().max(20).optional().nullable(),
  role: z.string().min(1).optional(),
  school_id: z.string().uuid().optional().nullable(),
  password: z.string().min(6).optional(),
});

function trace(fn: string) {
  const traceId = crypto.randomUUID();
  const t0 = Date.now();
  const log = (event: string, extra: Record<string, unknown> = {}) =>
    console.log(JSON.stringify({ fn, traceId, event, ms: Date.now() - t0, ts: new Date().toISOString(), ...extra }));
  return { traceId, log };
}

function generateTempPassword() {
  const chars = "abcdefghijkmnpqrstuvwxyz";
  const alphaNum = "abcdefghijkmnpqrstuvwxyz23456789";
  return (
    chars[Math.floor(Math.random() * chars.length)].toUpperCase() +
    chars[Math.floor(Math.random() * chars.length)] +
    chars[Math.floor(Math.random() * chars.length)] +
    "@" +
    alphaNum[Math.floor(Math.random() * alphaNum.length)] +
    alphaNum[Math.floor(Math.random() * alphaNum.length)] +
    alphaNum[Math.floor(Math.random() * alphaNum.length)] +
    alphaNum[Math.floor(Math.random() * alphaNum.length)]
  );
}

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  const { traceId, log } = trace("create-managed-user");
  log("start");

  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      log("unauthorized");
      return errorResponse("Não autorizado", 401);
    }

    const supabaseAnon = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: { user: caller }, error: authError } = await supabaseAnon.auth.getUser(authHeader.replace("Bearer ", ""));
    if (authError || !caller) {
      log("invalid_token");
      return errorResponse("Token inválido", 401);
    }

    const supabaseAdmin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: callerProfile } = await supabaseAdmin
      .from("profiles").select("role, school_id").eq("id", caller.id).single();

    if (!callerProfile || !["secretaria_educacao", "diretor", "desenvolvedor"].includes(callerProfile.role)) {
      log("forbidden", { role: callerProfile?.role });
      return errorResponse("Sem permissão", 403);
    }

    const body = await req.json();
    const parsed = CreateUserSchema.safeParse(body);
    if (!parsed.success) {
      log("validation_error", { errors: parsed.error.flatten().fieldErrors });
      return errorResponse(JSON.stringify(parsed.error.flatten().fieldErrors), 400);
    }

    if (parsed.data.test) {
      log("health_check");
      return jsonResponse({ status: "ok", traceId });
    }

    const { action } = parsed.data;

    // === RESET PASSWORD ===
    if (action === "reset_password") {
      const { user_id } = parsed.data;
      if (!user_id) return errorResponse("user_id é obrigatório", 400);

      const { data: targetProfile } = await supabaseAdmin
        .from("profiles").select("id, school_id, email, full_name").eq("id", user_id).single();
      if (!targetProfile) return errorResponse("Usuário não encontrado", 404);

      if (callerProfile.role === "diretor" && targetProfile.school_id !== callerProfile.school_id) {
        return errorResponse("Sem permissão para este usuário", 403);
      }

      const tempPassword = generateTempPassword();
      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(user_id, {
        password: tempPassword, user_metadata: { must_change_password: true },
      });
      if (updateError) return errorResponse(updateError.message, 400);

      await supabaseAdmin.from("audit_log").insert({
        action: "RESET_PASSWORD", table_name: "profiles", record_id: user_id,
        module: "usuarios", user_id: caller.id, user_name: caller.email,
        new_values: { target_email: targetProfile.email },
      });

      log("ok", { action: "reset_password", target: user_id });
      return jsonResponse({ success: true, tempPassword, email: targetProfile.email, traceId });
    }

    // === CREATE USER ===
    const { full_name, email, phone, role, school_id, password } = parsed.data;
    if (!full_name?.trim() || !email?.trim() || !role) {
      return errorResponse("Nome, e-mail e perfil são obrigatórios", 400);
    }

    const finalSchoolId = role === "secretaria_educacao" ? null : (school_id || null);
    if (callerProfile.role === "diretor" && finalSchoolId && finalSchoolId !== callerProfile.school_id) {
      return errorResponse("Diretores só podem criar usuários na própria escola", 403);
    }

    const { data: existing } = await supabaseAdmin
      .from("profiles").select("id").eq("email", email).maybeSingle();
    if (existing) return errorResponse("Já existe um usuário com este e-mail", 409);

    const finalPassword = password || generateTempPassword();
    const { data: authData, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email, password: finalPassword, email_confirm: true,
      user_metadata: { full_name, role, must_change_password: true },
    });
    if (createError) return errorResponse(createError.message, 400);

    if (authData.user) {
      await supabaseAdmin.from("profiles").update({
        full_name, phone: phone || null, role, school_id: finalSchoolId, is_active: true,
      }).eq("id", authData.user.id);

      await supabaseAdmin.from("audit_log").insert({
        action: "CREATE", table_name: "profiles", record_id: authData.user.id,
        module: "usuarios", user_id: caller.id, user_name: caller.email,
        new_values: { email, role, full_name, school_id: finalSchoolId, has_custom_password: !!password },
      });
    }

    log("ok", { action: "create", userId: authData.user?.id });
    return jsonResponse({ success: true, user_id: authData.user?.id, tempPassword: finalPassword, traceId });
  } catch (e) {
    log("error", { msg: (e as Error).message });
    return errorResponse((e as Error).message, 500);
  }
});
